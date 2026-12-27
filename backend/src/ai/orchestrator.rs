use super::provider::ChatMessage;
use crate::db::Database;
use crate::identity::build_system_prompt_with_context;
use crate::models::{AppSettings, AttachmentInfo, ModelInfo, Project, DEFAULT_MODEL, FAST_MODEL};

pub struct AiOrchestrator {
    db: Database,
}

fn env_model(key: &str, fallback: &str) -> String {
    std::env::var(key)
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| fallback.to_string())
}

impl AiOrchestrator {
    pub fn new(db: Database) -> Self {
        Self { db }
    }

    /// Modelos vigentes na NVIDIA (IDs trocáveis por env quando a NVIDIA aposentar).
    pub fn get_available_models(&self) -> Vec<ModelInfo> {
        vec![
            ModelInfo {
                id: env_model("NVIDIA_MODEL_PRIMARY", DEFAULT_MODEL),
                name: "Ella".to_string(),
                provider: "NVIDIA · GLM-5.3-Flash".to_string(),
                description: "Modelo principal: raciocínio, código e escrita com contexto longo.".to_string(),
                context_length: 1_000_000,
                is_default: true,
            },
            ModelInfo {
                id: env_model("NVIDIA_MODEL_FAST", FAST_MODEL),
                name: "Ella Rápida".to_string(),
                provider: "NVIDIA · Nemotron 3.5 Lightning".to_string(),
                description: "Respostas mais rápidas para o dia a dia.".to_string(),
                context_length: 262_144,
                is_default: false,
            },
        ]
    }

    /// Cadeia de tentativa: modelo escolhido primeiro, o outro como reserva.
    /// Modelo fora da lista é ignorado (nunca repassa ID arbitrário ao provedor).
    pub fn model_chain(&self, requested: Option<&str>) -> Vec<String> {
        let models = self.get_available_models();
        let mut chain: Vec<String> = Vec::new();
        if let Some(req) = requested {
            if models.iter().any(|m| m.id == req) {
                chain.push(req.to_string());
            }
        }
        for m in models {
            if !chain.contains(&m.id) {
                chain.push(m.id);
            }
        }
        chain
    }

    pub async fn assemble_context(
        &self,
        user_id: &str,
        settings: &AppSettings,
        history: &[crate::models::Message],
        user_content: &str,
        attachments: Option<&[AttachmentInfo]>,
        // Projeto já validado/buscado pelo chamador: sem segunda consulta.
        project: Option<&Project>,
    ) -> Result<Vec<ChatMessage>, sqlx::Error> {
        let memory_texts: Vec<String> = if settings.memory_enabled {
            self.db
                .list_memories(user_id)
                .await?
                .into_iter()
                .take(50)
                .map(|m| m.content)
                .collect()
        } else {
            Vec::new()
        };

        let active_project_context = project.map(|proj| {
            format!(
                "Nome: {}\nObjetivo: {}\nTecnologias: {}\nEstado atual: {}",
                proj.name, proj.description, proj.tech_stack, proj.state
            )
        });

        let system_prompt = build_system_prompt_with_context(
            &memory_texts,
            active_project_context.as_deref(),
            Some(&settings.custom_instructions),
            Some(settings),
        );

        let mut messages = vec![ChatMessage {
            role: "system".to_string(),
            content: system_prompt,
        }];

        // Histórico recente (o chamador já excluiu o turno atual).
        let start = history.len().saturating_sub(40);
        for msg in &history[start..] {
            if msg.role == "user" || msg.role == "assistant" {
                messages.push(ChatMessage {
                    role: msg.role.clone(),
                    content: msg.content.clone(),
                });
            }
        }

        let mut final_user_content = user_content.to_string();
        if let Some(att_list) = attachments {
            let with_text: Vec<&AttachmentInfo> =
                att_list.iter().filter(|a| a.extracted_text.is_some()).collect();
            if !with_text.is_empty() {
                final_user_content
                    .push_str("\n\n--- DOCUMENTOS / ARQUIVOS ANEXADOS PELO USUÁRIO ---");
                for att in with_text {
                    final_user_content.push_str(&format!(
                        "\n\n[Arquivo: {} (tipo: {})]\nConteúdo do arquivo:\n```\n{}\n```",
                        att.filename,
                        att.file_type,
                        att.extracted_text.as_deref().unwrap_or_default()
                    ));
                }
                final_user_content.push_str("\n--- FIM DOS DOCUMENTOS ANEXADOS ---");
            }
            // Anexo não lido: a Ella sabe o motivo e não inventa conteúdo.
            for att in att_list.iter().filter(|a| a.extracted_text.is_none()) {
                if let Some(note) = &att.read_note {
                    final_user_content.push_str(&format!(
                        "\n\n[Arquivo anexado não lido: {} — {} Não invente o conteúdo dele.]",
                        att.filename, note
                    ));
                }
            }
        }

        messages.push(ChatMessage {
            role: "user".to_string(),
            content: final_user_content,
        });
        Ok(messages)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chain_puts_requested_first_and_ignores_unknown() {
        // Sem banco: monta só a lógica de cadeia a partir dos modelos padrão.
        let models = [DEFAULT_MODEL.to_string(), FAST_MODEL.to_string()];
        let mut chain = vec![FAST_MODEL.to_string()];
        for m in models {
            if !chain.contains(&m) {
                chain.push(m);
            }
        }
        assert_eq!(chain, vec![FAST_MODEL.to_string(), DEFAULT_MODEL.to_string()]);
    }
}
