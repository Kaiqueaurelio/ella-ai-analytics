use futures_util::StreamExt;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, CONTENT_TYPE};
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tokio::sync::mpsc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize)]
struct ChatCompletionRequest {
    model: String,
    messages: Vec<ChatMessage>,
    stream: bool,
    max_tokens: u32,
    temperature: f32,
}

#[derive(Debug, Deserialize)]
struct StreamDelta {
    content: Option<String>,
}

#[derive(Debug, Deserialize)]
struct StreamChoice {
    delta: StreamDelta,
}

#[derive(Debug, Deserialize)]
struct StreamChunk {
    choices: Vec<StreamChoice>,
}

#[derive(Debug, Deserialize)]
struct NonStreamChoice {
    message: ChatMessage,
}

#[derive(Debug, Deserialize)]
struct NonStreamResponse {
    choices: Vec<NonStreamChoice>,
}

#[derive(Clone)]
pub struct NvidiaNimProvider {
    client: reqwest::Client,
    api_key: Option<String>,
    base_url: String,
}

impl NvidiaNimProvider {
    pub fn new(api_key: Option<String>, base_url: String) -> Self {
        let client = reqwest::Client::builder()
            .connect_timeout(Duration::from_secs(15))
            .build()
            .unwrap_or_default();
        Self { client, api_key, base_url }
    }

    pub fn is_configured(&self) -> bool {
        self.api_key.as_deref().map(|k| !k.trim().is_empty()).unwrap_or(false)
    }

    fn headers(&self) -> Result<HeaderMap, String> {
        let key = self
            .api_key
            .as_deref()
            .filter(|k| !k.trim().is_empty())
            .ok_or_else(|| "A IA ainda não foi configurada no servidor (chave NVIDIA ausente).".to_string())?;
        let mut headers = HeaderMap::new();
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        headers.insert(
            AUTHORIZATION,
            HeaderValue::from_str(&format!("Bearer {}", key.trim()))
                .map_err(|_| "Chave de API inválida no servidor.".to_string())?,
        );
        Ok(headers)
    }

    fn url(&self) -> String {
        format!("{}/chat/completions", self.base_url.trim_end_matches('/'))
    }

    /// Erros que justificam tentar o próximo modelo da cadeia:
    /// modelo aposentado (404/410), limite (429) ou falha do provedor (5xx).
    fn should_fallback(status: reqwest::StatusCode) -> bool {
        status.as_u16() == 404 || status.as_u16() == 410 || status.as_u16() == 429 || status.is_server_error()
    }

    fn friendly_error(status: reqwest::StatusCode) -> String {
        match status.as_u16() {
            401 | 403 => "A chave da NVIDIA foi recusada pelo provedor. Avise o administrador.".to_string(),
            404 | 410 => "O modelo de IA foi aposentado pela NVIDIA e o reserva também não respondeu.".to_string(),
            429 => "Limite gratuito da NVIDIA atingido neste minuto. Tente de novo em instantes.".to_string(),
            _ => format!("A NVIDIA retornou um erro ({}). Tente novamente.", status.as_u16()),
        }
    }

    pub async fn chat_sync(
        &self,
        models: &[String],
        messages: Vec<ChatMessage>,
        temperature: f32,
    ) -> Result<String, String> {
        let mut last_err = "Nenhum modelo disponível.".to_string();
        for (idx, model) in models.iter().enumerate() {
            let body = ChatCompletionRequest {
                model: model.clone(),
                messages: messages.clone(),
                stream: false,
                max_tokens: 3000,
                temperature,
            };
            let res = self
                .client
                .post(self.url())
                .headers(self.headers()?)
                .timeout(Duration::from_secs(120))
                .json(&body)
                .send()
                .await;
            let res = match res {
                Ok(r) => r,
                Err(e) => {
                    last_err = format!("Falha de conexão com a NVIDIA: {}", e);
                    continue;
                }
            };
            if !res.status().is_success() {
                let status = res.status();
                let detail = res.text().await.unwrap_or_default();
                tracing::warn!("NVIDIA sync {} modelo {}: {}", status, model, detail.chars().take(300).collect::<String>());
                last_err = Self::friendly_error(status);
                if Self::should_fallback(status) && idx + 1 < models.len() {
                    continue;
                }
                return Err(last_err);
            }
            let resp: NonStreamResponse = res
                .json()
                .await
                .map_err(|_| "Resposta inválida do provedor de IA.".to_string())?;
            if let Some(choice) = resp.choices.first() {
                if !choice.message.content.trim().is_empty() {
                    return Ok(choice.message.content.clone());
                }
            }
            last_err = "O modelo não retornou texto.".to_string();
        }
        Err(last_err)
    }

