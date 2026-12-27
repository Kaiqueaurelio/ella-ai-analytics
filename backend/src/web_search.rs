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


/// Parse do Brave Search (`div.result-wrapper` com `a`, título em
/// `.search-snippet-title`, URL real no `cite.snippet-url` — o href é um
/// redirecionamento opaco `/go/v1/...` — e trecho em `.generic-snippet`).
pub fn parse_brave(html: &str) -> Vec<WebSource> {
    let mut sources = Vec::new();
    for block in html.split("result-wrapper").skip(1) {
        if sources.len() >= MAX_SOURCES {
            break;
        }
        let Some(title_pos) = block.find("search-snippet-title") else { continue };
        let title_tail = &block[title_pos..];
        // title="..." no mesmo div; reserva: texto interno do div.
        let title = attr_value(&title_tail[..title_tail.find('>').unwrap_or(title_tail.len())], "title")
            .map(|v| decode_entities(&v))
            .filter(|v| !v.trim().is_empty())
            .unwrap_or_else(|| {
                let start = title_tail.find('>').map(|e| e + 1).unwrap_or(0);
                let end = title_tail[start..].find("</div>").map(|e| start + e).unwrap_or(title_tail.len());
                strip_tags(&title_tail[start..end])
            });
        if title.trim().is_empty() {
            continue;
        }
        // URL real a partir do cite: "https://dominio › caminho › pagina".
        let url = block
            .find("snippet-url")
            .and_then(|pos| {
                let tail = &block[pos..];
                let start = tail.find('>')? + 1;
                let end = tail[start..].find("</cite>")? + start;
                let raw = strip_tags(&tail[start..end]);
                let cleaned: String = raw
                    .replace('›', "/")
                    .split_whitespace()
                    .collect::<Vec<_>>()
                    .join("");
                let cleaned = cleaned.replace("//", "/").replacen("https:/", "https://", 1).replacen("http:/", "http://", 1);
                if cleaned.starts_with("http") {
                    Some(cleaned)
                } else if cleaned.contains('.') {
                    Some(format!("https://{}", cleaned))
                } else {
                    None
                }
            })
            .unwrap_or_default();
        if url.is_empty() {
            continue;
        }
        let snippet = block
            .find("generic-snippet")
            .and_then(|pos| {
                let tail = &block[pos..];
                let start = tail.find('>')? + 1;
                // trecho vai até o fechamento do bloco de conteúdo
                let end = tail[start..]
                    .find("</div>")
                    .map(|e| start + e)
                    .unwrap_or(tail.len());
                Some(strip_tags(&tail[start..end]))
            })
            .unwrap_or_default();
        sources.push(WebSource { title: title.trim().to_string(), url, snippet });
    }
    sources
}

/// Conteúdo de uma tag XML simples (`<tag>...</tag>` ou
/// `<tag attr="...">...</tag>`), desembrulhando CDATA quando presente.
fn xml_tag(block: &str, tag: &str) -> Option<String> {
    let open = format!("<{}", tag);
    let start = block.find(&open)? + open.len();
    let tail = &block[start..];
    // O próximo caractere precisa fechar o nome da tag (evita casar
    // <title> com <titleExtra>).
    if !tail.starts_with('>') && !tail.starts_with(char::is_whitespace) {
        return None;
    }
    let content_start = tail.find('>')? + 1;
    let close = format!("</{}>", tag);
    let content_end = tail[content_start..].find(&close)? + content_start;
    let raw = tail[content_start..content_end].trim();
    let raw = raw
        .strip_prefix("<![CDATA[")
        .and_then(|v| v.strip_suffix("]]>"))
        .unwrap_or(raw);
    Some(raw.trim().to_string())
}

