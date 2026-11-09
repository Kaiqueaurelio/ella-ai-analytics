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

## 🛠️ Stack Tecnológico

### Backend (Rust)
- **Rust & Axum 0.7**: Servidor HTTP assíncrono e concorrente de altíssima velocidade.
- **Tokio**: Runtime assíncrono multi-thread.
- **SQLx & SQLite**: Persistência relacional nativa e segura para histórico, mensagens, memórias e projetos.
- **Reqwest & SSE**: Streaming em tempo real (Server-Sent Events) compatível com a API da NVIDIA NIM e padrão OpenAI.
- **Tracing**: Observabilidade e logs estruturados.

### Frontend
- **React 19 & TypeScript**: Interface tipada e reativa.
- **Vite**: Ferramenta de build ultrarrápida.
- **Tailwind CSS**: Design system customizado, elegante, moderno e escuro.
- **Lucide Icons**: Iconografia limpa.
- **React Markdown & Remark GFM**: Renderização de Markdown avançado, tabelas e blocos de código.

### Inteligência Artificial
- **NVIDIA NIM (`https://integrate.api.nvidia.com/v1`)**
- Chave estritamente segura mantida apenas no backend (`.env`).
- Modelos suportados:
  - `meta/llama-3.1-70b-instruct` (Ella Pro - Padrão)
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

## 📂 Estrutura do Repositório
```text
ella-ribeiro/
├── backend/
│   ├── .env                      # Chave da API NVIDIA NIM e configurações de porta
│   ├── Cargo.toml                # Dependências Rust (Axum, SQLx, Tokio, Reqwest...)
│   └── src/
│       ├── main.rs               # Ponto de entrada, rotas e CORS
│       ├── identity.rs           # Prompt de sistema oficial de Ella Ribeiro
│       ├── models.rs             # Modelos de dados e structs
│       ├── db.rs                 # Conexão e queries SQLite
│       ├── ai/
│       │   ├── provider.rs       # Cliente de streaming NVIDIA NIM
│       │   └── orchestrator.rs   # Orquestrador de memórias, histórico e contexto
│       └── handlers/
│           ├── chat.rs           # Endpoints de streaming (/api/chat) e sync
│           ├── conversations.rs  # Gerenciamento de histórico de conversas
│           ├── memories.rs       # Gestão de memórias e projetos
│           ├── files.rs          # Upload e extração de texto de documentos
│           └── settings.rs       # Configurações de preferências e modelos
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── public/
│   │   └── logo.svg              # Identidade visual exclusiva da Ella Ribeiro
│   └── src/
│       ├── components/
│       │   ├── Sidebar.tsx       # Menu lateral, histórico, busca e navegação
│       │   ├── ChatArea.tsx      # Área de mensagens, boas-vindas e Markdown
│       │   ├── ChatInput.tsx     # Campo de texto, envio, anexos e atalhos
│       │   ├── ModelSelector.tsx # Seletor de modelos de IA
│       │   ├── ProjectsModal.tsx # Gerenciamento de projetos (ex: Pineapple Note)
│       │   ├── MemoryModal.tsx   # Gerenciamento de memórias personalizadas
│       │   └── SettingsModal.tsx # Ajustes de estilo, temperatura e perfil
│       ├── services/
│       │   └── api.ts            # Cliente HTTP e consumo de SSE Stream
│       └── App.tsx               # Orquestrador central da UI
│
├── start.sh                      # Script de inicialização unificada
└── README.md
```

---

## 🔒 Segurança e Privacidade
- A chave de API **nunca** é exposta ao frontend ou gravada em repositórios públicos (`.env` listado no `.gitignore`).
- As memórias persistentes são estritamente controladas e visualizáveis pelo usuário.
- O histórico de conversas é armazenado localmente em banco de dados isolado.
