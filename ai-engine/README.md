# Ella AI Engine (Python)

Serviço demonstrativo em Python 3.10+ com API FastAPI. O código separa os schemas, a API HTTP e o processador para facilitar a integração futura com um provedor de modelos.

## Estado funcional

- GET /health retorna o estado do serviço.
- POST /v1/chat/completions retorna uma mensagem que identifica o modo demonstrativo.
- POST /v1/vision/analyze informa que a análise visual ainda não está conectada.
- Nenhuma rota chama um LLM, faz RAG, OCR ou processamento de imagem real.
- O campo stream faz parte do contrato atual, mas streaming não está implementado.

## Instalação e execução

```bash
cd ai-engine
python -m pip install -e ".[dev]"
ruff check ella_engine tests
python -m unittest discover -s tests
uvicorn ella_engine.api:app --reload --host 127.0.0.1 --port 8000
```

A API interativa fica em http://127.0.0.1:8000/docs. Use ELLA_ALLOWED_ORIGINS para configurar origens CORS separadas por vírgula. Sem configuração, apenas os endereços locais padrão do Vite são permitidos.

## Organização do pacote

- ella_engine/api.py: aplicação FastAPI e rotas HTTP.
- ella_engine/processor.py: respostas demonstrativas e ponto de extensão para provedores.
- ella_engine/schemas.py: modelos de entrada e saída.
- tests/: testes unitários executados no CI.

As integrações com modelos devem ser adicionadas atrás de interfaces explícitas, com limites de entrada, timeouts e tratamento de falhas. Nunca grave chaves de provedores neste repositório.
