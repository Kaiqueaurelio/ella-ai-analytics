use crate::ai::orchestrator::AiOrchestrator;
use crate::ai::provider::{ChatMessage, NvidiaNimProvider};
use crate::db::Database;
use crate::handlers::auth::require_user;
use crate::models::{AppSettings, SendMessageRequest, SendMessageSyncResponse, User};
use async_stream::stream;
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::{
        sse::{Event, KeepAlive, Sse},
        Json,
    },
};
use futures_util::Stream;
use std::convert::Infallible;
use std::sync::Arc;
use tokio::sync::mpsc;

#[derive(Clone)]
pub struct AppState {
    pub db: Database,
    pub provider: NvidiaNimProvider,
    pub orchestrator: Arc<AiOrchestrator>,
}

fn validate_chat_payload(payload: &SendMessageRequest) -> Result<(), (StatusCode, String)> {
    if payload.content.trim().is_empty()
        && payload.attachments.as_ref().map_or(true, |a| a.is_empty())
    {
        return Err((StatusCode::BAD_REQUEST, "A mensagem não pode ser vazia.".to_string()));
    }
    if payload.content.len() > 50_000 {
        return Err((
            StatusCode::PAYLOAD_TOO_LARGE,
            "A mensagem excede o limite de 50.000 caracteres.".to_string(),
        ));
    }
    for id in [&payload.conversation_id, &payload.project_id, &payload.client_turn_id]
        .into_iter()
        .flatten()
    {
        if id.len() > 100 || !id.chars().all(|c| c.is_alphanumeric() || c == '-' || c == '_') {
            return Err((StatusCode::BAD_REQUEST, "Identificador inválido.".to_string()));
        }
    }
    if let Some(atts) = &payload.attachments {
        if atts.len() > 10 {
            return Err((StatusCode::BAD_REQUEST, "Máximo de 10 anexos por mensagem.".to_string()));
        }
        for att in atts {
            if let Some(text) = &att.extracted_text {
                if text.chars().count() > 100_000 {
                    return Err((StatusCode::PAYLOAD_TOO_LARGE, "Anexo com texto grande demais.".to_string()));
                }
            }
        }
    }
    Ok(())
}

struct PreparedTurn {
    conversation_id: String,
    context: Vec<ChatMessage>,
    chain: Vec<String>,
    temperature: f32,
}

