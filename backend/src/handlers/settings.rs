use crate::handlers::chat::AppState;
use crate::models::{AppSettings, ModelInfo};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    Json,
};
use serde_json::json;

pub async fn get_settings(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AppSettings>, (StatusCode, String)> {
    require_session(&state, &headers).await?;
    let s = state
        .db
        .get_settings()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(s))
}

pub async fn update_settings(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AppSettings>,
) -> Result<StatusCode, (StatusCode, String)> {
    require_session(&state, &headers).await?;
    state
        .db
        .save_settings(&payload)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

async fn require_session(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<(), (StatusCode, String)> {
    let token = headers.get("Authorization")
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer ").or(Some(h)))
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .ok_or((StatusCode::UNAUTHORIZED, "Sessão necessária.".to_string()))?;

    state.db.get_user_by_session(token).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::UNAUTHORIZED, "Sessão inválida ou expirada.".to_string()))?;
    Ok(())
}

pub async fn list_models(
    State(state): State<AppState>,
) -> Json<Vec<ModelInfo>> {
    Json(state.orchestrator.get_available_models())
}

pub async fn health_check() -> Json<serde_json::Value> {
    Json(json!({
        "status": "online",
        "app": "ELLA RIBEIRO",
        "organization": "Decode Analytics",
        "creator": "Kaique Aurélio",
        "version": "1.0.0"
    }))
}
