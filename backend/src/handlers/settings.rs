use crate::handlers::chat::AppState;
use crate::models::{AppSettings, ModelInfo};
use axum::{
    extract::State,
    http::StatusCode,
    Json,
};
use serde_json::json;

pub async fn get_settings(
    State(state): State<AppState>,
) -> Result<Json<AppSettings>, (StatusCode, String)> {
    let s = state
        .db
        .get_settings()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(s))
}

pub async fn update_settings(
    State(state): State<AppState>,
    Json(payload): Json<AppSettings>,
) -> Result<StatusCode, (StatusCode, String)> {
    state
        .db
        .save_settings(&payload)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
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