/// Valida posse, monta contexto e persiste a mensagem do usuário (exceto regenerar).
async fn prepare_turn(
    state: &AppState,
    user: &User,
    payload: &SendMessageRequest,
) -> Result<PreparedTurn, (StatusCode, String)> {
    validate_chat_payload(payload)?;
    if !state.provider.is_configured() {
        return Err((
            StatusCode::SERVICE_UNAVAILABLE,
            "A IA ainda não foi configurada no servidor. Tente novamente mais tarde.".to_string(),
        ));
    }
    let settings: AppSettings = state
        .db
        .get_settings(&user.id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let chain = state
        .orchestrator
        .model_chain(payload.model.as_deref().or(Some(settings.default_model.as_str())));
    let model = chain.first().cloned().unwrap_or_default();

    // O cliente pode gerar o ID de uma conversa nova: repetir a tentativa
    // depois de uma queda de rede reusa a mesma conversa, sem duplicar.
    let requested_conversation_id = payload
        .conversation_id
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let conversation = match requested_conversation_id {
        Some(id) => {
            match state
                .db
                .get_conversation(&user.id, id)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            {
                Some(existing) => existing,
                None => {
                    let taken = state
                        .db
                        .conversation_exists(id)
                        .await
                        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
                    if taken {
                        return Err((
                            StatusCode::NOT_FOUND,
                            "Conversa não encontrada.".to_string(),
                        ));
                    }
                    let title: String = payload.content.trim().chars().take(48).collect();
                    let title = if title.is_empty() {
                        "Nova conversa".to_string()
                    } else {
                        title
                    };
                    state
                        .db
                        .create_conversation_with_id(&user.id, Some(id), &title, &model)
                        .await
                        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
                }
            }
        }
        None => {
            if payload.regenerate {
                return Err((StatusCode::BAD_REQUEST, "Nada para regenerar.".to_string()));
            }
            let title: String = payload.content.trim().chars().take(48).collect();
            let title = if title.is_empty() { "Nova conversa".to_string() } else { title };
            state
                .db
                .create_conversation(&user.id, &title, &model)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        }
    };

    if let Some(pid) = payload.project_id.as_deref().filter(|s| !s.trim().is_empty()) {
        let exists = state
            .db
            .get_project(&user.id, pid)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        if exists.is_none() {
            return Err((StatusCode::NOT_FOUND, "Projeto não encontrado.".to_string()));
        }
    }

    let mut history = state
        .db
        .list_messages(&conversation.id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let client_turn_id = payload
        .client_turn_id
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    // Repetição da mesma tentativa: o turno já está salvo. Não duplica a
    // mensagem do usuário; remove só a resposta parcial/completa dela.
    let existing_turn = client_turn_id.and_then(|turn_id| {
        history
            .iter()
            .position(|m| m.role == "user" && m.client_turn_id.as_deref() == Some(turn_id))
    });

    let mut persist_user_message = !payload.regenerate;
    if let Some(index) = existing_turn {
        if history[index].content != payload.content {
            return Err((
                StatusCode::CONFLICT,
                "Esta tentativa já foi registrada com outro conteúdo.".to_string(),
            ));
        }
        let after = &history[index + 1..];
        if after.iter().any(|m| m.role == "user") {
            return Err((
                StatusCode::CONFLICT,
                "Este turno já foi superado por mensagens mais novas.".to_string(),
            ));
        }
        let stale_ids: Vec<String> = after.iter().map(|m| m.id.clone()).collect();
        state
            .db
            .delete_messages_by_ids(&stale_ids)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        history.truncate(index);
        persist_user_message = false;
    } else if payload.regenerate {
        if history.is_empty() {
            // A tentativa original nunca chegou ao servidor: salva agora.
            persist_user_message = true;
        } else {
            let Some(index) = history.iter().rposition(|m| m.role == "user") else {
                return Err((StatusCode::BAD_REQUEST, "Nada para regenerar.".to_string()));
            };
            if history[index].content != payload.content {
                return Err((
                    StatusCode::CONFLICT,
                    "A última mensagem mudou. Recarregue a conversa e tente de novo.".to_string(),
                ));
            }
            if let Some(turn_id) = client_turn_id {
                state
                    .db
                    .set_message_client_turn(&history[index].id, turn_id)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            }
            let stale_ids: Vec<String> =
                history[index + 1..].iter().map(|m| m.id.clone()).collect();
            state
                .db
                .delete_messages_by_ids(&stale_ids)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            history.truncate(index);
            persist_user_message = false;
        }
    }

    if existing_turn.is_none() {
        let _ = state
            .db
            .check_and_record_moderation(
                Some(&user.id),
                Some(&user.email),
                Some(&user.name),
                Some(&conversation.id),
                &payload.content,
            )
            .await;
    }

    let context = state
        .orchestrator
        .assemble_context(
            &user.id,
            &settings,
            &history,
            &payload.content,
            payload.attachments.as_deref(),
            payload.project_id.as_deref(),
        )
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if persist_user_message {
        let att_json = payload
            .attachments
            .as_ref()
            .map(|a| serde_json::to_string(a).unwrap_or_default());
        state
            .db
            .add_message_with_client_turn(
                &conversation.id,
                "user",
                &payload.content,
                att_json.as_deref(),
                client_turn_id,
            )
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    Ok(PreparedTurn {
        conversation_id: conversation.id,
        context,
        chain,
        temperature: settings.temperature,
    })
}

pub async fn chat_sync(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Json<SendMessageSyncResponse>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let turn = prepare_turn(&state, &user, &payload).await?;
    let reply = state
        .provider
        .chat_sync(&turn.chain, turn.context, turn.temperature)
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e))?;
    let assistant_msg = state
        .db
        .add_message(&turn.conversation_id, "assistant", &reply, None)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let messages = state
        .db
        .list_messages(&turn.conversation_id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let user_msg = messages
        .into_iter()
        .rev()
        .find(|m| m.role == "user")
        .ok_or((StatusCode::INTERNAL_SERVER_ERROR, "Turno não encontrado.".to_string()))?;
    Ok(Json(SendMessageSyncResponse {
        conversation_id: turn.conversation_id,
        user_message: user_msg,
        assistant_message: assistant_msg,
    }))
}

pub async fn chat_stream(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let turn = prepare_turn(&state, &user, &payload).await?;

    let (tx, mut rx) = mpsc::channel::<Result<String, String>>(100);
    let provider = state.provider.clone();
    tokio::spawn(async move {
        provider.chat_stream(turn.chain, turn.context, turn.temperature, tx).await;
    });

    let db = state.db.clone();
    let conv_id = turn.conversation_id;
    let output_stream = stream! {
        yield Ok(Event::default().data(
            serde_json::json!({"type": "start", "conversation_id": conv_id}).to_string(),
        ));
        let mut full = String::new();
        let mut failed = false;
        while let Some(msg) = rx.recv().await {
            match msg {
                Ok(token) => {
                    full.push_str(&token);
                    yield Ok(Event::default().data(
                        serde_json::json!({"type": "token", "token": token}).to_string(),
                    ));
                }
                Err(err) => {
                    failed = true;
                    yield Ok(Event::default().data(
                        serde_json::json!({"type": "error", "error": err, "conversation_id": conv_id}).to_string(),
                    ));
                    break;
                }
            }
        }
        if !failed {
            if !full.is_empty() {
                let _ = db.add_message(&conv_id, "assistant", &full, None).await;
            }
            yield Ok(Event::default().data(
                serde_json::json!({"type": "done", "conversation_id": conv_id}).to_string(),
            ));
        } else if !full.is_empty() {
            // Resposta parcial real fica salva; o erro já foi avisado ao cliente.
            let _ = db.add_message(&conv_id, "assistant", &full, None).await;
        }
    };
    Ok(Sse::new(output_stream).keep_alive(KeepAlive::default()))
}