/// Parse do RSS do Google Notícias (`item` com `title`, `link`, `pubDate`,
/// `description` em HTML escapado e `source`). O link é o redirecionamento
/// `news.google.com/rss/articles/...`, que abre a matéria; o título já traz
/// o nome da fonte. A data entra no trecho para a Ella não tratar notícia
/// antiga como de hoje.
pub fn parse_google_news_rss(xml: &str) -> Vec<WebSource> {
    let mut sources = Vec::new();
    for block in xml.split("<item").skip(1) {
        if sources.len() >= MAX_SOURCES {
            break;
        }
        // Descarta o resto da tag de abertura (<item> ou <item ...>).
        let Some(block_start) = block.find('>') else { continue };
        let block = &block[block_start + 1..];
        let Some(title) = xml_tag(block, "title").map(|v| strip_tags(&v)) else {
            continue;
        };
        let Some(url) = xml_tag(block, "link").map(|v| decode_entities(&v)) else {
            continue;
        };
        if title.is_empty() || !url.starts_with("http") {
            continue;
        }
        // A description vem com o HTML escapado (&lt;a ...&gt;): decodifica
        // primeiro, depois limpa as tags.
        let mut snippet = xml_tag(block, "description")
            .map(|v| strip_tags(&decode_entities(&v)))
            .unwrap_or_default();
        if snippet.is_empty() {
            snippet = xml_tag(block, "source")
                .map(|v| strip_tags(&v))
                .unwrap_or_default();
        }
        if let Some(pub_date) = xml_tag(block, "pubDate").filter(|v| !v.is_empty()) {
            if snippet.is_empty() {
                snippet = pub_date;
            } else {
                snippet = format!("{} ({})", snippet, pub_date);
            }
        }
        sources.push(WebSource { title, url, snippet });
    }
    sources
}

/// Normaliza para comparação: minúsculas e sem acentos.
fn normalize(text: &str) -> String {
    text.chars()
        .map(|c| {
            let lower = c.to_lowercase().next().unwrap_or(c);
            match lower {
                'á' | 'à' | 'â' | 'ã' | 'ä' => 'a',
                'é' | 'è' | 'ê' | 'ë' => 'e',
                'í' | 'ì' | 'î' | 'ï' => 'i',
                'ó' | 'ò' | 'ô' | 'õ' | 'ö' => 'o',
                'ú' | 'ù' | 'û' | 'ü' => 'u',
                'ç' => 'c',
                'ñ' => 'n',
                other => other,
            }
        })
        .collect()
}

const STOPWORDS: &[&str] = &[
    "a", "o", "e", "de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas",
    "um", "uma", "uns", "umas", "para", "por", "com", "sem", "que", "qual", "quais",
    "como", "quando", "onde", "quem", "hoje", "agora", "me", "te", "se", "ao", "aos",
    "as", "os", "é", "são", "foi", "ser", "está", "estao", "sobre", "entre", "mais",
    "muito", "já", "também", "isso", "esse", "essa", "este", "esta", "seu", "sua",
];

/// Termos significativos da consulta (sem stopwords, normalizados).
fn query_terms(query: &str) -> Vec<String> {
    let mut terms: Vec<String> = Vec::new();
    for word in normalize(query).split(|c: char| !c.is_alphanumeric()) {
        if word.len() >= 3 && !STOPWORDS.contains(&word) && !terms.iter().any(|t| t == word) {
            terms.push(word.to_string());
        }
    }
    terms
}

/// Quantos termos da consulta aparecem em título+trecho+URL da fonte.
fn relevance_score(source: &WebSource, terms: &[String]) -> usize {
    let haystack = normalize(&format!("{} {} {}", source.title, source.snippet, source.url));
    terms.iter().filter(|term| haystack.contains(term.as_str())).count()
}

/// Descarta fontes sem nenhum termo da consulta e ordena pelas mais
/// relevantes. Consulta sem termos significativos mantém tudo.
pub fn filter_relevant(sources: Vec<WebSource>, query: &str) -> Vec<WebSource> {
    let terms = query_terms(query);
    if terms.is_empty() {
        return sources;
    }
    let mut scored: Vec<(usize, WebSource)> = sources
        .into_iter()
        .map(|s| (relevance_score(&s, &terms), s))
        .filter(|(score, _)| *score > 0)
        .collect();
    scored.sort_by(|a, b| b.0.cmp(&a.0));
    scored.into_iter().map(|(_, s)| s).take(MAX_SOURCES).collect()
}

