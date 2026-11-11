# Publicação do backend da Ella Ribeiro

O frontend é publicado separadamente do servidor Rust. O erro HTTP 500 ao enviar mensagens pode ocorrer quando o ambiente publicado não está ligado a uma instância funcional da API.

## 1. Criar o serviço de backend

1. No Render, escolha **New + → Blueprint**.
2. Conecte este repositório e selecione a branch `main`.
3. O Render encontrará o arquivo `render.yaml` e criará o serviço `ella-ribeiro-api`.
4. Quando solicitado, informe a variável secreta `NVIDIA_API_KEY` com uma chave válida da NVIDIA NIM. Não coloque essa chave no frontend, no GitHub ou em mensagens públicas.
5. Aguarde o deploy e teste `https://SUA-API.onrender.com/api/health`. A resposta deve indicar `"status":"online"`.

O blueprint mantém o SQLite em disco persistente. Sem a variável NVIDIA_API_KEY, o backend não inicia.

## 2. Ligar o frontend à API

No painel do projeto Lovable, configure a variável de ambiente de build:

- Nome: `VITE_API_BASE_URL`
- Valor: a URL HTTPS pública do serviço Render, sem barra no final. Exemplo: `https://ella-ribeiro-api.onrender.com`

Depois, publique/reconstrua o frontend para incorporar a variável.

## 3. Verificação

- Abra a URL `/api/health` da API e confirme status online.
- Confirme que o frontend foi reconstruído com `VITE_API_BASE_URL`.
- Envie uma mensagem curta no chat e confira a resposta.
- Se houver erro, consulte os logs do serviço `ella-ribeiro-api` no Render.

## Segurança

A chave NVIDIA é configurada somente no ambiente do backend. Nunca use prefixo `VITE_` para segredos: variáveis com esse prefixo são incorporadas ao bundle do navegador.
