use crate::handlers::chat::AppState;
use crate::models::{AssessPolicyRequest, AssessPolicyResponse, AuditLog, AuthResponse, SocialLoginRequest, User};
use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::json;
use uuid::Uuid;

pub async fn require_user(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<User, (StatusCode, String)> {
    let token = headers
        .get("Authorization")
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .ok_or((StatusCode::UNAUTHORIZED, "Faça login para continuar.".to_string()))?;
    state
        .db
        .get_user_by_session(token)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::UNAUTHORIZED, "Sessão inválida ou expirada. Faça login de novo.".to_string()))
}

async fn require_admin(state: &AppState, headers: &HeaderMap) -> Result<User, (StatusCode, String)> {
    let user = require_user(state, headers).await?;
    if user.role != "admin" {
        return Err((StatusCode::FORBIDDEN, "Acesso restrito ao administrador.".to_string()));
    }
    Ok(user)
}

/// Login Google real: o navegador envia o id_token do Google Identity Services
/// e o servidor valida assinatura/audiência/emissor/expiração via tokeninfo.
pub async fn social_login(
    State(state): State<AppState>,
    Json(payload): Json<SocialLoginRequest>,
) -> Result<Json<AuthResponse>, (StatusCode, String)> {
    if payload.provider.to_lowercase() != "google" {
        return Err((
            StatusCode::NOT_IMPLEMENTED,
            "Por enquanto o login é somente com Google.".to_string(),
        ));
    }
    let expected_audience = std::env::var("GOOGLE_CLIENT_ID")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .ok_or((StatusCode::SERVICE_UNAVAILABLE, "Login Google ainda não configurado no servidor.".to_string()))?;
    let id_token = payload
        .id_token
        .filter(|t| !t.trim().is_empty())
        .ok_or((StatusCode::UNAUTHORIZED, "Token de identidade Google ausente.".to_string()))?;

    let token_info = reqwest::Client::new()
        .get("https://oauth2.googleapis.com/tokeninfo")
        .query(&[("id_token", id_token.as_str())])
        .send()
        .await
        .map_err(|_| (StatusCode::BAD_GATEWAY, "Não foi possível validar a identidade com o Google.".to_string()))?;
    if !token_info.status().is_success() {
        return Err((StatusCode::UNAUTHORIZED, "Token Google inválido ou expirado.".to_string()));
    }
    let claims: serde_json::Value = token_info
        .json()
        .await
        .map_err(|_| (StatusCode::UNAUTHORIZED, "Resposta de identidade Google inválida.".to_string()))?;

    let aud_ok = claims.get("aud").and_then(|v| v.as_str()) == Some(expected_audience.trim());
    let iss = claims.get("iss").and_then(|v| v.as_str()).unwrap_or_default();
    let iss_ok = iss == "accounts.google.com" || iss == "https://accounts.google.com";
    let exp_ok = claims
        .get("exp")
        .and_then(|v| v.as_str().and_then(|s| s.parse::<i64>().ok()).or_else(|| v.as_i64()))
        .map(|exp| exp > chrono::Utc::now().timestamp())
        .unwrap_or(false);
    let verified = claims
        .get("email_verified")
        .and_then(|v| v.as_str())
        .map(|v| v == "true")
        .or_else(|| claims.get("email_verified").and_then(|v| v.as_bool()))
        .unwrap_or(false);
    if !aud_ok || !iss_ok || !exp_ok || !verified {
        return Err((StatusCode::UNAUTHORIZED, "A identidade Google não passou na validação.".to_string()));
    }

    let email = claims
        .get("email")
        .and_then(|v| v.as_str())
        .filter(|v| !v.is_empty())
        .ok_or((StatusCode::UNAUTHORIZED, "O Google não forneceu um e-mail verificado.".to_string()))?;
    let sub = claims.get("sub").and_then(|v| v.as_str());
    let name = claims.get("name").and_then(|v| v.as_str()).unwrap_or("Usuário");
    let avatar_url = claims.get("picture").and_then(|v| v.as_str());

    let user = state
        .db
        .get_or_create_user(email, name, avatar_url, "google", sub)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro no banco: {}", e)))?;

    let session_token = format!("{}{}", Uuid::new_v4(), Uuid::new_v4());
    state
        .db
        .create_session(&user.id, &session_token)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro ao criar sessão: {}", e)))?;

    Ok(Json(AuthResponse { token: session_token, user }))
}