/// Um conjunto de fontes é aceitável se tiver pelo menos 2 relevantes ou
/// uma fonte forte (cobre 2+ termos, ou o único termo da consulta).
fn acceptable(sources: &[WebSource], query: &str) -> bool {
    if sources.len() >= 2 {
        return true;
    }
    let terms = query_terms(query);
    sources
        .first()
        .map(|s| relevance_score(s, &terms) >= terms.len().min(2).max(1))
        .unwrap_or(false)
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

/// Uma busca efetiva por mensagem: Brave primeiro, depois Google Notícias
/// (RSS), DuckDuckGo Lite e Bing — cada um só entra se o anterior falhar
/// ou só trouxer resultado irrelevante (motores degradam para IP de
/// datacenter; em produção o Brave/DDG/Bing já falharam juntos e o RSS de
/// notícias respondeu). Fonte sem nenhum termo da consulta nunca entra no
/// contexto.
pub async fn search(query: &str) -> Result<Vec<WebSource>, String> {
    let query: String = query.trim().chars().take(200).collect();
    if query.is_empty() {
        return Err("Escreva o que quer pesquisar.".to_string());
    }
    let encoded = url_encode(&query);
    let engines: Vec<(String, fn(&str) -> Vec<WebSource>)> = vec![
        (
            format!(
                "https://search.brave.com/search?q={}&source=web&country=BR&search_lang=pt",
                encoded
            ),
            parse_brave,
        ),
        (
            format!(
                "https://news.google.com/rss/search?q={}&hl=pt-BR&gl=BR&ceid=BR:pt-419",
                encoded
            ),
            parse_google_news_rss,
        ),
        (
            format!("https://lite.duckduckgo.com/lite/?q={}", encoded),
            parse_duckduckgo_lite,
        ),
        (
            format!(
                "https://www.bing.com/search?q={}&mkt=pt-BR&setlang=pt-BR&cc=BR",
                encoded
            ),
            parse_bing,
        ),
    ];
    let mut best: Vec<WebSource> = Vec::new();
    for (url, parser) in engines {
        if let Ok(html) = fetch_html(&url).await {
            let relevant = filter_relevant(parser(&html), &query);
            if acceptable(&relevant, &query) {
                return Ok(relevant);
            }
            if relevant.len() > best.len() {
                best = relevant;
            }
        }
    }
    if !best.is_empty() {
        return Ok(best);
    }
    Err(
        "A pesquisa não encontrou fontes relevantes para isso agora. Reformule a pergunta com outras palavras ou tente de novo em instantes."
            .to_string(),
    )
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
    fn parses_brave_results_with_real_url() {
        let html = r#"<div class="result-wrapper svelte-x"><div class="result-content"><a href="/go/v1/opaco" class="l1"><cite class="snippet-url desktop-small-regular">https://economia.uol.com.br <span>› cotacoes › cambio</span></cite><div class="title search-snippet-title line-clamp-1" title="Dólar Comercial: Cotação de Hoje - UOL Economia">Dólar Comercial: Cotação de Hoje - UOL Economia</div></a><div class="generic-snippet"><div class="content"><span><strong>Dólar Comercial</strong>: acompanhe a cotação de hoje.</span></div></div></div></div>"#;
        let sources = parse_brave(html);
        assert_eq!(sources.len(), 1);
        assert_eq!(sources[0].title, "Dólar Comercial: Cotação de Hoje - UOL Economia");
        assert_eq!(sources[0].url, "https://economia.uol.com.br/cotacoes/cambio");
        assert!(sources[0].snippet.contains("cotação de hoje"));
    }

    #[test]
    fn parses_google_news_rss() {
        // Estrutura real do feed: description com HTML escapado, source com
        // atributo url, link de redirecionamento e pubDate RFC 822.
        let xml = r##"<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>"cotação dólar comercial" - Google Notícias</title><link>https://news.google.com/search?q=x</link><item><title>Dólar Hoje: Cotação Comercial em Tempo Real - Avenue</title><link>https://news.google.com/rss/articles/CBMiExemplo?oc=5</link><guid isPermaLink="false">CBMiExemplo</guid><pubDate>Thu, 24 Dec 2026 14:08:38 GMT</pubDate><description>&lt;a href="https://news.google.com/rss/articles/CBMiExemplo?oc=5" target="_blank"&gt;Dólar Hoje: Cotação Comercial em Tempo Real&lt;/a&gt;&amp;nbsp;&amp;nbsp;&lt;font color="#6f6f6f"&gt;Avenue&lt;/font&gt;</description><source url="https://avenue.us">Avenue</source></item><item><title><![CDATA[Dólar cai a R$ 5,65 & Bolsa sobe - UOL Economia]]></title><link>https://news.google.com/rss/articles/CBMiOutro?oc=5</link><pubDate>Fri, 25 Dec 2026 21:30:00 GMT</pubDate><description><![CDATA[<a href="https://news.google.com/rss/articles/CBMiOutro?oc=5">Dólar cai a R$ 5,65 &amp; Bolsa sobe</a>&nbsp;<font color="#6f6f6f">UOL Economia</font>]]></description><source url="https://economia.uol.com.br">UOL Economia</source></item></channel></rss>"##;
        let sources = parse_google_news_rss(xml);
        assert_eq!(sources.len(), 2);
        assert_eq!(sources[0].title, "Dólar Hoje: Cotação Comercial em Tempo Real - Avenue");
        assert_eq!(sources[0].url, "https://news.google.com/rss/articles/CBMiExemplo?oc=5");
        assert_eq!(
            sources[0].snippet,
            "Dólar Hoje: Cotação Comercial em Tempo Real Avenue (Thu, 24 Dec 2026 14:08:38 GMT)"
        );
        assert_eq!(sources[1].title, "Dólar cai a R$ 5,65 & Bolsa sobe - UOL Economia");
        assert!(sources[1].snippet.contains("UOL Economia"));
        assert!(sources[1].snippet.contains("25 Dec 2026"));
        // O filtro de relevância aceita o conjunto para a consulta real.
        let kept = filter_relevant(sources, "Qual a cotação do dólar comercial hoje?");
        assert_eq!(kept.len(), 2);
    }

    #[test]
    fn relevance_drops_unrelated_sources() {
        let sources = vec![
            WebSource { title: "Bebedouros industriais".into(), url: "https://exemplo.com/bebedouro".into(), snippet: "Água gelada para empresas.".into() },
            WebSource { title: "Assinatura gov.br".into(), url: "https://gov.br/assinatura".into(), snippet: "Assine documentos digitais.".into() },
            WebSource { title: "Dólar comercial hoje".into(), url: "https://exemplo.com/dolar".into(), snippet: "Cotação do dólar comercial.".into() },
        ];
        let kept = filter_relevant(sources, "cotação do dólar comercial hoje");
        assert_eq!(kept.len(), 1);
        assert_eq!(kept[0].url, "https://exemplo.com/dolar");
    }

    #[test]
    fn relevance_ignores_accents_and_case() {
        let sources = vec![WebSource {
            title: "COTACAO DO DOLAR".into(),
            url: "https://exemplo.com".into(),
            snippet: String::new(),
        }];
        assert_eq!(filter_relevant(sources, "cotação do dólar").len(), 1);
    }

    #[test]
    fn acceptable_needs_two_or_one_strong() {
        let weak = vec![WebSource { title: "Dólar".into(), url: "https://a.com".into(), snippet: String::new() }];
        assert!(!acceptable(&weak, "cotação do dólar comercial"));
        let strong = vec![WebSource { title: "Cotação do dólar comercial".into(), url: "https://a.com".into(), snippet: String::new() }];
        assert!(acceptable(&strong, "cotação do dólar comercial"));
        assert!(!acceptable(&[], "dólar"));
    }

    #[test]
    fn empty_html_has_no_sources() {
        assert!(parse_bing("<html></html>").is_empty());
        assert!(parse_duckduckgo_lite("<html></html>").is_empty());
        assert!(parse_brave("<html></html>").is_empty());
        assert!(parse_google_news_rss("<html></html>").is_empty());
    }
}
