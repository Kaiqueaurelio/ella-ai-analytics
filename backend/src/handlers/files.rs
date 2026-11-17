use crate::models::AttachmentInfo;
use axum::{
    extract::Multipart,
    http::StatusCode,
    Json,
};
use std::path::Path;

const MAX_FILE_SIZE_BYTES: usize = 15 * 1024 * 1024; // 15 MB por arquivo
const MAX_EXTRACTED_TEXT_CHARS: usize = 100_000; // Limite de 100.000 caracteres para contexto de IA

// Extensões de arquivos potencialmente perigosas/executáveis bloqueadas por segurança
const DISALLOWED_EXTENSIONS: &[&str] = &[
    "exe", "bat", "cmd", "sh", "bash", "bin", "php", "phtml", "pyc", "pl",
    "cgi", "vbs", "vbe", "wsf", "wsh", "scr", "msi", "msp", "hta", "jar",
];

fn sanitize_filename(raw_name: &str) -> String {
    let path = Path::new(raw_name);
    let base_name = path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("documento.txt");

    // Remove caracteres de controle, barras e nulos, limitando o comprimento
    let sanitized: String = base_name
        .chars()
        .filter(|c| !c.is_control() && *c != '\0' && *c != '/' && *c != '\\')
        .take(150)
        .collect();

    if sanitized.trim().is_empty() {
        "documento.txt".to_string()
    } else {
        sanitized
    }
}

pub async fn upload_file(
    mut multipart: Multipart,
) -> Result<Json<Vec<AttachmentInfo>>, (StatusCode, String)> {
    let mut attachments = Vec::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro no upload: {}", e)))?
    {
        let raw_file_name = field
            .file_name()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "documento.txt".to_string());

        let file_name = sanitize_filename(&raw_file_name);

        // Validação de extensões proibidas contra injeção de executáveis
        if let Some(ext) = Path::new(&file_name).extension().and_then(|e| e.to_str()) {
            let lower_ext = ext.to_lowercase();
            if DISALLOWED_EXTENSIONS.contains(&lower_ext.as_str()) {
                return Err((
                    StatusCode::BAD_REQUEST,
                    format!(
                        "O envio de arquivos com a extensão '.{}' não é permitido por diretrizes de segurança.",
                        lower_ext
                    ),
                ));
            }
        }

        let content_type = field
            .content_type()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "text/plain".to_string());

        let bytes = field
            .bytes()
            .await
            .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro ao ler bytes: {}", e)))?;

        let size_bytes = bytes.len();

        if size_bytes > MAX_FILE_SIZE_BYTES {
            return Err((
                StatusCode::PAYLOAD_TOO_LARGE,
                format!(
                    "O arquivo '{}' excede o limite máximo permitido de 15 MB.",
                    file_name
                ),
            ));
        }

        // Tenta decodificar o conteúdo como texto (UTF-8) com limite seguro
        let extracted_text = match String::from_utf8(bytes.to_vec()) {
            Ok(text) => {
                let trimmed = text.chars().take(MAX_EXTRACTED_TEXT_CHARS).collect::<String>();
                Some(trimmed)
            }
            Err(_) => {
                // Tenta perda de caracteres caso tenha pequenos bytes inválidos
                let lossy = String::from_utf8_lossy(&bytes).to_string();
                if lossy.chars().filter(|c| !c.is_control() || *c == '\n' || *c == '\t').count() > (bytes.len() / 2) {
                    let trimmed = lossy.chars().take(MAX_EXTRACTED_TEXT_CHARS).collect::<String>();
                    Some(trimmed)
                } else {
                    Some(format!("[Arquivo binário '{}' carregado - tamanho {} bytes]", file_name, size_bytes))
                }
            }
        };

        attachments.push(AttachmentInfo {
            filename: file_name,
            file_type: content_type,
            size_bytes,
            extracted_text,
        });
    }

    Ok(Json(attachments))
}
