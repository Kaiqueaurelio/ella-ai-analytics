# Ella Ribeiro

Assistente de inteligência artificial da **Decode Analytics**, criada por **Kaique Aurélio**.
Conversa em streaming, histórico salvo na conta, memórias, projetos, anexos de texto,
modo de voz e personalização — no estilo dos grandes assistentes, 100% gratuito.

## Arquitetura

```mermaid
flowchart LR
    Web[Frontend React + TypeScript<br/>Vercel] -->|HTTPS + SSE| API[Backend Rust Axum<br/>Render gratuito]
    API --> DB[(Postgres<br/>Neon gratuito)]
    API --> NV[NVIDIA NIM<br/>GLM-5.3-Flash + Nemotron Lightning]
    Web -->|login| G[Google Identity Services]
    API -->|valida id_token| G
```

- **Frontend** (`src/`): React 19 + Vite + Tailwind, PWA instalável.
- **Backend** (`backend/`): Rust/Axum, sessões próprias com token hasheado,
  dados isolados por usuário, chat em streaming (SSE) com fallback de modelo,
  voz real via NVIDIA Magpie (`/api/tts`), upload com extração de texto.
- **Banco**: Postgres (Neon gratuito). O schema é criado na inicialização.
- **IA**: somente NVIDIA, chave própria do app apenas no servidor.
  Modelos trocáveis por env (`NVIDIA_MODEL_PRIMARY` / `NVIDIA_MODEL_FAST`);
  se o primário for aposentado (404/410) ou limitar (429), o reserva assume.
- **Login**: Google Identity Services no navegador; o backend valida o
  `id_token` (audiência, emissor, expiração e e-mail verificado) e emite a sessão.

Nada simulado: se o servidor ou a IA falharem, o app mostra o erro e oferece
tentar de novo — nunca uma resposta pronta fingindo ser a Ella.

## Rodar localmente

Pré-requisitos: Node 22+, Rust estável e um Postgres acessível
(um projeto gratuito no Neon serve para desenvolvimento).

```bash
cp .env.example .env          # ajuste VITE_API_BASE_URL e VITE_GOOGLE_CLIENT_ID
# backend/.env com DATABASE_URL, NVIDIA_API_KEY, GOOGLE_CLIENT_ID, ADMIN_EMAILS
npm install
./start.sh                    # backend :8080 + frontend :5173
```

Testes:

```bash
npm test                      # frontend
cargo test --manifest-path backend/Cargo.toml
```

## Publicação (gratuita)

Veja [DEPLOY_BACKEND.md](DEPLOY_BACKEND.md): frontend na Vercel, backend no
Render (plano free, via `render.yaml` + `backend/Dockerfile`) e banco no Neon.
O plano gratuito do Render hiberna após ~15 min sem uso; a primeira abertura
depois disso pode levar até um minuto — o app avisa enquanto acorda.

## Variáveis de ambiente

| Onde | Variável | Descrição |
| --- | --- | --- |
| Vercel | `VITE_API_BASE_URL` | Origem pública do backend |
| Vercel | `VITE_GOOGLE_CLIENT_ID` | Client ID web do Google (público) |
| Render | `DATABASE_URL` | Postgres (Neon, host pooled, `sslmode=require`) |
| Render | `NVIDIA_API_KEY` | Chave NVIDIA própria deste app |
| Render | `GOOGLE_CLIENT_ID` | Mesmo client ID, para validar o login |
| Render | `ADMIN_EMAILS` | E-mails com acesso ao painel de auditoria |
| Render | `CORS_ORIGINS` | Origens do frontend separadas por vírgula |

Segredos nunca vão para o frontend nem para o repositório.

## Licença

MIT. Desenvolvido por [Kaique Aurélio](https://github.com/Kaiqueaurelio) na Decode Analytics.
