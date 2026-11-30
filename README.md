# Ella Ribeiro AI

[![CI](https://github.com/Kaiqueaurelio/ella-ai-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/Kaiqueaurelio/ella-ai-analytics/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-backend-000000?logo=rust&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-frontend-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

Projeto experimental de assistente de IA com frontend web em TypeScript, backend em Rust e um serviço Python/FastAPI. O repositório organiza essas três partes e seus fluxos de CI.

> **Estado atual:** o serviço Python ainda é uma demonstração determinística. Ele não chama um LLM, não executa RAG e não analisa imagens. As respostas da API identificam essas limitações em vez de simular resultados de um modelo.

## Arquitetura

```mermaid
flowchart LR
    Web[Frontend web<br/>TypeScript] --> Rust[Backend<br/>Rust]
    Rust -->|integração em evolução| AI[AI Engine API<br/>Python + FastAPI]
    AI --> Demo[Processador demonstrativo]
    CI[GitHub Actions] --> AI
    CI --> Rust
```

## Estrutura

```text
.
├── ai-engine/
│   ├── ella_engine/       # API, processador e schemas Python
│   ├── tests/             # Testes unitários do processador
│   ├── pyproject.toml     # Pacote e ferramentas Python
│   └── README.md          # Guia específico do motor
├── backend/               # Serviço Rust
├── src/                   # Aplicação web TypeScript
├── supabase/              # Configuração e migrações do Supabase
└── .github/workflows/     # CI Python e Rust
```

## Executar o motor Python

Requisitos: Python 3.10 ou superior.

```bash
cd ai-engine
python -m pip install -e ".[dev]"
ruff check ella_engine tests
python -m unittest discover -s tests
uvicorn ella_engine.api:app --reload --host 127.0.0.1 --port 8000
```

A documentação interativa da API fica em http://127.0.0.1:8000/docs. O endpoint GET /health verifica se o serviço iniciou.

### Rotas disponíveis

| Método | Rota | Estado |
| --- | --- | --- |
| GET | /health | Health check |
| POST | /v1/chat/completions | Retorna mensagem indicando modo demonstrativo |
| POST | /v1/vision/analyze | Indica que a integração visual ainda não foi implementada |

As respostas atuais não representam inferência real. Os campos de chat, visão e streaming são pontos de integração para trabalho futuro.

### CORS

Por padrão, a API aceita chamadas dos servidores locais Vite em localhost:5173 e 127.0.0.1:5173. Para permitir outros domínios, defina ELLA_ALLOWED_ORIGINS como uma lista separada por vírgulas. Não use curingas em produção.

## Executar o backend Rust

```bash
cd backend
cargo check
cargo run
```

## Executar o frontend

```bash
npm install
npm run dev
```

## CI

O GitHub Actions valida o processador Python com os testes unitários e Ruff, além de compilar/verificar o backend Rust. O workflow roda em pushes e pull requests para main.

## Próximas etapas

- Integrar um provedor de modelo com configuração externa e tratamento de erros.
- Implementar análise visual real ou remover a rota até existir um provedor.
- Definir contrato e autenticação entre backend Rust e serviço Python.
- Implementar limites de entrada e comportamento explícito para streaming.
- Documentar segredos e configuração de produção sem armazenar credenciais no repositório.

## Licença

Distribuído sob a licença MIT. Consulte LICENSE.

## Autoria

Desenvolvido por [Kaique Aurélio](https://github.com/Kaiqueaurelio), na [Decode Analytics](https://github.com/Kaiqueaurelio).

## Dependência de autenticação

O fluxo de autenticação do frontend importa `@lovable.dev/cloud-auth-js` e também usa Supabase. Esse pacote é uma dependência ativa; removê-lo requer substituir e validar o fluxo de login antes de alterar a configuração.