    /// Streaming com fallback: se um modelo falha antes de qualquer token,
    /// tenta o próximo da cadeia. Depois que tokens fluem, erro é reportado.
    pub async fn chat_stream(
        &self,
        models: Vec<String>,
        messages: Vec<ChatMessage>,
        temperature: f32,
        sender: mpsc::Sender<Result<String, String>>,
    ) {
        let mut last_err = "Nenhum modelo disponível.".to_string();
        for (idx, model) in models.iter().enumerate() {
            match self.stream_one(model, &messages, temperature, &sender).await {
                Ok(true) => return, // entregou conteúdo
                Ok(false) => {
                    last_err = "O modelo encerrou sem retornar texto.".to_string();
                }
                Err((err, delivered)) => {
                    if delivered {
                        let _ = sender.send(Err(err)).await;
                        return;
                    }
                    last_err = err;
                }
            }
            if idx + 1 < models.len() {
                tracing::warn!("Modelo {} falhou sem entregar texto; tentando reserva.", model);
            }
        }
        let _ = sender.send(Err(last_err)).await;
    }

    async fn stream_one(
        &self,
        model: &str,
        messages: &[ChatMessage],
        temperature: f32,
        sender: &mpsc::Sender<Result<String, String>>,
    ) -> Result<bool, (String, bool)> {
        let body = ChatCompletionRequest {
            model: model.to_string(),
            messages: messages.to_vec(),
            stream: true,
            max_tokens: 3000,
            temperature,
        };
        let headers = self.headers().map_err(|e| (e, false))?;
        // Prazo até o primeiro token: modelo travado não segura a pessoa;
        // sem token em 25s, a cadeia cai para o modelo reserva.
        let first_token_deadline =
            tokio::time::Instant::now() + Duration::from_secs(25);
        let send_fut = self
            .client
            .post(self.url())
            .headers(headers)
            .json(&body)
            .send();
        let res = tokio::time::timeout_at(first_token_deadline, send_fut)
            .await
            .map_err(|_| {
                (
                    "A IA demorou demais para começar a responder.".to_string(),
                    false,
                )
            })?
            .map_err(|e| (format!("Falha ao conectar com a NVIDIA: {}", e), false))?;

        if !res.status().is_success() {
            let status = res.status();
            let detail = res.text().await.unwrap_or_default();
            tracing::warn!("NVIDIA stream {} modelo {}: {}", status, model, detail.chars().take(300).collect::<String>());
            return Err((Self::friendly_error(status), false));
        }

        let mut stream = res.bytes_stream();
        let mut buffer = String::new();
        let mut received = false;

        loop {
            // Antes do primeiro token, respeita o prazo; depois que o texto
            // começa a fluir, não corta a resposta no meio.
            let next_chunk = if received {
                stream.next().await
            } else {
                match tokio::time::timeout_at(first_token_deadline, stream.next()).await {
                    Ok(chunk) => chunk,
                    Err(_) => {
                        return Err((
                            "A IA demorou demais para começar a responder.".to_string(),
                            false,
                        ));
                    }
                }
            };
            let Some(chunk_res) = next_chunk else { break };
            let bytes = chunk_res.map_err(|e| {
                (format!("A conexão com a IA caiu durante a resposta: {}", e), received)
            })?;
            buffer.push_str(&String::from_utf8_lossy(&bytes));
            while let Some(pos) = buffer.find('\n') {
                let line = buffer[..pos].trim().to_string();
                buffer = buffer[pos + 1..].to_string();
                if let Some(token) = parse_sse_token(&line) {
                    received = true;
                    if sender.send(Ok(token)).await.is_err() {
                        return Ok(received); // cliente desconectou
                    }
                }
            }
        }
        if let Some(token) = parse_sse_token(buffer.trim()) {
            received = true;
            let _ = sender.send(Ok(token)).await;
        }
        Ok(received)
    }

