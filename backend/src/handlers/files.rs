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
const MAX_PDF_PAGES: usize = 50;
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

fn is_pdf(file_name: &str, content_type: &str, bytes: &[u8]) -> bool {
    content_type == "application/pdf"
        || file_name.to_lowercase().ends_with(".pdf")
        || bytes.starts_with(b"%PDF-")
}

/// Extrai texto de PDF de verdade (lopdf). Retorna (texto, aviso): PDF
/// escaneado/imagem sem camada de texto volta sem texto e com aviso honesto.
fn extract_pdf_text(bytes: &[u8]) -> (Option<String>, Option<String>) {
    let doc = match lopdf::Document::load_mem(bytes) {
        Ok(doc) => doc,
        Err(_) => {
            return (
                None,
                Some("Não consegui abrir este PDF (arquivo inválido ou protegido).".to_string()),
            )
        }
    };
    let page_numbers: Vec<u32> = doc.get_pages().keys().cloned().collect();
    if page_numbers.is_empty() {
        return (None, Some("Este PDF não tem páginas legíveis.".to_string()));
    }
    let total_pages = page_numbers.len();
    let pages: Vec<u32> = page_numbers.into_iter().take(MAX_PDF_PAGES).collect();
    let raw = match doc.extract_text(&pages) {
        Ok(text) => text,
        Err(_) => {
            return (
                None,
                Some("Não consegui extrair o texto deste PDF.".to_string()),
            )
        }
    };
    let cleaned: String = raw
        .lines()
        .map(|l| l.trim_end())
        .collect::<Vec<_>>()
        .join("\n")
        .trim()
        .chars()
        .take(MAX_EXTRACTED_TEXT_CHARS)
        .collect();
    if cleaned.trim().chars().count() < 20 {
        return (
            None,
            Some(
                "Este PDF parece escaneado (imagem) e não tem texto para ler. Envie um PDF com texto selecionável ou cole o conteúdo na mensagem."
                    .to_string(),
            ),
        );
    }
    let note = if total_pages > MAX_PDF_PAGES {
        Some(format!(
            "PDF com {} páginas: li as primeiras {}.",
            total_pages, MAX_PDF_PAGES
        ))
    } else {
        None
    };
    (Some(cleaned), note)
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

        // Texto de verdade: arquivo de texto e PDF com camada de texto.
        // Imagem e outros binários vão sem conteúdo inventado, com aviso.
        let (extracted_text, read_note) = if is_pdf(&file_name, &content_type, &bytes) {
            let owned = bytes.to_vec();
            tokio::task::spawn_blocking(move || extract_pdf_text(&owned))
                .await
                .unwrap_or_else(|_| {
                    (None, Some("Não consegui processar este PDF.".to_string()))
                })
        } else if is_text_like(&file_name, &content_type) {
            match String::from_utf8(bytes.to_vec()) {
                Ok(text) => (Some(text.chars().take(MAX_EXTRACTED_TEXT_CHARS).collect()), None),
                Err(_) => (
                    None,
                    Some("Não consegui ler este arquivo como texto.".to_string()),
                ),
            }
        } else if content_type.starts_with("image/") {
            (
                None,
                Some(
                    "Ainda não leio imagens anexadas. Descreva a imagem na mensagem que eu ajudo a partir da descrição."
                        .to_string(),
                ),
            )
        } else {
            (
                None,
                Some("Este tipo de arquivo eu ainda não leio.".to_string()),
            )
        };

        attachments.push(AttachmentInfo {
            filename: file_name,
            file_type: content_type,
            size_bytes: bytes.len(),
            extracted_text,
            read_note,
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
    fn pdf_without_text_layer_is_honest() {
        // Bytes que não são PDF válido: sem texto inventado, com aviso.
        let (text, note) = extract_pdf_text(b"isto nao e um pdf");
        assert!(text.is_none());
        assert!(note.is_some());
        assert!(is_pdf("doc.pdf", "application/octet-stream", b""));
        assert!(is_pdf("doc", "application/pdf", b""));
        assert!(!is_pdf("foto.png", "image/png", b"\\x89PNG"));
    }

    #[test]
    fn pdf_with_text_layer_is_read() {
        let bytes = include_bytes!("../../tests/fixtures/sample.pdf");
        let (text, _note) = extract_pdf_text(bytes);
        let text = text.expect("PDF com texto deve ser lido");
        assert!(text.contains("Ella le PDF de verdade"), "texto: {text}");
    }

    #[test]
    fn text_detection() {
        assert!(is_text_like("notas.md", "application/octet-stream"));
        assert!(is_text_like("dados", "text/csv"));
        assert!(!is_text_like("foto.png", "image/png"));
        assert!(!is_text_like("doc.pdf", "application/pdf"));
    }
}
