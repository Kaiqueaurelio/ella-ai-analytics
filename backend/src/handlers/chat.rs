use crate::ai::orchestrator::AiOrchestrator;
use crate::ai::provider::NvidiaNimProvider;
use crate::db::Database;
use crate::models::{SendMessageRequest, SendMessageSyncResponse};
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
use uuid::Uuid;

#[derive(Clone)]
pub struct AppState {
    pub db: Database,
    pub provider: NvidiaNimProvider,
    pub orchestrator: Arc<AiOrchestrator>,
}

fn validate_chat_payload(payload: &SendMessageRequest) -> Result<(), (StatusCode, String)> {
    if payload.content.trim().is_empty()
        && payload
            .attachments
            .as_ref()
            .map_or(true, |a| a.is_empty())
    {
        return Err((
            StatusCode::BAD_REQUEST,
            "O conteúdo da mensagem não pode ser vazio.".to_string(),
        ));
    }

    if payload.content.len() > 50_000 {
        return Err((
            StatusCode::PAYLOAD_TOO_LARGE,
            "A mensagem excede o limite máximo permitido de 50.000 caracteres por segurança.".to_string(),
        ));
    }

    if let Some(ref id) = payload.conversation_id {
        if id.len() > 100 || !id.chars().all(|c| c.is_alphanumeric() || c == '-' || c == '_') {
            return Err((
                StatusCode::BAD_REQUEST,
                "Identificador de conversa inválido.".to_string(),
            ));
        }
    }

    if let Some(ref pid) = payload.project_id {
        if pid.len() > 100 || !pid.chars().all(|c| c.is_alphanumeric() || c == '-' || c == '_') {
            return Err((
                StatusCode::BAD_REQUEST,
                "Identificador de projeto inválido.".to_string(),
            ));
        }
    }

    Ok(())
}

pub async fn chat_sync(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Json<SendMessageSyncResponse>, (StatusCode, String)> {
    validate_chat_payload(&payload)?;

    let current_user = if let Some(auth_h) = headers.get("Authorization").and_then(|h| h.to_str().ok()) {
        let token = auth_h.strip_prefix("Bearer ").unwrap_or(auth_h).trim();
        state.db.get_user_by_session(token).await.ok().flatten()
    } else {
        None
    };

    let conv_id = match payload.conversation_id {
        Some(id) if !id.trim().is_empty() => id,
        _ => {
            let new_id = Uuid::new_v4().to_string();
            let title = payload
                .content
                .chars()
                .take(35)
                .collect::<String>();
            let model_name = "meta/llama-3.2-90b-vision-instruct";
            state
                .db
                .create_conversation(&new_id, &title, model_name)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            new_id
        }
    };

    // Auditoria de Moderação de Segurança da Decode Analytics
    let _ = state.db.check_and_record_moderation(
        current_user.as_ref().map(|u| u.id.as_str()),
        current_user.as_ref().map(|u| u.email.as_str()),
        current_user.as_ref().map(|u| u.name.as_str()),
        Some(&conv_id),
        &payload.content,
    ).await;

    let att_json = payload.attachments.as_ref().map(|a| serde_json::to_string(a).unwrap_or_default());
    let user_msg = state
        .db
        .add_message(&conv_id, "user", &payload.content, att_json.as_deref())
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let context_messages = state
        .orchestrator
        .assemble_context(
            Some(&conv_id),
            &payload.content,
            payload.attachments.as_deref(),
            payload.project_id.as_deref(),
        )
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    // Modelo gerenciado internamente pelo backend da Decode Analytics
    let model = "meta/llama-3.2-90b-vision-instruct";
    let settings = state.db.get_settings().await.unwrap_or_default();

    let reply = state
        .provider
        .chat_sync(model, context_messages, settings.temperature)
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e))?;

    let assistant_msg = state
        .db
        .add_message(&conv_id, "assistant", &reply, None)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(SendMessageSyncResponse {
        conversation_id: conv_id,
        user_message: user_msg,
        assistant_message: assistant_msg,
    }))
}

pub async fn chat_stream(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, (StatusCode, String)> {
    validate_chat_payload(&payload)?;

    let current_user = if let Some(auth_h) = headers.get("Authorization").and_then(|h| h.to_str().ok()) {
        let token = auth_h.strip_prefix("Bearer ").unwrap_or(auth_h).trim();
        state.db.get_user_by_session(token).await.ok().flatten()
    } else {
        None
    };

    let is_new = payload.conversation_id.is_none()
        || payload
            .conversation_id
            .as_ref()
            .map(|s| s.trim().is_empty())
            .unwrap_or(true);

    let conv_id = if is_new {
        let new_id = Uuid::new_v4().to_string();
        let title = payload.content.chars().take(35).collect::<String>();
        let model_name = "meta/llama-3.2-90b-vision-instruct";
        state
            .db
            .create_conversation(&new_id, &title, model_name)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        new_id
    } else {
        payload.conversation_id.clone().unwrap()
    };

    // Auditoria de Moderação de Segurança da Decode Analytics
    let _ = state.db.check_and_record_moderation(
        current_user.as_ref().map(|u| u.id.as_str()),
        current_user.as_ref().map(|u| u.email.as_str()),
        current_user.as_ref().map(|u| u.name.as_str()),
        Some(&conv_id),
        &payload.content,
    ).await;

    let att_json = payload.attachments.as_ref().map(|a| serde_json::to_string(a).unwrap_or_default());
    let _ = state
        .db
        .add_message(&conv_id, "user", &payload.content, att_json.as_deref())
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let context_messages = state
        .orchestrator
        .assemble_context(
            Some(&conv_id),
            &payload.content,
            payload.attachments.as_deref(),
            payload.project_id.as_deref(),
        )
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    // O modelo fica 100% gerenciado internamente pelo backend da Decode Analytics
    let model = "meta/llama-3.2-90b-vision-instruct".to_string();

    let settings = state.db.get_settings().await.unwrap_or_default();
    let temperature = settings.temperature;

    let (tx, mut rx) = mpsc::channel::<Result<String, String>>(100);

    let provider = state.provider.clone();
    tokio::spawn(async move {
        provider
            .chat_stream(&model, context_messages, temperature, tx)
            .await;
    });

    let db_clone = state.db.clone();
    let conv_id_clone = conv_id.clone();

    let output_stream = stream! {
        let start_event = serde_json::json!({
            "type": "start",
            "conversation_id": conv_id_clone
        });
        yield Ok(Event::default().data(start_event.to_string()));

        let mut full_response = String::new();

        while let Some(msg_res) = rx.recv().await {
            match msg_res {
                Ok(token) => {
                    full_response.push_str(&token);
                    let token_event = serde_json::json!({
                        "type": "token",
                        "token": token
                    });
                    yield Ok(Event::default().data(token_event.to_string()));
                }
                Err(err) => {
                    let err_event = serde_json::json!({
                        "type": "error",
                        "error": err
                    });
                    yield Ok(Event::default().data(err_event.to_string()));
                    return;
                }
            }
        }

        if !full_response.is_empty() {
            let _ = db_clone.add_message(&conv_id_clone, "assistant", &full_response, None).await;
        }

        let done_event = serde_json::json!({
            "type": "done",
            "conversation_id": conv_id_clone
        });
        yield Ok(Event::default().data(done_event.to_string()));
    };

    Ok(Sse::new(output_stream).keep_alive(KeepAlive::default()))
}
