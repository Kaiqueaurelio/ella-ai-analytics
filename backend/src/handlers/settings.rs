use crate::handlers::auth::require_user;
use crate::handlers::chat::AppState;
use crate::models::{AppSettings, ModelInfo, TtsRequest};
use axum::{
    extract::State,
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde_json::json;

pub async fn get_settings(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AppSettings>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let mut settings = state.db.get_settings(&user.id).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if settings.user_name.trim().is_empty() {
        settings.user_name = user.name.clone();
    }
    Ok(Json(settings))
}

pub async fn update_settings(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AppSettings>,
) -> Result<StatusCode, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    // Modelo padrão só aceita IDs da lista vigente.
    let mut settings = payload.sanitized();
    let chain = state.orchestrator.model_chain(Some(&settings.default_model));
    if let Some(first) = chain.first() {
        settings.default_model = first.clone();
    }
    state.db.save_settings(&user.id, &settings).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_models(State(state): State<AppState>) -> Json<Vec<ModelInfo>> {
    Json(state.orchestrator.get_available_models())
}

pub async fn health_check(State(state): State<AppState>) -> Json<serde_json::Value> {
    let db_ok = state.db.ping().await.is_ok();
    Json(json!({
        "status": if db_ok { "online" } else { "degraded" },
        "app": "Ella Ribeiro",
        "organization": "Decode Analytics",
        "creator": "Kaique Aurélio",
        "version": "1.0.0",
        "database": if db_ok { "ok" } else { "unreachable" },
        "ai_configured": state.provider.is_configured(),
        "google_login_configured": std::env::var("GOOGLE_CLIENT_ID").map(|v| !v.trim().is_empty()).unwrap_or(false),
    }))
}

const VOICES: &[&str] = &["Isabela", "Louise", "Diego"];

pub async fn text_to_speech(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<TtsRequest>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    require_user(&state, &headers).await?;
    let clean: String = payload
        .text
        .replace("```", " ")
        .chars()
        .filter(|c| !matches!(c, '#' | '*' | '_' | '`' | '>' | '[' | ']' | '(' | ')' | '|' | '~'))
        .collect();
    let clean = clean.split_whitespace().collect::<Vec<_>>().join(" ");
    let clean: String = clean.chars().take(1500).collect();
    if clean.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Texto vazio.".to_string()));
    }
    let voice = payload.voice.as_deref().filter(|v| VOICES.contains(v)).unwrap_or("Isabela");
    let audio = state
        .provider
        .synthesize_speech(&clean, voice)
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e))?;
    Ok(([(header::CONTENT_TYPE, "audio/wav")], audio))
}
