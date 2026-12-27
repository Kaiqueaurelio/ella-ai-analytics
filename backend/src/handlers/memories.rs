use crate::handlers::auth::require_user;
use crate::handlers::chat::AppState;
use crate::models::{CreateMemoryRequest, CreateProjectRequest, Memory, Project};
use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};

fn clean(value: &str, max: usize) -> String {
    value.chars().filter(|c| !c.is_control() || *c == '\n').take(max).collect::<String>().trim().to_string()
}

pub async fn list_memories(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<Memory>>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    state.db.list_memories(&user.id).await.map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn create_memory(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateMemoryRequest>,
) -> Result<Json<Memory>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let content = clean(&payload.content, 2000);
    if content.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "A memória não pode ser vazia.".to_string()));
    }
    let category = clean(payload.category.as_deref().unwrap_or("fact"), 40);
    state.db.add_memory(&user.id, &content, &category).await.map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn delete_memory(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let deleted = state.db.delete_memory(&user.id, &id).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if deleted { Ok(StatusCode::NO_CONTENT) } else { Err((StatusCode::NOT_FOUND, "Memória não encontrada.".to_string())) }
}

pub async fn list_projects(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<Project>>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    state.db.list_projects(&user.id).await.map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn create_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateProjectRequest>,
) -> Result<Json<Project>, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let name = clean(&payload.name, 120);
    if name.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "O projeto precisa de um nome.".to_string()));
    }
    state
        .db
        .create_project(
            &user.id,
            &name,
            &clean(&payload.description, 4000),
            &clean(&payload.tech_stack, 500),
            &clean(payload.state.as_deref().unwrap_or("Em andamento"), 2000),
        )
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn delete_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    let user = require_user(&state, &headers).await?;
    let deleted = state.db.delete_project(&user.id, &id).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if deleted { Ok(StatusCode::NO_CONTENT) } else { Err((StatusCode::NOT_FOUND, "Projeto não encontrado.".to_string())) }
}
