mod ai;
mod db;
mod handlers;
mod identity;
mod models;
mod web_search;

use ai::orchestrator::AiOrchestrator;
use ai::provider::NvidiaNimProvider;
use axum::{
    extract::{DefaultBodyLimit, Request},
    http::{header, HeaderValue, Method},
    middleware::{self, Next},
    response::Response,
    routing::{delete, get, patch, post},
    Router,
};
use db::Database;
use dotenvy::dotenv;
use handlers::chat::AppState;
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

async fn security_headers(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    let headers = res.headers_mut();
    headers.insert(header::X_CONTENT_TYPE_OPTIONS, HeaderValue::from_static("nosniff"));
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(header::REFERRER_POLICY, HeaderValue::from_static("strict-origin-when-cross-origin"));
    headers.insert(
        header::HeaderName::from_static("permissions-policy"),
        HeaderValue::from_static("camera=(), microphone=(self), geolocation=()"),
    );
    res
}

fn cors_layer() -> CorsLayer {
    // Origens do frontend (separadas por vírgula). Sem env, só desenvolvimento local.
    let origins: Vec<HeaderValue> = std::env::var("CORS_ORIGINS")
        .unwrap_or_else(|_| "http://localhost:5173,http://127.0.0.1:5173".to_string())
        .split(',')
        .map(|o| o.trim().trim_end_matches('/').to_string())
        .filter(|o| !o.is_empty())
        .filter_map(|o| HeaderValue::from_str(&o).ok())
        .collect();
    CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([Method::GET, Method::POST, Method::PATCH, Method::DELETE, Method::OPTIONS])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE, header::ACCEPT])
        // Preflight em cache por 24h: menos OPTIONS antes de cada chamada.
        .max_age(std::time::Duration::from_secs(86400))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenv().ok();
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info,ella_ribeiro_backend=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let database_url = std::env::var("DATABASE_URL").map_err(|_| {
        "DATABASE_URL não configurada. Aponte para um Postgres (ex.: Neon gratuito)."
    })?;
    if !database_url.starts_with("postgres://") && !database_url.starts_with("postgresql://") {
        return Err("DATABASE_URL precisa ser uma URL de Postgres.".into());
    }
    let db = Database::new(&database_url).await?;
    println!("[DB] Postgres conectado e schema garantido.");

    let api_key = std::env::var("NVIDIA_API_KEY").ok().filter(|k| !k.trim().is_empty());
    if api_key.is_none() {
        println!("[IA] AVISO: NVIDIA_API_KEY ausente — chat responde erro honesto até configurar.");
    }
    let base_url = std::env::var("NVIDIA_BASE_URL")
        .unwrap_or_else(|_| "https://integrate.api.nvidia.com/v1".to_string());
    let provider = NvidiaNimProvider::new(api_key, base_url);
    let orchestrator = Arc::new(AiOrchestrator::new(db.clone()));
    let state = AppState { db, provider, orchestrator };

    let app = Router::new()
        .route("/api/health", get(handlers::settings::health_check))
        .route("/api/auth/social", post(handlers::auth::social_login))
        .route(
            "/api/auth/me",
            get(handlers::auth::get_current_user).delete(handlers::auth::delete_current_user),
        )
        .route("/api/auth/logout", post(handlers::auth::logout))
        .route("/api/auth/config", get(handlers::auth::get_oauth_config))
        .route("/api/admin/audit-logs", get(handlers::auth::list_audit_logs))
        .route("/api/admin/users", get(handlers::auth::list_users))
        .route(
            "/api/admin/users/:id/plan",
            patch(handlers::auth::update_user_plan),
        )
        .route("/api/admin/audit-logs/:id/status", patch(handlers::auth::update_audit_status))
        .route("/api/admin/assess-policy", post(handlers::auth::assess_policy_violation))
        .route("/api/chat", post(handlers::chat::chat_stream))
        .route("/api/chat/sync", post(handlers::chat::chat_sync))
        .route(
            "/api/conversations",
            get(handlers::conversations::list_conversations)
                .post(handlers::conversations::create_conversation),
        )
        .route(
            "/api/conversations/:id",
            get(handlers::conversations::get_conversation)
                .patch(handlers::conversations::update_conversation)
                .delete(handlers::conversations::delete_conversation),
        )
        .route(
            "/api/memories",
            get(handlers::memories::list_memories).post(handlers::memories::create_memory),
        )
        .route("/api/memories/:id", delete(handlers::memories::delete_memory))
        .route(
            "/api/projects",
            get(handlers::memories::list_projects).post(handlers::memories::create_project),
        )
        .route("/api/projects/:id", delete(handlers::memories::delete_project))
        .route(
            "/api/upload",
            post(handlers::files::upload_file).layer(DefaultBodyLimit::max(20 * 1024 * 1024)),
        )
        .route("/api/tts", post(handlers::settings::text_to_speech))
        .route(
            "/api/settings",
            get(handlers::settings::get_settings).post(handlers::settings::update_settings),
        )
        .route("/api/models", get(handlers::settings::list_models))
        .layer(DefaultBodyLimit::max(2 * 1024 * 1024))
        .layer(middleware::from_fn(security_headers))
        .layer(cors_layer())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8080".to_string())
        .parse()
        .unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!("[SERVIDOR] Ella Ribeiro Backend ouvindo em http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;
    Ok(())
}
