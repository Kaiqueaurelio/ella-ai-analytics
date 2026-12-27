use crate::handlers::auth::require_user;
use crate::handlers::chat::AppState;
use crate::models::AttachmentInfo;
use axum::{
    extract::{Multipart, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use std::path::Path;

const MAX_FILE_SIZE_BYTES: usize = 15 * 1024 * 1024;
const MAX_EXTRACTED_TEXT_CHARS: usize = 100_000;
const DISALLOWED_EXTENSIONS: &[&str] = &[
    "exe", "bat", "cmd", "sh", "bash", "bin", "php", "phtml", "pyc", "pl",
    "cgi", "vbs", "vbe", "wsf", "wsh", "scr", "msi", "msp", "hta", "jar", "com", "dll",
];
const TEXT_EXTENSIONS: &[&str] = &[
    "txt", "md", "markdown", "csv", "tsv", "json", "xml", "html", "htm", "css", "js", "ts",
    "tsx", "jsx", "py", "rs", "java", "c", "cpp", "h", "cs", "go", "rb", "php", "sql", "sh",
    "yml", "yaml", "toml", "ini", "log", "srt", "vtt",
];

fn sanitize_filename(raw_name: &str) -> String {
    let base = Path::new(raw_name)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("documento.txt");
    let sanitized: String = base
        .chars()
        .filter(|c| !c.is_control() && *c != '/' && *c != '\\')
        .take(150)
        .collect();
    if sanitized.trim().is_empty() { "documento.txt".to_string() } else { sanitized }
}

fn is_text_like(file_name: &str, content_type: &str) -> bool {
    if content_type.starts_with("text/")
        || content_type == "application/json"
        || content_type == "application/xml"
    {
        return true;
    }
    Path::new(file_name)
        .extension()
        .and_then(|e| e.to_str())
        .map(|ext| TEXT_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

pub async fn upload_file(
    State(state): State<AppState>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> Result<Json<Vec<AttachmentInfo>>, (StatusCode, String)> {
    require_user(&state, &headers).await?;
    let mut attachments = Vec::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro no upload: {}", e)))?
    {
        if attachments.len() >= 10 {
            return Err((StatusCode::BAD_REQUEST, "Máximo de 10 arquivos por envio.".to_string()));
        }
        let file_name = sanitize_filename(field.file_name().unwrap_or("documento.txt"));
        if let Some(ext) = Path::new(&file_name).extension().and_then(|e| e.to_str()) {
            if DISALLOWED_EXTENSIONS.contains(&ext.to_lowercase().as_str()) {
                return Err((
                    StatusCode::BAD_REQUEST,
                    format!("Arquivos .{} não são permitidos por segurança.", ext.to_lowercase()),
                ));
            }
        }
        let content_type = field
            .content_type()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "application/octet-stream".to_string());
        let bytes = field
            .bytes()
            .await
            .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro ao ler o arquivo: {}", e)))?;
        if bytes.len() > MAX_FILE_SIZE_BYTES {
            return Err((
                StatusCode::PAYLOAD_TOO_LARGE,
                format!("'{}' excede o limite de 15 MB.", file_name),
            ));
        }

        // Só extrai texto de arquivo de texto de verdade. Binário (PDF, imagem,
        // planilha) vai sem conteúdo inventado: a Ella avisa que não leu.
        let extracted_text = if is_text_like(&file_name, &content_type) {
            match String::from_utf8(bytes.to_vec()) {
                Ok(text) => Some(text.chars().take(MAX_EXTRACTED_TEXT_CHARS).collect()),
                Err(_) => None,
            }
        } else {
            None
        };

        attachments.push(AttachmentInfo {
            filename: file_name,
            file_type: content_type,
            size_bytes: bytes.len(),
            extracted_text,
        });
    }

    if attachments.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Nenhum arquivo recebido.".to_string()));
    }
    Ok(Json(attachments))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_path_traversal() {
        assert_eq!(sanitize_filename("../../etc/passwd"), "passwd");
        assert_eq!(sanitize_filename("relatorio final.pdf"), "relatorio final.pdf");
    }

    #[test]
    fn text_detection() {
        assert!(is_text_like("notas.md", "application/octet-stream"));
        assert!(is_text_like("dados", "text/csv"));
        assert!(!is_text_like("foto.png", "image/png"));
        assert!(!is_text_like("doc.pdf", "application/pdf"));
    }
}
