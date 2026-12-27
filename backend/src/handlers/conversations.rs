use crate::handlers::auth::require_user;
use crate::handlers::chat::AppState;
use crate::models::{Conversation, CreateConversationRequest, Message, UpdateConversationRequest, DEFAULT_MODEL};
use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct SearchQuery {
    pub q: Option<String>,
}

#[derive(Serialize)]
pub struct ConversationDetail {
    pub conversation: Conversation,
    pub messages: Vec<Message>,
}

fn sanitize_title(title: &str) -> String {
    let clean: String = title.chars().filter(|c| !c.is_control()).take(100).collect();
    let trimmed = clean.trim();
    if trimmed.is_empty() { "Nova conversa".to_string() } else { trimmed.to_string() }
}

pub async fn list_conversations(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<SearchQuery>,
) -> Result<Json<Vec<Conversation>>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    state
        .db
        .list_conversations(&user.id, query.q.as_deref())
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn get_conversation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<ConversationDetail>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let conversation = state
        .db
        .get_conversation(&user.id, &id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::NOT_FOUND, "Conversa não encontrada.".to_string()))?;
    let messages = state
        .db
        .list_messages(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(ConversationDetail { conversation, messages }))
}

pub async fn create_conversation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateConversationRequest>,
) -> Result<Json<Conversation>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let title = sanitize_title(payload.title.as_deref().unwrap_or("Nova conversa"));
    let chain = state.orchestrator.model_chain(payload.model.as_deref());
    let model = chain.first().map(|s| s.as_str()).unwrap_or(DEFAULT_MODEL);
    state
        .db
        .create_conversation(&user.id, &title, model)
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn update_conversation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateConversationRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let updated = state
        .db
        .update_conversation_title(&user.id, &id, &sanitize_title(&payload.title))
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if updated { Ok(StatusCode::NO_CONTENT) } else { Err((StatusCode::NOT_FOUND, "Conversa não encontrada.".to_string())) }
}

pub async fn delete_conversation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let deleted = state
        .db
        .delete_conversation(&user.id, &id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if deleted { Ok(StatusCode::NO_CONTENT) } else { Err((StatusCode::NOT_FOUND, "Conversa não encontrada.".to_string())) }
}
