use crate::handlers::chat::AppState;
use crate::models::{AuthResponse, SocialLoginRequest, User};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    Json,
};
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

    let email = payload.email.unwrap_or_else(|| {
        if provider == "apple" {
            format!("usuario_{}@privaterelay.appleid.com", Uuid::new_v4().to_string().chars().take(8).collect::<String>())
        } else {
            format!("usuario_{}@gmail.com", Uuid::new_v4().to_string().chars().take(8).collect::<String>())
        }
    });

    let name = payload.name.unwrap_or_else(|| {
        if provider == "apple" {
            "Usuário Apple".to_string()
        } else {
            "Usuário Google".to_string()
        }
    });

    let avatar_url = payload.avatar_url.or_else(|| {
        if provider == "google" {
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
