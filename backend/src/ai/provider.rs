use futures_util::StreamExt;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, CONTENT_TYPE};
use serde::{Deserialize, Serialize};
use tokio::sync::mpsc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize)]
pub struct ChatCompletionRequest {
    pub model: String,
    pub messages: Vec<ChatMessage>,
    pub stream: bool,
    pub max_tokens: u32,
    pub temperature: f32,
}

#[derive(Debug, Deserialize)]
pub struct StreamDelta {
    pub content: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct StreamChoice {
    pub delta: StreamDelta,
}

#[derive(Debug, Deserialize)]
pub struct StreamChunk {
    pub choices: Vec<StreamChoice>,
}

#[derive(Debug, Deserialize)]
pub struct NonStreamChoice {
    pub message: ChatMessage,
}

#[derive(Debug, Deserialize)]
pub struct NonStreamResponse {
    pub choices: Vec<NonStreamChoice>,
}

#[derive(Clone)]
pub struct NvidiaNimProvider {
    client: reqwest::Client,
    api_key: String,
    base_url: String,
}

impl NvidiaNimProvider {
    pub fn new(api_key: String, base_url: String) -> Self {
        Self {
            client: reqwest::Client::new(),
            api_key,
            base_url,
        }
    }

    pub async fn chat_sync(
        &self,
        model: &str,
        messages: Vec<ChatMessage>,
        temperature: f32,
    ) -> Result<String, String> {
        let url = format!("{}/chat/completions", self.base_url.trim_end_matches('/'));

        let body = ChatCompletionRequest {
            model: model.to_string(),
            messages,
            stream: false,
            max_tokens: 2048,
            temperature,
        };

        let mut headers = HeaderMap::new();
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        headers.insert(
            AUTHORIZATION,
            HeaderValue::from_str(&format!("Bearer {}", self.api_key))
                .map_err(|e| e.to_string())?,
        );

        let res = self
            .client
            .post(&url)
            .headers(headers)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Falha de conexão com a API da NVIDIA: {}", e))?;

        if !res.status().is_success() {
            let status = res.status();
            let err_text = res.text().await.unwrap_or_default();
            return Err(format!("Erro da API da NVIDIA ({}): {}", status, err_text));
        }

        let resp_json: NonStreamResponse = res
            .json()
            .await
            .map_err(|e| format!("Erro ao decodificar resposta JSON da API: {}", e))?;

        if let Some(choice) = resp_json.choices.first() {
            Ok(choice.message.content.clone())
        } else {
            Err("Nenhuma resposta retornada pelo modelo.".to_string())
        }
    }

    /// Inicia streaming de tokens através de um canal MPSC
    pub async fn chat_stream(
        &self,
        model: &str,
        messages: Vec<ChatMessage>,
        temperature: f32,
        sender: mpsc::Sender<Result<String, String>>,
    ) {
        let url = format!("{}/chat/completions", self.base_url.trim_end_matches('/'));

        let body = ChatCompletionRequest {
            model: model.to_string(),
            messages,
            stream: true,
            max_tokens: 3000,
            temperature,
        };

        let mut headers = HeaderMap::new();
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        if let Ok(auth_val) = HeaderValue::from_str(&format!("Bearer {}", self.api_key)) {
            headers.insert(AUTHORIZATION, auth_val);
        } else {
            let _ = sender.send(Err("Chave de API inválida.".to_string())).await;
            return;
        }

        let res = match self.client.post(&url).headers(headers).json(&body).send().await {
            Ok(r) => r,
            Err(e) => {
                let _ = sender
                    .send(Err(format!("Falha ao conectar com NVIDIA NIM: {}", e)))
                    .await;
                return;
            }
        };

        if !res.status().is_success() {
            let status = res.status();
            let err_body = res.text().await.unwrap_or_default();
            let _ = sender
                .send(Err(format!("Erro da API ({}): {}", status, err_body)))
                .await;
            return;
        }

        let mut stream = res.bytes_stream();
        let mut buffer = String::new();
        let mut received_content = false;
        let mut stream_finished = false;

        while let Some(chunk_res) = stream.next().await {
            match chunk_res {
                Ok(bytes) => {
                    buffer.push_str(&String::from_utf8_lossy(&bytes));

                    while let Some(pos) = buffer.find('\n') {
                        let line = buffer[..pos].trim_end_matches('\r').trim().to_string();
                        buffer = buffer[pos + 1..].to_string();

                        if line.is_empty() || line.starts_with(':') {
                            continue;
                        }

                        // SSE permite "data:" com ou sem espaço depois dos dois-pontos.
                        let Some(data) = line.strip_prefix("data:") else {
                            continue;
                        };
                        let data = data.trim();

                        if data == "[DONE]" {
                            stream_finished = true;
                            break;
                        }

                        match serde_json::from_str::<StreamChunk>(data) {
                            Ok(chunk_json) => {
                                if let Some(choice) = chunk_json.choices.first() {
                                    if let Some(token) = &choice.delta.content {
                                        if !token.is_empty() {
                                            received_content = true;
                                            if sender.send(Ok(token.clone())).await.is_err() {
                                                return;
                                            }
                                        }
                                    }
                                }
                            }
                            Err(error) => {
                                // Ignora eventos auxiliares não-JSON, mas não encerra o stream.
                                tracing::debug!("Evento SSE ignorado: {}", error);
                            }
                        }
                    }

                    if stream_finished {
                        break;
                    }
                }
                Err(e) => {
                    let _ = sender
                        .send(Err(format!("Erro ao ler stream de dados: {}", e)))
                        .await;
                    return;
                }
            }
        }

        // Alguns servidores encerram a conexão sem uma quebra de linha final.
        let remaining = buffer.trim().trim_start_matches("data:").trim();
        if !remaining.is_empty() && remaining != "[DONE]" {
            if let Ok(chunk_json) = serde_json::from_str::<StreamChunk>(remaining) {
                if let Some(choice) = chunk_json.choices.first() {
                    if let Some(token) = &choice.delta.content {
                        if !token.is_empty() {
                            received_content = true;
                            if sender.send(Ok(token.clone())).await.is_err() {
                                return;
                            }
                        }
                    }
                }
            }
        }

        if !received_content {
            let _ = sender
                .send(Err("A NVIDIA encerrou o fluxo sem retornar texto. Verifique o modelo e a disponibilidade da API.".to_string()))
                .await;
        }
    }
}
