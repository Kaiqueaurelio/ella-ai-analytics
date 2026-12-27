use serde::{Deserialize, Serialize};

pub const DEFAULT_MODEL: &str = "z-ai/glm-5.3-flash";
pub const FAST_MODEL: &str = "nvidia/nemotron-3.5-lightning-30b-a3b";

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: String,
    pub email: String,
    pub name: String,
    pub avatar_url: Option<String>,
    pub provider: String,
    pub provider_id: Option<String>,
    pub role: String,
    pub plan: String,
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
    pub role: String,
    pub content: String,
    pub attachments: Option<String>,
    pub created_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_turn_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Memory {
    pub id: String,
    pub user_id: Option<String>,
    pub content: String,
    pub category: String,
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

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct AuditLog {
    pub id: String,
    pub user_id: Option<String>,
    pub user_email: Option<String>,
    pub user_name: Option<String>,
    pub conversation_id: Option<String>,
    pub content: String,
    pub flag_reason: String,
    pub severity: String,
    pub status: String,
    pub ai_assessment: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct AssessPolicyRequest {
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
    /// Aviso honesto quando o conteúdo não foi lido (PDF escaneado, imagem...).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub read_note: Option<String>,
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
    /// Quando true, regenera a última resposta sem duplicar a mensagem do usuário.
    #[serde(default)]
    pub regenerate: bool,
    /// ID gerado pelo cliente para o turno. Repetir a mesma tentativa
    /// (ex.: conexão caiu depois de o servidor salvar) não duplica a mensagem.
    #[serde(default)]
    pub client_turn_id: Option<String>,
    /// Modo de resposta em linguagem humana: "rapido" | "equilibrado" | "profundo".
    #[serde(default)]
    pub mode: Option<String>,
    /// Quando true, busca na web (1 busca) e injeta fontes numeradas.
    #[serde(default)]
    pub web_search: bool,
    /// Temperatura do modo escolhido; o servidor limita ao intervalo seguro.
    #[serde(default)]
    pub temperature: Option<f32>,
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

/// Configurações reais por usuário. Só campos que o app de fato aplica.
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(default)]
pub struct AppSettings {
    pub user_name: String,
    pub default_model: String,
    pub temperature: f32,
    pub custom_instructions: String,
    pub theme: String,
    pub memory_enabled: bool,
    pub warmth: String,
    pub enthusiasm: String,
    pub emoji_usage: String,
    pub titles_and_lists: String,
    pub tone_style: String,
    pub cordiality: String,
    pub visual_responses: String,
    pub code_review_mode: bool,
    pub nickname: Option<String>,
    pub occupation: Option<String>,
    pub about_you: Option<String>,
    pub voice_name: Option<String>,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            user_name: String::new(),
            // Novo usuário começa no modo Rápido; quem já salvou modo mantém o seu.
            default_model: FAST_MODEL.to_string(),
            temperature: 0.4,
            custom_instructions: String::new(),
            theme: "dark".to_string(),
            memory_enabled: true,
            warmth: "Padrão".to_string(),
            enthusiasm: "Padrão".to_string(),
            emoji_usage: "Padrão".to_string(),
            titles_and_lists: "Padrão".to_string(),
            tone_style: "Padrão".to_string(),
            cordiality: "Padrão".to_string(),
            visual_responses: "Padrão".to_string(),
            code_review_mode: false,
            nickname: None,
            occupation: None,
            about_you: None,
            voice_name: Some("Isabela".to_string()),
        }
    }
}

impl AppSettings {
    pub fn sanitized(mut self) -> Self {
        self.temperature = self.temperature.clamp(0.0, 1.5);
        if self.default_model.trim().is_empty() {
            self.default_model = FAST_MODEL.to_string();
        }
        self.custom_instructions = self.custom_instructions.trim().chars().take(4000).collect();
        self.user_name = self.user_name.trim().chars().take(80).collect();
        let clean = |value: Option<String>, limit: usize| {
            value
                .map(|v| v.trim().chars().take(limit).collect::<String>())
                .filter(|v| !v.is_empty())
        };
        self.nickname = clean(self.nickname, 80);
        self.occupation = clean(self.occupation, 120);
        self.about_you = clean(self.about_you, 2000);
        self
    }
}

#[derive(Debug, Deserialize)]
pub struct SocialLoginRequest {
    pub provider: String,
    pub id_token: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub token: String,
    pub user: User,
}

#[derive(Debug, Deserialize)]
pub struct TtsRequest {
    pub text: String,
    pub voice: Option<String>,
}
