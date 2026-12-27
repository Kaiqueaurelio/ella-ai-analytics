# Project rules
- Ella Ribeiro é produto real: nada simulado. Recurso sem backend funcionando sai da UI ou mostra erro honesto — nunca resposta pronta, sucesso fabricado ou integração decorativa.
- IA somente NVIDIA, com chave própria deste app, só no servidor. Modelos vigentes com fallback (primário/reserva) e IDs trocáveis por env.
- Identidade vem do id_token Google validado no backend; papel admin só pela lista ADMIN_EMAILS. Dados sempre isolados por usuário.
- Rota gratuita de verdade: Vercel (frontend) + Render free (backend) + Neon free (Postgres). Nada de trial que vira cobrança.
- Configurações só com controles que o app realmente aplica.
