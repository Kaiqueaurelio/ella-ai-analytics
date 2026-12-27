//! Pesquisa web real e gratuita, sem chave: 1 busca por mensagem quando a
//! pessoa ativa o botão no composer. Fontes numeradas entram no contexto e a
//! Ella é instruída a citar. Se a busca falhar, erro honesto — nada inventado.

use std::time::Duration;

#[derive(Debug, Clone, PartialEq)]
pub struct WebSource {
    pub title: String,
    pub url: String,
    pub snippet: String,
}

const MAX_SOURCES: usize = 6;
const USER_AGENT: &str =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 EllaRibeiro/1.0";

fn url_encode(value: &str) -> String {
    let mut out = String::new();
    for byte in value.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char)
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{:02X}", byte)),
        }
    }
    out
}

fn decode_entities(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(pos) = rest.find('&') {
        out.push_str(&rest[..pos]);
        let tail = &rest[pos..];
        let Some(end) = tail.find(';').filter(|e| *e <= 12) else {
            out.push('&');
            rest = &tail[1..];
            continue;
        };
        let entity = &tail[1..end];
        let decoded = match entity {
            "amp" => Some('&'),
            "lt" => Some('<'),
            "gt" => Some('>'),
            "quot" => Some('"'),
            "apos" | "#39" => Some('\''),
            "nbsp" => Some(' '),
            _ => entity
                .strip_prefix("#x")
                .and_then(|hex| u32::from_str_radix(hex, 16).ok())
                .or_else(|| entity.strip_prefix('#').and_then(|n| n.parse::<u32>().ok()))
                .and_then(char::from_u32),
        };
        match decoded {
            Some(c) => out.push(c),
            None => out.push_str(&tail[..=end]),
        }
        rest = &tail[end + 1..];
    }
    out.push_str(rest);
    out
}

fn strip_tags(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    decode_entities(&out)
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Decodifica base64url sem padding (parâmetro `u` dos links do Bing).
fn base64url_decode(input: &str) -> Option<String> {
    fn value(c: u8) -> Option<u32> {
        match c {
            b'A'..=b'Z' => Some((c - b'A') as u32),
            b'a'..=b'z' => Some((c - b'a' + 26) as u32),
            b'0'..=b'9' => Some((c - b'0' + 52) as u32),
            b'-' => Some(62),
            b'_' => Some(63),
            _ => None,
        }
    }
    let bytes: Vec<u8> = input.bytes().filter(|b| *b != b'=').collect();
    let mut out = Vec::new();
    for chunk in bytes.chunks(4) {
        if chunk.len() < 2 {
            return None;
        }
        let mut acc: u32 = 0;
        for (i, b) in chunk.iter().enumerate() {
            acc |= value(*b)? << (18 - 6 * i);
        }
        out.push((acc >> 16) as u8);
        if chunk.len() > 2 {
            out.push((acc >> 8) as u8);
        }
        if chunk.len() > 3 {
            out.push(acc as u8);
        }
    }
    String::from_utf8(out).ok()
}

/// Link real a partir do redirecionamento do Bing (`...&u=a1<base64url>`).
fn unwrap_bing_url(href: &str) -> String {
    let href = decode_entities(href);
    if let Some(pos) = href.find("&u=a1") {
        let encoded: String = href[pos + 5..]
            .chars()
            .take_while(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
            .collect();
        if let Some(url) = base64url_decode(&encoded) {
            if url.starts_with("http://") || url.starts_with("https://") {
                return url;
            }
        }
    }
    href
}

fn attr_value(tag: &str, attr: &str) -> Option<String> {
    let needle = format!("{}=\"", attr);
    let start = tag.find(&needle)? + needle.len();
    let end = tag[start..].find('"')? + start;
    Some(tag[start..end].to_string())
}

/// Parse dos resultados orgânicos do Bing (`li.b_algo` com `h2 > a` e
/// `div.b_caption > p`). Sem resultado reconhecível, lista vazia.
pub fn parse_bing(html: &str) -> Vec<WebSource> {
    let mut sources = Vec::new();
    for block in html.split("class=\"b_algo\"").skip(1) {
        if sources.len() >= MAX_SOURCES {
            break;
        }
        let Some(h2) = block.find("<h2") else { continue };
        let rest = &block[h2..];
        let Some(a_start) = rest.find("<a ") else { continue };
        let a_tag_end = match rest[a_start..].find('>') {
            Some(e) => a_start + e,
            None => continue,
        };
        let Some(href) = attr_value(&rest[a_start..a_tag_end], "href") else {
            continue;
        };
        let title_end = match rest[a_tag_end..].find("</a>") {
            Some(e) => a_tag_end + e,
            None => continue,
        };
        let title = strip_tags(&rest[a_tag_end + 1..title_end]);
        if title.is_empty() {
            continue;
        }
        let snippet = block
            .find("class=\"b_caption\"")
            .and_then(|pos| {
                let tail = &block[pos..];
                let p_start = tail.find("<p")?;
                let content_start = tail[p_start..].find('>')? + p_start + 1;
                let content_end = tail[content_start..].find("</p>")? + content_start;
                Some(strip_tags(&tail[content_start..content_end]))
            })
            .unwrap_or_default();
        sources.push(WebSource {
            title,
            url: unwrap_bing_url(&href),
            snippet,
        });
    }
    sources
}

/// Parse do DuckDuckGo Lite (`a.result-link` + `td.result-snippet`).
pub fn parse_duckduckgo_lite(html: &str) -> Vec<WebSource> {
    let mut sources = Vec::new();
    let mut rest = html;
    while sources.len() < MAX_SOURCES {
        let Some(pos) = rest.find("result-link") else { break };
        // href pode vir antes ou depois da classe; procura no trecho da tag.
        let tag_start = rest[..pos].rfind("<a ").unwrap_or(pos);
        let tail = &rest[tag_start..];
        let Some(tag_end) = tail.find('>') else { break };
        let Some(href) = attr_value(&tail[..tag_end], "href") else {
            rest = &tail[tag_end..];
            continue;
        };
        let Some(title_end) = tail[tag_end..].find("</a>") else { break };
        let title = strip_tags(&tail[tag_end + 1..tag_end + title_end]);
        let after = &tail[tag_end + title_end..];
        let snippet = after
            .find("result-snippet")
            .and_then(|p| {
                let s = &after[p..];
                let start = s.find('>')? + 1;
                let end = s[start..].find("</td>")? + start;
                Some(strip_tags(&s[start..end]))
            })
            .unwrap_or_default();
        // DDG embrulha o destino em /l/?uddg=<url codificada>.
        let href = decode_entities(&href);
        let url = if let Some(p) = href.find("uddg=") {
            let encoded: String = href[p + 5..]
                .chars()
                .take_while(|c| *c != '&')
                .collect();
            percent_decode(&encoded)
        } else if href.starts_with("//") {
            format!("https:{}", href)
        } else {
            href
        };
        if !title.is_empty() && url.starts_with("http") {
            sources.push(WebSource { title, url, snippet });
        }
        rest = after;
    }
    sources
}

fn percent_decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(n) = u8::from_str_radix(&value[i + 1..i + 3], 16) {
                out.push(n);
                i += 3;
                continue;
            }
        }
        out.push(if bytes[i] == b'+' { b' ' } else { bytes[i] });
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

async fn fetch_html(url: &str) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(12))
        .user_agent(USER_AGENT)
        .build()
        .map_err(|e| e.to_string())?;
    let response = client
        .get(url)
        .header("Accept-Language", "pt-BR,pt;q=0.9")
        .send()
        .await
        .map_err(|_| "Não consegui acessar a busca agora.".to_string())?;
    if !response.status().is_success() {
        return Err(format!(
            "A busca respondeu com erro ({}).",
            response.status().as_u16()
        ));
    }
    response
        .text()
        .await
        .map_err(|_| "Não consegui ler o resultado da busca.".to_string())
}

