# ELLA RIBEIRO
**Assistente de Inteligência Artificial da Decode Analytics**

> "Uma inteligência artificial pessoal para conversar, criar, programar, analisar documentos e desenvolver projetos."

Desenvolvida com arquitetura de alta performance, foco em privacidade, modularidade e experiência inspirada nos assistentes mais modernos do mundo.

---

## 🏛️ Identidade e Princípios Centrais
- **Nome Oficial**: ELLA RIBEIRO
- **Organização**: Decode Analytics
- **Responsável pela Criação e Configuração**: Kaique Aurélio
- **Propósito**: Inteligência artificial de propósito geral capaz de dialogar, ensinar, programar, analisar documentos, apoiar na continuidade de projetos e interagir de forma natural, ética e elegante.

---

## 🔐 Autenticação e Perfis (Google & Apple)
- **Login Social Oficial**: Suporte a autenticação com **Google** e **Apple** ID.
- **Sessões Seguras**: Tokens de sessão com expiração e gerenciamento no banco de dados SQLite/PostgreSQL.
- **Perfil do Usuário**: Sincronização de memórias, histórico de conversas e projetos associados ao usuário autenticado.
- **Ambiente de Demonstração**: Acesso rápido com a identidade de **Kaique Aurélio (Decode Analytics)**.

---

## 🛠️ Stack Tecnológico

### Backend (Rust)
- **Rust & Axum 0.7**: Servidor HTTP assíncrono e concorrente de altíssima velocidade.
- **Tokio**: Runtime assíncrono multi-thread.
- **SQLx & SQLite / PostgreSQL**: Persistência relacional nativa e segura para usuários, sessões, conversas, histórico de mensagens, memórias e projetos.
- **Reqwest & SSE**: Streaming em tempo real (Server-Sent Events) compatível com a API da NVIDIA NIM e padrão OpenAI.
- **Tracing**: Observabilidade e logs estruturados.

### Frontend
- **React 19 & TypeScript**: Interface tipada e reativa.
- **Vite**: Ferramenta de build ultrarrápida.
- **Tailwind CSS**: Design system customizado, elegante, moderno e escuro.
- **Lucide Icons**: Iconografia limpa.
- **React Markdown & Remark GFM**: Renderização de Markdown avançado, tabelas e blocos de código com cópia rápida.

### Inteligência Artificial
- **NVIDIA NIM (`https://integrate.api.nvidia.com/v1`)**
- Chave estritamente segura mantida apenas no backend (`.env`).
- Modelos suportados:
  - `meta/llama-3.2-90b-vision-instruct` (Ella Pro - Padrão)
  - `nvidia/llama-3.1-nemotron-70b-instruct` (Ella Ultra)
  - `meta/llama-3.1-8b-instruct` (Ella Flash)
  - `mistralai/mixtral-8x7b-instruct-v0.1` (Ella Visionary)

---

## 🚀 Como Executar

### Pré-requisitos
- **Rust & Cargo**
- **Node.js 18+ e npm**

### 1. Inicialização Rápida (Recomendado)
Na raiz do projeto:
```bash
./start.sh
```
O script iniciará automaticamente o backend na porta `8080` e o frontend na porta `5173`.

### 2. Inicialização Manual

#### Backend:
```bash
cd backend
cargo run --release
```
*(O banco de dados SQLite `ella_ribeiro.db` será inicializado automaticamente com todas as tabelas)*.

#### Frontend:
```bash
cd frontend
npm run dev
```

Abra seu navegador em: **`http://localhost:5173`**

---

## 🔗 Repositório Oficial no GitHub
- Repositório: `https://github.com/Kaiqueaurelio/ella-ai-analytics.git`

Para enviar atualizações:
```bash
git remote set-url origin https://github.com/Kaiqueaurelio/ella-ai-analytics.git
git push origin main
```
