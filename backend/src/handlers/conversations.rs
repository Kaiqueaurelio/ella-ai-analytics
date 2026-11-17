use crate::handlers::chat::AppState;
use crate::models::{Conversation, CreateConversationRequest, Message, UpdateConversationRequest};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct SearchQuery {
    pub q: Option<String>,
}

#[derive(Serialize)]
pub struct ConversationDetail {
    pub conversation: Conversation,
    pub messages: Vec<Message>,
}

pub async fn list_conversations(
    State(state): State<AppState>,
    Query(query): Query<SearchQuery>,
) -> Result<Json<Vec<Conversation>>, (StatusCode, String)> {
    let convs = state
        .db
        .list_conversations(query.q.as_deref())
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(convs))
}

pub async fn get_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ConversationDetail>, (StatusCode, String)> {
    let conv = state
        .db
        .get_conversation(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::NOT_FOUND, "Conversa não encontrada".to_string()))?;

    let messages = state
        .db
        .list_messages(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(ConversationDetail {
        conversation: conv,
        messages,
    }))
}

fn sanitize_title(title: &str) -> String {
    let clean: String = title
        .chars()
        .filter(|c| !c.is_control())
        .take(100)
        .collect();
    let trimmed = clean.trim();
    if trimmed.is_empty() {
        "Nova conversa".to_string()
    } else {
        trimmed.to_string()
    }
}

pub async fn create_conversation(
    State(state): State<AppState>,
    Json(payload): Json<CreateConversationRequest>,
) -> Result<Json<Conversation>, (StatusCode, String)> {
    let id = Uuid::new_v4().to_string();
    let raw_title = payload.title.unwrap_or_else(|| "Nova conversa".to_string());
    let title = sanitize_title(&raw_title);
    let model = payload
        .model
        .unwrap_or_else(|| "meta/llama-3.2-90b-vision-instruct".to_string());

    let conv = state
        .db
        .create_conversation(&id, &title, &model)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(conv))
}

pub async fn update_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(payload): Json<UpdateConversationRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let title = sanitize_title(&payload.title);
    state
        .db
        .update_conversation_title(&id, &title)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::NO_CONTENT)
}

pub async fn delete_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    state
        .db
        .delete_conversation(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::NO_CONTENT)
}
