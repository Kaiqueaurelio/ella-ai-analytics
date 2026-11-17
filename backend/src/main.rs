mod ai;
mod db;
mod handlers;
mod identity;
mod models;

use ai::orchestrator::AiOrchestrator;
use ai::provider::NvidiaNimProvider;
use axum::{
    extract::{DefaultBodyLimit, Request},
    http::{header, HeaderValue},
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
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

async fn security_headers_middleware(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    let headers = res.headers_mut();
    headers.insert(header::X_CONTENT_TYPE_OPTIONS, HeaderValue::from_static("nosniff"));
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(header::X_XSS_PROTECTION, HeaderValue::from_static("1; mode=block"));
    headers.insert(header::REFERRER_POLICY, HeaderValue::from_static("strict-origin-when-cross-origin"));
    headers.insert(
        header::HeaderName::from_static("permissions-policy"),
        HeaderValue::from_static("camera=(), microphone=(self), geolocation=()"),
    );
    res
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

    println!("========================================================");
    println!("               ELLA RIBEIRO - BACKEND                   ");
    println!("   Plataforma de IA - Desenvolvida pela Decode Analytics");
    println!("========================================================");

    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "sqlite:ella_ribeiro.db?mode=rwc".to_string());
    println!("[DB] Conectando ao banco de dados SQLite: {}", database_url);
    let db = Database::new(&database_url).await?;

    let api_key = std::env::var("NVIDIA_API_KEY")
        .map_err(|_| "NVIDIA_API_KEY não configurada. Defina a variável de ambiente antes de iniciar o backend.")?;
    let base_url = std::env::var("NVIDIA_BASE_URL")
        .unwrap_or_else(|_| "https://integrate.api.nvidia.com/v1".to_string());

    println!("[IA] Provedor de IA configurado internamente: {}", base_url);

    let provider = NvidiaNimProvider::new(api_key, base_url);
    let orchestrator = Arc::new(AiOrchestrator::new(db.clone()));

    let state = AppState {
        db,
        provider,
        orchestrator,
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        // Health
        .route("/api/health", get(handlers::settings::health_check))
        // Autenticação (Google, Apple, Sessão)
        .route("/api/auth/social", post(handlers::auth::social_login))
        .route(
            "/api/auth/me",
            get(handlers::auth::get_current_user).delete(handlers::auth::delete_current_user),
        )
        .route("/api/auth/logout", post(handlers::auth::logout))
        .route("/api/auth/config", get(handlers::auth::get_oauth_config))
        // Rotas Administrativas (Auditoria e Moderação - Apenas Administrador)
        .route("/api/admin/audit-logs", get(handlers::auth::list_audit_logs))
        .route("/api/admin/users", get(handlers::auth::list_users))
        .route("/api/admin/audit-logs/:id/status", patch(handlers::auth::update_audit_status))
        .route("/api/admin/assess-policy", post(handlers::auth::assess_policy_violation))
        // Chat
        .route("/api/chat", post(handlers::chat::chat_stream))
        .route("/api/chat/sync", post(handlers::chat::chat_sync))
        // Conversas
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
        // Memória e Projetos
        .route(
            "/api/memories",
            get(handlers::memories::list_memories)
                .post(handlers::memories::create_memory),
        )
        .route("/api/memories/:id", delete(handlers::memories::delete_memory))
        .route(
            "/api/projects",
            get(handlers::memories::list_projects)
                .post(handlers::memories::create_project),
        )
        .route("/api/projects/:id", delete(handlers::memories::delete_project))
        // Upload / Arquivos (com limite dedicado de 20 MB)
        .route(
            "/api/upload",
            post(handlers::files::upload_file).layer(DefaultBodyLimit::max(20 * 1024 * 1024)),
        )
        // Configurações e Modelos
        .route(
            "/api/settings",
            get(handlers::settings::get_settings)
                .post(handlers::settings::update_settings),
        )
        .route("/api/models", get(handlers::settings::list_models))
        // Limite global padrão de 2 MB para prevenir ataques de estouro de memória (DoS)
        .layer(DefaultBodyLimit::max(2 * 1024 * 1024))
        // Cabeçalhos de Segurança HTTP (OWASP / LGPD)
        .layer(middleware::from_fn(security_headers_middleware))
        .layer(cors)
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