/// Uma busca só: Bing primeiro, DuckDuckGo Lite como reserva.
pub async fn search(query: &str) -> Result<Vec<WebSource>, String> {
    let query: String = query.trim().chars().take(200).collect();
    if query.is_empty() {
        return Err("Escreva o que quer pesquisar.".to_string());
    }
    let encoded = url_encode(&query);
    let bing_url = format!(
        "https://www.bing.com/search?q={}&mkt=pt-BR&setlang=pt-BR&cc=BR",
        encoded
    );
    if let Ok(html) = fetch_html(&bing_url).await {
        let sources = parse_bing(&html);
        if !sources.is_empty() {
            return Ok(sources);
        }
    }
    let ddg_url = format!("https://lite.duckduckgo.com/lite/?q={}", encoded);
    let html = fetch_html(&ddg_url).await?;
    let sources = parse_duckduckgo_lite(&html);
    if sources.is_empty() {
        return Err(
            "A pesquisa não retornou resultados agora. Tente de novo em instantes ou reformule a pergunta."
                .to_string(),
        );
    }
    Ok(sources)
}

/// Bloco de fontes numeradas para o contexto, com instrução de citar.
pub fn sources_context(sources: &[WebSource]) -> String {
    let mut out = String::from(
        "\n\n--- FONTES DA PESQUISA WEB (busca feita agora) ---\n\
         Use somente estas fontes para fatos atuais e cite como [1], [2] etc. \
         ao afirmar algo vindo delas. Se as fontes não responderem, diga isso \
         em vez de inventar. Termine com a lista de fontes usadas (título e link).\n",
    );
    for (i, source) in sources.iter().enumerate() {
        out.push_str(&format!(
            "\n[{}] {}\n{}\n{}",
            i + 1,
            source.title,
            source.url,
            source.snippet
        ));
    }
    out.push_str("\n--- FIM DAS FONTES ---");
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_bing_results_and_unwraps_url() {
        // u=a1 + base64url de https://exemplo.com/pagina
        let html = r#"<li class="b_algo"><h2><a target="_blank" href="https://www.bing.com/ck/a?!&amp;&amp;u=a1aHR0cHM6Ly9leGVtcGxvLmNvbS9wYWdpbmE&amp;ntb=1">T&#237;tulo &amp; teste</a></h2><div class="b_caption"><p class="b_lineclamp2">Trecho do resultado.</p></div></li>"#;
        let sources = parse_bing(html);
        assert_eq!(sources.len(), 1);
        assert_eq!(sources[0].title, "Título & teste");
        assert_eq!(sources[0].url, "https://exemplo.com/pagina");
        assert_eq!(sources[0].snippet, "Trecho do resultado.");
    }

    #[test]
    fn parses_duckduckgo_lite() {
        let html = r#"<a rel="nofollow" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexemplo.com%2Fabc" class='result-link'>Exemplo</a></td></tr><tr><td class='result-snippet'>Resumo aqui.</td></tr>"#;
        let sources = parse_duckduckgo_lite(html);
        assert_eq!(sources.len(), 1);
        assert_eq!(sources[0].url, "https://exemplo.com/abc");
        assert_eq!(sources[0].snippet, "Resumo aqui.");
    }

    #[test]
    fn empty_html_has_no_sources() {
        assert!(parse_bing("<html></html>").is_empty());
        assert!(parse_duckduckgo_lite("<html></html>").is_empty());
    }
}