    /// Voz real via NVIDIA Magpie (NVCF). Retorna WAV.
    pub async fn synthesize_speech(&self, text: &str, voice: &str) -> Result<Vec<u8>, String> {
        let key = std::env::var("NVIDIA_TTS_API_KEY")
            .ok()
            .filter(|k| !k.trim().is_empty())
            .or_else(|| self.api_key.clone())
            .ok_or_else(|| "A voz ainda não foi configurada no servidor.".to_string())?;
        let url = std::env::var("NVIDIA_TTS_URL").unwrap_or_else(|_| {
            "https://877104f7-e885-42b9-8de8-f6e4c6303969.invocation.api.nvcf.nvidia.com/v1/audio/synthesize".to_string()
        });
        let form = reqwest::multipart::Form::new()
            .text("text", text.to_string())
            .text("language", "pt-BR")
            .text("voice", format!("Magpie-Multilingual.PT-BR.{}", voice))
            .text("encoding", "LINEAR_PCM")
            .text("sample_rate_hz", "22050");
        let res = self
            .client
            .post(url)
            .header(AUTHORIZATION, format!("Bearer {}", key.trim()))
            .timeout(Duration::from_secs(60))
            .multipart(form)
            .send()
            .await
            .map_err(|e| format!("Falha ao conectar com o serviço de voz: {}", e))?;
        if !res.status().is_success() {
            let status = res.status();
            let detail = res.text().await.unwrap_or_default();
            tracing::warn!("NVIDIA TTS {}: {}", status, detail.chars().take(300).collect::<String>());
            return Err("A voz da Ella está indisponível agora.".to_string());
        }
        res.bytes()
            .await
            .map(|b| b.to_vec())
            .map_err(|_| "Falha ao receber o áudio gerado.".to_string())
    }
}

fn parse_sse_token(line: &str) -> Option<String> {
    let data = line.strip_prefix("data:")?.trim();
    if data.is_empty() || data == "[DONE]" {
        return None;
    }
    let chunk: StreamChunk = serde_json::from_str(data).ok()?;
    let token = chunk.choices.first()?.delta.content.clone()?;
    if token.is_empty() {
        None
    } else {
        Some(token)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_sse_token() {
        assert_eq!(
            parse_sse_token(r#"data: {"choices":[{"delta":{"content":"Olá"}}]}"#),
            Some("Olá".to_string())
        );
        assert_eq!(parse_sse_token("data: [DONE]"), None);
        assert_eq!(parse_sse_token(": ping"), None);
        assert_eq!(parse_sse_token(r#"data: {"choices":[{"delta":{}}]}"#), None);
    }

    #[test]
    fn fallback_only_for_retired_limit_or_server_errors() {
        assert!(NvidiaNimProvider::should_fallback(reqwest::StatusCode::GONE));
        assert!(NvidiaNimProvider::should_fallback(reqwest::StatusCode::NOT_FOUND));
        assert!(NvidiaNimProvider::should_fallback(reqwest::StatusCode::TOO_MANY_REQUESTS));
        assert!(!NvidiaNimProvider::should_fallback(reqwest::StatusCode::UNAUTHORIZED));
        assert!(!NvidiaNimProvider::should_fallback(reqwest::StatusCode::BAD_REQUEST));
    }
}
