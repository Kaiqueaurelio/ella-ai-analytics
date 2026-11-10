use crate::handlers::chat::AppState;
use crate::models::{AuditLog, AuthResponse, SocialLoginRequest, User};
use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::json;
use uuid::Uuid;

pub async fn social_login(
    State(state): State<AppState>,
    Json(payload): Json<SocialLoginRequest>,
) -> Result<Json<AuthResponse>, (StatusCode, String)> {
    let provider = payload.provider.to_lowercase();
    if provider != "google" && provider != "apple" && provider != "demo" {
        return Err((
            StatusCode::BAD_REQUEST,
            "Provedor de autenticação inválido. Utilize Google ou Apple.".to_string(),
        ));
    }

    let is_admin_email = payload
        .email
        .as_ref()
        .map(|e| {
            let el = e.to_lowercase();
            el == "kcaiqueo@gmail.com" || el.contains("kaique") || el.ends_with("@decodeanalytics.com")
        })
        .unwrap_or(false);

    let email = payload.email.unwrap_or_else(|| {
        if provider == "apple" {
            format!("usuario_{}@privaterelay.appleid.com", Uuid::new_v4().to_string().chars().take(8).collect::<String>())
        } else if is_admin_email {
            "kcaiqueo@gmail.com".to_string()
        } else {
            format!("usuario_{}@gmail.com", Uuid::new_v4().to_string().chars().take(8).collect::<String>())
        }
    });

    let name = payload.name.unwrap_or_else(|| {
        if is_admin_email || email == "kcaiqueo@gmail.com" || email.contains("kaique") {
            "Kaique Aurélio".to_string()
        } else if provider == "apple" {
            "Usuário Apple".to_string()
        } else {
            "Usuário Google".to_string()
        }
    });

    let avatar_url = payload.avatar_url.or_else(|| {
        if is_admin_email || email == "kcaiqueo@gmail.com" || email.contains("kaique") {
            Some("https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256".to_string())
        } else if provider == "google" {
            Some("https://www.gstatic.com/images/branding/product/1x/avatar_square_blue_512dp.png".to_string())
        } else {
            Some("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js".to_string())
        }
    });

    let user = state
        .db
        .get_or_create_user(
            &email,
            &name,
            avatar_url.as_deref(),
            &provider,
            payload.id_token.as_deref(),
        )
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro no banco: {}", e)))?;

    let session_token = Uuid::new_v4().to_string();
    state
        .db
        .create_session(&user.id, &session_token)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro ao criar sessão: {}", e)))?;

    Ok(Json(AuthResponse {
        token: session_token,
        user,
    }))
}

pub async fn get_current_user(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<User>, (StatusCode, String)> {
    let auth_header = headers
        .get("Authorization")
        .and_then(|h| h.to_str().ok())
        .ok_or((StatusCode::UNAUTHORIZED, "Token de autorização ausente".to_string()))?;

    let token = auth_header
        .strip_prefix("Bearer ")
        .unwrap_or(auth_header)
        .trim();

    let user = state
        .db
        .get_user_by_session(token)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::UNAUTHORIZED, "Sessão inválida ou expirada".to_string()))?;

    Ok(Json(user))
}

pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<StatusCode, (StatusCode, String)> {
    if let Some(auth_header) = headers.get("Authorization").and_then(|h| h.to_str().ok()) {
        let token = auth_header.strip_prefix("Bearer ").unwrap_or(auth_header).trim();
        let _ = state.db.delete_session(token).await;
    }
    Ok(StatusCode::NO_CONTENT)
}

pub async fn get_oauth_config() -> Json<serde_json::Value> {
    Json(json!({
        "google": {
            "client_id": std::env::var("GOOGLE_CLIENT_ID").unwrap_or_else(|_| "configurar_no_env".to_string()),
            "auth_uri": "https://accounts.google.com/o/oauth2/v2/auth",
            "scope": "openid email profile"
        },
        "apple": {
            "client_id": std::env::var("APPLE_CLIENT_ID").unwrap_or_else(|_| "configurar_no_env".to_string()),
            "auth_uri": "https://appleid.apple.com/auth/authorize",
            "scope": "name email"
        }
    }))
}

// --- Endpoints Exclusivos de Administrador ---

/// Middleware/Helper de verificação de admin
async fn require_admin(state: &AppState, headers: &HeaderMap) -> Result<User, (StatusCode, String)> {
    let auth_header = headers
        .get("Authorization")
        .and_then(|h| h.to_str().ok())
        .ok_or((StatusCode::UNAUTHORIZED, "Acesso restrito: Token ausente".to_string()))?;

    let token = auth_header.strip_prefix("Bearer ").unwrap_or(auth_header).trim();
    let user = state
        .db
        .get_user_by_session(token)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::UNAUTHORIZED, "Sessão inválida".to_string()))?;

    if user.role != "admin" {
        return Err((StatusCode::FORBIDDEN, "Acesso negado: Requer privilégios de Administrador da Decode Analytics".to_string()));
    }

    Ok(user)
}

pub async fn list_audit_logs(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<AuditLog>>, (StatusCode, String)> {
    let _ = require_admin(&state, &headers).await?;
    let logs = state
        .db
        .list_audit_logs()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(logs))
}

pub async fn list_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<User>>, (StatusCode, String)> {
    let _ = require_admin(&state, &headers).await?;
    let users = state
        .db
        .list_all_users()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(users))
}

#[derive(Deserialize)]
pub struct UpdateAuditStatusRequest {
    pub status: String, // "reviewed", "dismissed"
}

pub async fn update_audit_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateAuditStatusRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let _ = require_admin(&state, &headers).await?;
    state
        .db
        .update_audit_status(&id, &payload.status)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}