pub async fn get_current_user(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<User>, (StatusCode, String)> {
    Ok(Json(require_user(&state, &headers).await?))
}

pub async fn logout(State(state): State<AppState>, headers: HeaderMap) -> StatusCode {
    if let Some(token) = headers
        .get("Authorization")
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
    {
        let _ = state.db.delete_session(token.trim()).await;
    }
    StatusCode::NO_CONTENT
}

/// Exclusão definitiva da conta e dos dados (LGPD, art. 18, VI).
pub async fn delete_current_user(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    state
        .db
        .delete_user(&user.id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(json!({
        "status": "success",
        "message": "Conta e dados excluídos definitivamente conforme a LGPD."
    })))
}

pub async fn get_oauth_config() -> Json<serde_json::Value> {
    let client_id = std::env::var("GOOGLE_CLIENT_ID").unwrap_or_default();
    Json(json!({
        "google": {
            "enabled": !client_id.trim().is_empty(),
            "client_id": client_id.trim(),
        }
    }))
}

// --- Administração ---

pub async fn list_audit_logs(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<AuditLog>>, (StatusCode, String)> {
    require_admin(&state, &headers).await?;
    state
        .db
        .list_audit_logs()
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn list_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<User>>, (StatusCode, String)> {
    require_admin(&state, &headers).await?;
    state
        .db
        .list_all_users()
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

#[derive(Deserialize)]
pub struct UpdateUserPlanRequest {
    pub plan: String,
}

/// Admin promove/rebaixa o plano de um usuário. O dono (ADMIN_EMAILS)
/// continua sempre Pro.
pub async fn update_user_plan(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateUserPlanRequest>,
) -> Result<Json<User>, (StatusCode, String)> {
    require_admin(&state, &headers).await?;
    let plan = payload.plan.trim().to_lowercase();
    if plan != "free" && plan != "pro" {
        return Err((StatusCode::BAD_REQUEST, "Plano inválido. Use free ou pro.".to_string()));
    }
    let target = state
        .db
        .get_user_by_id(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::NOT_FOUND, "Usuário não encontrado.".to_string()))?;
    if plan == "free" && crate::db::is_admin_email(&target.email) {
        return Err((
            StatusCode::BAD_REQUEST,
            "O dono da plataforma continua sempre Pro.".to_string(),
        ));
    }
    let updated = state
        .db
        .set_user_plan(&id, &plan)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::NOT_FOUND, "Usuário não encontrado.".to_string()))?;
    Ok(Json(updated))
}

#[derive(Deserialize)]
pub struct UpdateAuditStatusRequest {
    pub status: String,
}

pub async fn update_audit_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateAuditStatusRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    require_admin(&state, &headers).await?;
    if !["pending", "reviewed", "dismissed"].contains(&payload.status.as_str()) {
        return Err((StatusCode::BAD_REQUEST, "Status inválido.".to_string()));
    }
    state
        .db
        .update_audit_status(&id, &payload.status)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn assess_policy_violation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AssessPolicyRequest>,
) -> Result<Json<AssessPolicyResponse>, (StatusCode, String)> {
    require_admin(&state, &headers).await?;

    let prompt = format!(
        "Você é o auditor de políticas da plataforma Ella Ribeiro (Decode Analytics). \
         Avalie a mensagem abaixo quanto a jailbreak, ciberataque, armas/drogas, fraude ou assédio.\n\n\
         MENSAGEM:\n\"{}\"\n\n\
         Responda SOMENTE com JSON válido, sem markdown: \
         {{\"violation_detected\": true|false, \"severity\": \"low\"|\"medium\"|\"high\", \
         \"policy_category\": \"categoria ou Conforme\", \"ai_explanation\": \"explicação fundamentada\"}}",
        payload.content.chars().take(4000).collect::<String>()
    );
    let messages = vec![
        crate::ai::provider::ChatMessage {
            role: "system".to_string(),
            content: "Você responde estritamente em JSON estruturado.".to_string(),
        },
        crate::ai::provider::ChatMessage {
            role: "user".to_string(),
            content: prompt,
        },
    ];

    // Sem IA disponível, erro honesto — nunca avaliação fabricada.
    let chain = state.orchestrator.model_chain(None);
    let ai_text = state
        .provider
        .chat_sync(&chain, messages, 0.2)
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e))?;

    let clean = ai_text
        .trim()
        .trim_start_matches("```json")
        .trim_start_matches("```")
        .trim_end_matches("```")
        .trim();
    #[derive(Deserialize)]
    struct Parsed {
        violation_detected: bool,
        severity: String,
        policy_category: String,
        ai_explanation: String,
    }
    let parsed: Parsed = serde_json::from_str(clean).map_err(|_| {
        (StatusCode::BAD_GATEWAY, "A IA retornou uma avaliação em formato inválido.".to_string())
    })?;

    let log_id = if let Some(lid) = payload.log_id {
        state
            .db
            .save_audit_assessment(&lid, &parsed.ai_explanation)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        lid
    } else {
        state
            .db
            .insert_custom_audit_log(
                payload.user_email.as_deref(),
                payload.user_name.as_deref(),
                &payload.content,
                &parsed.policy_category,
                &parsed.severity,
                if parsed.violation_detected { "pending" } else { "reviewed" },
                Some(&parsed.ai_explanation),
            )
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .id
    };

    Ok(Json(AssessPolicyResponse {
        log_id,
        violation_detected: parsed.violation_detected,
        severity: parsed.severity,
        policy_category: parsed.policy_category,
        ai_explanation: parsed.ai_explanation,
    }))
}
