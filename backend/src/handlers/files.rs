use crate::models::AttachmentInfo;
use axum::{
    extract::Multipart,
    http::StatusCode,
    Json,
};

pub async fn upload_file(
    mut multipart: Multipart,
) -> Result<Json<Vec<AttachmentInfo>>, (StatusCode, String)> {
    let mut attachments = Vec::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro no upload: {}", e)))?
    {
        let file_name = field
            .file_name()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "documento.txt".to_string());

        let content_type = field
            .content_type()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "text/plain".to_string());

        let bytes = field
            .bytes()
            .await
            .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro ao ler bytes: {}", e)))?;

        let size_bytes = bytes.len();

        // Tenta decodificar o conteúdo como texto (UTF-8)
        let extracted_text = match String::from_utf8(bytes.to_vec()) {
            Ok(text) => Some(text),
            Err(_) => {
                // Tenta perda de caracteres caso tenha pequenos bytes inválidos
                let lossy = String::from_utf8_lossy(&bytes).to_string();
                if lossy.chars().filter(|c| !c.is_control() || *c == '\n' || *c == '\t').count() > (bytes.len() / 2) {
                    Some(lossy)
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
