use super::provider::ChatMessage;
use crate::db::Database;
use crate::identity::build_system_prompt_with_context;
use crate::models::{AttachmentInfo, ModelInfo};

pub struct AiOrchestrator {
    db: Database,
}

impl AiOrchestrator {
    pub fn new(db: Database) -> Self {
        Self { db }
    }

    /// Retorna a lista de modelos de ponta suportados via NVIDIA NIM
    pub fn get_available_models(&self) -> Vec<ModelInfo> {
        vec![
            ModelInfo {
                id: "meta/llama-3.2-90b-vision-instruct".to_string(),
                name: "Ella Pro (Llama 3.1 70B)".to_string(),
                provider: "NVIDIA NIM / Meta".to_string(),
                description: "Modelo padrão mais equilibrado para raciocínio profundo, programação e escrita geral."
                    .to_string(),
                context_length: 128000,
                is_default: true,
            },
            ModelInfo {
                id: "nvidia/llama-3.1-nemotron-70b-instruct".to_string(),
                name: "Ella Ultra (Nemotron 70B)".to_string(),
                provider: "NVIDIA NIM".to_string(),
                description: "Otimizado pela NVIDIA para precisão de instruções e respostas detalhadas."
                    .to_string(),
                context_length: 128000,
                is_default: false,
            },
            ModelInfo {
                id: "meta/llama-3.1-8b-instruct".to_string(),
                name: "Ella Flash (Llama 3.1 8B)".to_string(),
                provider: "NVIDIA NIM / Meta".to_string(),
                description: "Extremamente veloz para perguntas diretas, tarefas rápidas e resumos."
                    .to_string(),
                context_length: 128000,
                is_default: false,
            },
            ModelInfo {
                id: "mistralai/mixtral-8x7b-instruct-v0.1".to_string(),
                name: "Ella Visionary (Mixtral 8x7B)".to_string(),
                provider: "NVIDIA NIM / Mistral".to_string(),
                description: "Arquitetura Mixture-of-Experts para criatividade, raciocínio lógico e idiomas."
                    .to_string(),
                context_length: 32768,
                is_default: false,
            },
        ]
    }

    /// Monta o array completo de mensagens para enviar à IA com todo o contexto
    pub async fn assemble_context(
        &self,
        conversation_id: Option<&str>,
        user_content: &str,
        attachments: Option<&[AttachmentInfo]>,
        project_id: Option<&str>,
    ) -> Result<Vec<ChatMessage>, sqlx::Error> {
        let settings = self.db.get_settings().await?;

        // 1. Memórias do sistema
        let memories = self.db.list_memories().await?;
        let memory_texts: Vec<String> = memories.into_iter().map(|m| m.content).collect();

        // 2. Projeto ativo
        let mut active_project_context = None;
        if let Some(pid) = project_id {
            if let Some(proj) = self.db.get_project(pid).await? {
                active_project_context = Some(format!(
                    "Nome: {}\nObjetivo: {}\nTecnologias: {}\nEstado atual: {}",
                    proj.name, proj.description, proj.tech_stack, proj.state
                ));
            }
        }

        // 3. Monta o Prompt de Sistema com a Identidade de Ella Ribeiro
        let system_prompt = build_system_prompt_with_context(
            &memory_texts,
            active_project_context.as_deref(),
            Some(&settings.custom_instructions),
            Some(&settings),
        );

        let mut messages = vec![ChatMessage {
            role: "system".to_string(),
            content: system_prompt,
        }];

        // 4. Histórico da conversa se já existir
        if let Some(cid) = conversation_id {
            let past_msgs = self.db.list_messages(cid).await?;
            for msg in past_msgs {
                messages.push(ChatMessage {
                    role: msg.role,
                    content: msg.content,
                });
            }
        }

        // 5. Mensagem do usuário com anexos se houver
        let mut final_user_content = user_content.to_string();
        if let Some(att_list) = attachments {
            if !att_list.is_empty() {
                final_user_content.push_str("\n\n--- DOCUMENTOS / ARQUIVOS ANEXADOS PELO USUÁRIO ---");
                for att in att_list {
                    final_user_content.push_str(&format!(
                        "\n\n[Arquivo: {} (tipo: {})]",
                        att.filename, att.file_type
                    ));
                    if let Some(ref text) = att.extracted_text {
                        final_user_content.push_str(&format!("\nConteúdo do arquivo:\n```\n{}\n```", text));
                    }
                }
                final_user_content.push_str("\n--- FIM DOS DOCUMENTOS ANEXADOS ---\n");
            }
        }

        messages.push(ChatMessage {
            role: "user".to_string(),
            content: final_user_content,
        });

        Ok(messages)
    }
}
