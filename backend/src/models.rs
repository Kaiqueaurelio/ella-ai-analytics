use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: String,
    pub email: String,
    pub name: String,
    pub avatar_url: Option<String>,
    pub provider: String, // "google" | "apple" | "local"
    pub provider_id: Option<String>,
    pub role: String, // "admin" | "user"
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Conversation {
    pub id: String,
    pub user_id: Option<String>,
    pub title: String,
    pub model: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Message {
    pub id: String,
    pub conversation_id: String,
    pub role: String, // "system", "user", "assistant"
    pub content: String,
    pub attachments: Option<String>, // JSON string de anexos
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Memory {
    pub id: String,
    pub user_id: Option<String>,
    pub content: String,
    pub category: String, // "preference", "fact", "instruction"
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Project {
    pub id: String,
    pub user_id: Option<String>,
    pub name: String,
    pub description: String,
    pub tech_stack: String,
    pub state: String,
    pub created_at: String,
    pub updated_at: String,
}

// Log de Moderação / Auditoria para o Administrador
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct AuditLog {
    pub id: String,
    pub user_id: Option<String>,
    pub user_email: Option<String>,
    pub user_name: Option<String>,
    pub conversation_id: Option<String>,
    pub content: String,
    pub flag_reason: String,
    pub severity: String, // "low", "medium", "high"
    pub status: String,   // "pending", "reviewed", "dismissed"
    pub ai_assessment: Option<String>, // Análise explicativa gerada pela IA
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct AssessPolicyRequest {
    pub message_id: Option<String>,
    pub log_id: Option<String>,
    pub content: String,
    pub user_email: Option<String>,
    pub user_name: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AssessPolicyResponse {
    pub log_id: String,
    pub violation_detected: bool,
    pub severity: String,
    pub policy_category: String,
    pub ai_explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttachmentInfo {
    pub filename: String,
    pub file_type: String,
    pub size_bytes: usize,
    pub extracted_text: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateConversationRequest {
    pub title: Option<String>,
    pub model: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateConversationRequest {
    pub title: String,
}

#[derive(Debug, Deserialize)]
pub struct SendMessageRequest {
    pub conversation_id: Option<String>,
    pub content: String,
    pub model: Option<String>,
    pub attachments: Option<Vec<AttachmentInfo>>,
    pub project_id: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct SendMessageSyncResponse {
    pub conversation_id: String,
    pub user_message: Message,
    pub assistant_message: Message,
}

#[derive(Debug, Deserialize)]
pub struct CreateMemoryRequest {
    pub content: String,
    pub category: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateProjectRequest {
    pub name: String,
    pub description: String,
    pub tech_stack: String,
    pub state: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModelInfo {
    pub id: String,
    pub name: String,
    pub provider: String,
    pub description: String,
    pub context_length: u32,
    pub is_default: bool,
}

// Configurações inspiradas na tela oficial de Personalização e Ajustes
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppSettings {
    pub user_name: String,
    pub default_model: String,
    pub temperature: f32,
    pub custom_instructions: String,
    pub theme: String, // "dark" | "light" | "system"
    // Personalização do Assistente (Estilo ChatGPT)
    pub memory_enabled: bool,
    pub warmth: String,          // "Padrão" | "Frio/Direto" | "Acolhedor" | "Muito Caloroso"
    pub enthusiasm: String,      // "Padrão" | "Baixo" | "Moderado" | "Alto"
    pub emoji_usage: String,     // "Padrão" | "Nenhum" | "Moderado" | "Frequente"
    pub titles_and_lists: String,// "Padrão" | "Mais listas" | "Apenas parágrafos" | "Mínimo de formatação"
    pub tone_style: String,      // "Amigável" | "Profissional" | "Objetivo" | "Descontraído"
    pub cordiality: String,      // "Padrão" | "Formal" | "Casual"
    pub visual_responses: String,// "Padrão" | "Conciso" | "Detalhado"
    pub code_review_mode: bool,  // Revisão técnica de código
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            user_name: "Kaique Aurélio".to_string(),
            default_model: "meta/llama-3.1-70b-instruct".to_string(),
            temperature: 0.7,
            custom_instructions: String::new(),
            theme: "dark".to_string(),
            memory_enabled: true,
            warmth: "Acolhedor".to_string(),
            enthusiasm: "Padrão".to_string(),
            emoji_usage: "Padrão".to_string(),
            titles_and_lists: "Padrão".to_string(),
            tone_style: "Amigável".to_string(),
            cordiality: "Padrão".to_string(),
            visual_responses: "Padrão".to_string(),
            code_review_mode: true,
        }
    }
}

// Modelos de Autenticação (Google, Apple e Sessão)
#[derive(Debug, Deserialize)]
pub struct SocialLoginRequest {
    pub provider: String, // "google" | "apple" | "demo"
    pub id_token: Option<String>,
    pub code: Option<String>,
    pub name: Option<String>,
    pub email: Option<String>,
    pub avatar_url: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub token: String,
    pub user: User,
}
