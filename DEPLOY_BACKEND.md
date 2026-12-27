# Publicação da Ella Ribeiro (100% gratuita)

Três peças, nenhuma com cartão ou trial que vira cobrança:

1. **Banco** — Neon Postgres (free): 1 GB, acorda sozinho na consulta.
2. **Backend** — Render (free): serviço Docker a partir deste repositório.
   Hiberna após ~15 min sem uso; a primeira chamada depois disso leva ~1 min.
3. **Frontend** — Vercel (Hobby): build do Vite a partir da `main`.

## 1. Banco no Neon

1. Crie um projeto em neon.tech (região mais perto do Brasil, ex.: AWS sa-east-1 se disponível).
2. Copie a connection string do host **pooled** (contém `-pooler`), com `sslmode=require`.
3. Guarde: ela é a `DATABASE_URL` do backend. O schema é criado sozinho na primeira subida.

## 2. Chave NVIDIA própria do app

1. Em build.nvidia.com, gere uma chave nova para este app (ex.: "Ella Ribeiro - Chat").
2. Se a conta atingir o limite de chaves, **pare** e decida qual chave antiga revogar —
   nunca revogue chave de outro app sem decisão do dono.
3. A chave vai só para o Render (`NVIDIA_API_KEY`). Nunca para o frontend ou o Git.

## 3. Login Google

1. Google Cloud Console → APIs e serviços → Credenciais → Criar credenciais →
   ID do cliente OAuth → Aplicativo da Web.
2. Origens JavaScript autorizadas: a URL da Vercel e `http://localhost:5173`.
3. Configure a tela de consentimento e publique o app (senão só usuários de teste logam).
4. O client ID vai para a Vercel (`VITE_GOOGLE_CLIENT_ID`) e para o Render
   (`GOOGLE_CLIENT_ID`). Não há client secret neste fluxo.

## 4. Backend no Render

1. Render → New → Blueprint → conecte este repositório (branch `main`).
   O `render.yaml` cria o serviço `ella-ribeiro-api` no plano free.
2. Preencha as variáveis marcadas como secretas: `DATABASE_URL`, `NVIDIA_API_KEY`,
   `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS` (e-mails admin separados por vírgula) e
   `CORS_ORIGINS` (URL da Vercel + `http://localhost:5173`).
3. Aguarde o deploy e confira `https://ella-ribeiro-api.onrender.com/api/health`:
   deve responder `status: online`, `database: ok`, `ai_configured: true`,
   `google_login_configured: true`.

## 5. Frontend na Vercel

1. Importe este repositório como projeto Vite (build `npm run build`, saída `dist`).
2. Variáveis de ambiente de produção:
   - `VITE_API_BASE_URL` = `https://ella-ribeiro-api.onrender.com`
   - `VITE_GOOGLE_CLIENT_ID` = o client ID do passo 3
3. Publique. Se a URL final for diferente da prevista, volte ao Google Cloud
   (origens autorizadas) e ao Render (`CORS_ORIGINS`) e ajuste.

## 6. Prova final (logado)

- [ ] Abrir o site, entrar com Google e ver o próprio nome na saudação.
- [ ] Enviar uma mensagem e receber resposta real em streaming.
- [ ] Recarregar a página: a conversa continua no histórico.
- [ ] Trocar para "Ella Rápida" e conversar de novo.
- [ ] Ouvir uma resposta em voz alta e testar o modo de voz.
- [ ] No iPhone: instalar como app (Adicionar à Tela de Início) e repetir o login.

Se algo falhar, o app mostra o erro real. Logs: Render → serviço → Logs.
