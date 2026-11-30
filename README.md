# ELLA RIBEIRO AI 💙

[![CI - AI Engine & Backend](https://github.com/Kaiqueaurelio/ella-ai-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/Kaiqueaurelio/ella-ai-analytics/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-Backend-black?style=flat-square&logo=rust&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Framework-009688?style=flat-square&logo=fastapi&logoColor=white)
![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-blue?style=flat-square)

> **"Assistente de Inteligência Artificial para dialogar, ensinar, programar, analisar documentos e desenvolver soluções analíticas de alta performance."**

---

## 🏛️ Visão Geral & Arquitetura

O projeto **Ella Ribeiro** foi arquitetado para unir o poder do ecossistema de **Machine Learning em Python** com a performance e concorrência nativa do **Backend em Rust**, entregando uma interface web reativa e elegante.

```
┌────────────────────────────────────────────────────────┐
│                   Frontend Web (React)                 │
│         Interface conversacional, streaming e áudio    │
└───────────────────────────▲────────────────────────────┘
                            │ HTTP / WebSocket
┌───────────────────────────┴────────────────────────────┐
│               Backend Principal (Rust - Axum)          │
│       Autenticação, sessões, orquestração e SQLite/PG  │
└───────────────────────────▲────────────────────────────┘
                            │ gRPC / REST Interno
┌───────────────────────────┴────────────────────────────┐
│            AI Engine (Python - FastAPI / PyTorch)      │
│     Processamento de Linguagem Natural, Visão & RAG    │
└────────────────────────────────────────────────────────┘
```

---

## 📂 Estrutura do Repositório

```text
ella-ai-analytics/
├── ai-engine/             # 🧠 Motor de IA em Python (NLP, Visão e RAG)
│   ├── ella_engine/       # Módulos principais de orquestração e schemas
│   ├── tests/             # Testes unitários automatizados da IA
│   ├── pyproject.toml     # Configuração de build e dependências
│   └── requirements.txt   # Dependências do motor Python
├── backend/               # 🦀 Backend de alta performance em Rust (Axum/Tokio)
│   ├── src/               # Handlers, rotas, banco de dados e provedores
│   └── Cargo.toml         # Manifesto de dependências do Rust
├── src/                   # 🎨 Frontend Web React (TypeScript / Vite / Tailwind)
├── supabase/              # 🗄️ Migrações e esquemas de dados em PostgreSQL
└── .github/workflows/     # 🤖 Pipelines de CI/CD para automação de testes
```

---

## 🚀 Como Executar Localmente

### 1. Motor de IA (Python)
```bash
cd ai-engine
python3 -m unittest discover tests
# Para rodar a API de inferência:
# uvicorn ella_engine.api:app --reload --port 8000
```

### 2. Backend (Rust)
```bash
cd backend
cargo check
cargo run
```

### 3. Frontend (Web)
```bash
npm install
npm run dev
```

---

## 👥 Autoria & Créditos

- **Criador & Desenvolvedor Principal:** [Kaique Aurélio](https://github.com/Kaiqueaurelio)
- **Organização:** Decode Analytics
- **Divulgação Científica:** [Podka Podcast](https://open.spotify.com/episode/1S56H1wm7c2llmQ6TTkaoS?si=wjv7sOqlSQW0Ah3maByLBg)
