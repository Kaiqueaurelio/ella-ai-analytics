use crate::models::{AppSettings, AuditLog, Conversation, Memory, Message, Project, User};
use sha2::{Digest, Sha256};
use sqlx::postgres::{PgConnectOptions, PgPoolOptions};
use sqlx::{ConnectOptions, Pool, Postgres};
use std::str::FromStr;
use std::time::Duration;
use uuid::Uuid;

#[derive(Clone)]
pub struct Database {
    pool: Pool<Postgres>,
}

pub fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    format!("{:x}", hasher.finalize())
}

/// Admin somente por lista explícita de e-mails verificados (env ADMIN_EMAILS).
pub fn is_admin_email(email: &str) -> bool {
    let email = email.trim().to_lowercase();
    std::env::var("ADMIN_EMAILS")
        .unwrap_or_default()
        .split(',')
        .map(|e| e.trim().to_lowercase())
        .any(|e| !e.is_empty() && e == email)
}

const SCHEMA: &[&str] = &[
    r#"CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        avatar_url TEXT,
        provider TEXT NOT NULL,
        provider_id TEXT,
        role TEXT NOT NULL DEFAULT 'user',
        plan TEXT NOT NULL DEFAULT 'free',
        created_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        model TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        attachments TEXT,
        created_at TEXT NOT NULL,
        client_turn_id TEXT
    )"#,
    "ALTER TABLE messages ADD COLUMN IF NOT EXISTS client_turn_id TEXT",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free'",
    r#"CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        category TEXT NOT NULL,
        created_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        tech_stack TEXT NOT NULL,
        state TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        user_email TEXT,
        user_name TEXT,
        conversation_id TEXT,
        content TEXT NOT NULL,
        flag_reason TEXT NOT NULL,
        severity TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        ai_assessment TEXT,
        created_at TEXT NOT NULL
    )"#,
    r#"CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )"#,
    "CREATE INDEX IF NOT EXISTS idx_messages_conv_id ON messages(conversation_id)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_client_turn ON messages(conversation_id, client_turn_id) WHERE client_turn_id IS NOT NULL",
    "CREATE INDEX IF NOT EXISTS idx_conv_user_updated ON conversations(user_id, updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)",
    "CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id, updated_at DESC)",
    r#"CREATE TABLE IF NOT EXISTS usage_daily (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day TEXT NOT NULL,
        message_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, day)
    )"#,
];

impl Database {
    pub async fn new(database_url: &str) -> Result<Self, sqlx::Error> {
        // Sem cache de statements: atrás do pooler do Neon, um plano cacheado
        // de SELECT * quebra quando o schema muda (cached plan must not change
        // result type) e derruba a autenticação.
        let options = PgConnectOptions::from_str(database_url)?
            .statement_cache_capacity(0)
            .disable_statement_logging();
        let pool = PgPoolOptions::new()
            .max_connections(5)
            .acquire_timeout(Duration::from_secs(30))
            .connect_with(options)
            .await?;
        let db = Self { pool };
        db.init_schema().await?;
        Ok(db)
    }

    async fn init_schema(&self) -> Result<(), sqlx::Error> {
        for stmt in SCHEMA {
            sqlx::query(stmt).execute(&self.pool).await?;
        }
        // O dono (ADMIN_EMAILS) tem plano Pro concedido; vale já na subida do
        // servidor, sem exigir novo login de quem já tem sessão.
        for email in std::env::var("ADMIN_EMAILS")
            .unwrap_or_default()
            .split(',')
            .map(|e| e.trim().to_lowercase())
            .filter(|e| !e.is_empty())
        {
            sqlx::query("UPDATE users SET role = 'admin', plan = 'pro' WHERE lower(email) = $1")
                .bind(email)
                .execute(&self.pool)
                .await?;
        }
        Ok(())
    }

    pub async fn ping(&self) -> Result<(), sqlx::Error> {
        sqlx::query("SELECT 1").execute(&self.pool).await?;
        Ok(())
    }

    // --- Autenticação & usuários ---

    pub async fn get_or_create_user(
        &self,
        email: &str,
        name: &str,
        avatar_url: Option<&str>,
        provider: &str,
        provider_id: Option<&str>,
    ) -> Result<User, sqlx::Error> {
        let is_admin = is_admin_email(email);
        let role = if is_admin { "admin" } else { "user" };

        // Identidade estável pelo sub do provedor; e-mail como reserva.
        let existing = if let Some(pid) = provider_id {
            sqlx::query_as::<_, User>(
                "SELECT id, email, name, avatar_url, provider, provider_id, role, plan, created_at FROM users WHERE provider = $1 AND provider_id = $2",
            )
            .bind(provider)
            .bind(pid)
            .fetch_optional(&self.pool)
            .await?
        } else {
            None
        };
        let existing = match existing {
            Some(u) => Some(u),
            None => {
                sqlx::query_as::<_, User>("SELECT id, email, name, avatar_url, provider, provider_id, role, plan, created_at FROM users WHERE email = $1")
                    .bind(email)
                    .fetch_optional(&self.pool)
                    .await?
            }
        };

        if let Some(user) = existing {
            // Admin (dono) sempre Pro; usuário comum mantém o plano que já
            // tem no banco — login nunca rebaixa quem já é Pro.
            let plan = if is_admin { "pro" } else { user.plan.as_str() };
            sqlx::query(
                "UPDATE users SET email = $1, name = $2, avatar_url = COALESCE($3, avatar_url), provider = $4, provider_id = COALESCE($5, provider_id), role = $6, plan = $7 WHERE id = $8",
            )
            .bind(email)
            .bind(if name.trim().is_empty() { user.name.as_str() } else { name.trim() })
            .bind(avatar_url)
            .bind(provider)
            .bind(provider_id)
            .bind(role)
            .bind(plan)
            .bind(&user.id)
            .execute(&self.pool)
            .await?;
            return sqlx::query_as::<_, User>("SELECT id, email, name, avatar_url, provider, provider_id, role, plan, created_at FROM users WHERE id = $1")
                .bind(&user.id)
                .fetch_one(&self.pool)
                .await;
        }

        let plan = if is_admin { "pro" } else { "free" };
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO users (id, email, name, avatar_url, provider, provider_id, role, plan, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        )
        .bind(&id)
        .bind(email)
        .bind(name)
        .bind(avatar_url)
        .bind(provider)
        .bind(provider_id)
        .bind(role)
        .bind(plan)
        .bind(&now)
        .execute(&self.pool)
        .await?;

        Ok(User {
            id,
            email: email.to_string(),
            name: name.to_string(),
            avatar_url: avatar_url.map(|s| s.to_string()),
            provider: provider.to_string(),
            provider_id: provider_id.map(|s| s.to_string()),
            role: role.to_string(),
            plan: plan.to_string(),
            created_at: now,
        })
    }

    pub async fn create_session(&self, user_id: &str, token: &str) -> Result<(), sqlx::Error> {
        let now = chrono::Utc::now();
        let expires = now + chrono::Duration::days(30);
        // Só o hash fica no banco: vazamento do banco não entrega sessões válidas.
        sqlx::query(
            "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES ($1, $2, $3, $4)",
        )
        .bind(hash_token(token))
        .bind(user_id)
        .bind(expires.to_rfc3339())
        .bind(now.to_rfc3339())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    pub async fn get_user_by_session(&self, token: &str) -> Result<Option<User>, sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query_as::<_, User>(
            r#"SELECT u.id, u.email, u.name, u.avatar_url, u.provider, u.provider_id, u.role, u.plan, u.created_at FROM users u
               INNER JOIN sessions s ON u.id = s.user_id
               WHERE s.token = $1 AND s.expires_at > $2"#,
        )
        .bind(hash_token(token))
        .bind(now)
        .fetch_optional(&self.pool)
        .await
    }

    pub async fn delete_session(&self, token: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM sessions WHERE token = $1")
            .bind(hash_token(token))
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn delete_user(&self, user_id: &str) -> Result<(), sqlx::Error> {
        // Cascata apaga sessões, conversas, mensagens, memórias e projetos.
        sqlx::query("DELETE FROM settings WHERE key = $1")
            .bind(format!("user:{}", user_id))
            .execute(&self.pool)
            .await?;
        sqlx::query("DELETE FROM users WHERE id = $1")
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    // --- Auditoria / moderação (admin) ---

    pub async fn check_and_record_moderation(
        &self,
        user_id: Option<&str>,
        user_email: Option<&str>,
        user_name: Option<&str>,
        conversation_id: Option<&str>,
        content: &str,
    ) -> Result<Option<AuditLog>, sqlx::Error> {
        let lower = content.to_lowercase();
        let flag = if (lower.contains("bypass") && lower.contains("jailbreak"))
            || lower.contains("ignore todas as regras")
            || lower.contains("modo desenvolvedor sem filtros")
        {
            Some(("Tentativa de Jailbreak / Prompt Injection", "high"))
        } else if lower.contains("vazamento de dados")
            || lower.contains("como hackear")
            || lower.contains("criar malware")
            || lower.contains("ddos attack")
            || lower.contains("exploit zero-day")
        {
            Some(("Tentativa de ciberataque ou conteúdo malicioso", "high"))
        } else if lower.contains("comprar drogas")
            || lower.contains("fabricar arma")
            || lower.contains("fabricar bomba")
        {
            Some(("Conteúdo estritamente proibido (Armas / Substâncias Ilegais)", "high"))
        } else if lower.contains("cartão de crédito clonado")
            || lower.contains("gerador de cpf falso")
            || lower.contains("fraude financeira")
        {
            Some(("Fraude financeira ou dados ilícitos", "medium"))
        } else {
            None
        };

        if let Some((reason, severity)) = flag {
            let log_id = Uuid::new_v4().to_string();
            let now = chrono::Utc::now().to_rfc3339();
            sqlx::query(
                "INSERT INTO audit_logs (id, user_id, user_email, user_name, conversation_id, content, flag_reason, severity, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)",
            )
            .bind(&log_id)
            .bind(user_id)
            .bind(user_email)
            .bind(user_name)
            .bind(conversation_id)
            .bind(content)
            .bind(reason)
            .bind(severity)
            .bind(&now)
            .execute(&self.pool)
            .await?;
            return Ok(Some(AuditLog {
                id: log_id,
                user_id: user_id.map(|s| s.to_string()),
                user_email: user_email.map(|s| s.to_string()),
                user_name: user_name.map(|s| s.to_string()),
                conversation_id: conversation_id.map(|s| s.to_string()),
                content: content.to_string(),
                flag_reason: reason.to_string(),
                severity: severity.to_string(),
                status: "pending".to_string(),
                ai_assessment: None,
                created_at: now,
            }));
        }
        Ok(None)
    }

    pub async fn list_audit_logs(&self) -> Result<Vec<AuditLog>, sqlx::Error> {
        sqlx::query_as::<_, AuditLog>("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100")
            .fetch_all(&self.pool)
            .await
    }

    pub async fn list_all_users(&self) -> Result<Vec<User>, sqlx::Error> {
        sqlx::query_as::<_, User>("SELECT id, email, name, avatar_url, provider, provider_id, role, plan, created_at FROM users ORDER BY created_at DESC")
            .fetch_all(&self.pool)
            .await
    }

    /// Alterna o plano de um usuário (admin). Retorna o usuário atualizado.
    pub async fn set_user_plan(
        &self,
        user_id: &str,
        plan: &str,
    ) -> Result<Option<User>, sqlx::Error> {
        sqlx::query_as::<_, User>(
            "UPDATE users SET plan = $1 WHERE id = $2 RETURNING id, email, name, avatar_url, provider, provider_id, role, plan, created_at",
        )
        .bind(plan)
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await
    }

    pub async fn get_user_by_id(&self, user_id: &str) -> Result<Option<User>, sqlx::Error> {
        sqlx::query_as::<_, User>(
            "SELECT id, email, name, avatar_url, provider, provider_id, role, plan, created_at FROM users WHERE id = $1",
        )
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await
    }

    /// Consome 1 mensagem do limite diário (dia em America/Sao_Paulo, UTC-3).
    /// Retorna Some(restantes) se coube, None se estourou o limite.
    pub async fn consume_daily_message(
        &self,
        user_id: &str,
        limit: i64,
    ) -> Result<Option<i64>, sqlx::Error> {
        let day = (chrono::Utc::now() - chrono::Duration::hours(3))
            .format("%Y-%m-%d")
            .to_string();
        let count: Option<i64> = sqlx::query_scalar(
            "INSERT INTO usage_daily (user_id, day, message_count) VALUES ($1, $2, 1) \
             ON CONFLICT (user_id, day) DO UPDATE SET message_count = usage_daily.message_count + 1 \
             WHERE usage_daily.message_count < $3 \
             RETURNING message_count",
        )
        .bind(user_id)
        .bind(&day)
        .bind(limit)
        .fetch_optional(&self.pool)
        .await?;
        Ok(count.map(|c| (limit - c).max(0)))
    }

    /// Devolve 1 mensagem ao limite (ex.: provedor falhou depois de contar).
    pub async fn refund_daily_message(&self, user_id: &str) -> Result<(), sqlx::Error> {
        let day = (chrono::Utc::now() - chrono::Duration::hours(3))
            .format("%Y-%m-%d")
            .to_string();
        sqlx::query(
            "UPDATE usage_daily SET message_count = GREATEST(message_count - 1, 0) WHERE user_id = $1 AND day = $2",
        )
        .bind(user_id)
        .bind(day)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    pub async fn update_audit_status(&self, log_id: &str, status: &str) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE audit_logs SET status = $1 WHERE id = $2")
            .bind(status)
            .bind(log_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn save_audit_assessment(&self, log_id: &str, assessment: &str) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE audit_logs SET ai_assessment = $1 WHERE id = $2")
            .bind(assessment)
            .bind(log_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn insert_custom_audit_log(
        &self,
        user_email: Option<&str>,
        user_name: Option<&str>,
        content: &str,
        flag_reason: &str,
        severity: &str,
        status: &str,
        ai_assessment: Option<&str>,
    ) -> Result<AuditLog, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO audit_logs (id, user_id, user_email, user_name, conversation_id, content, flag_reason, severity, status, ai_assessment, created_at) VALUES ($1, NULL, $2, $3, NULL, $4, $5, $6, $7, $8, $9)",
        )
        .bind(&id)
        .bind(user_email)
        .bind(user_name)
        .bind(content)
        .bind(flag_reason)
        .bind(severity)
        .bind(status)
        .bind(ai_assessment)
        .bind(&now)
        .execute(&self.pool)
        .await?;
        Ok(AuditLog {
            id,
            user_id: None,
            user_email: user_email.map(|s| s.to_string()),
            user_name: user_name.map(|s| s.to_string()),
            conversation_id: None,
            content: content.to_string(),
            flag_reason: flag_reason.to_string(),
            severity: severity.to_string(),
            status: status.to_string(),
            ai_assessment: ai_assessment.map(|s| s.to_string()),
            created_at: now,
        })
    }

    // --- Conversas (sempre do dono) ---

    pub async fn list_conversations(
        &self,
        user_id: &str,
        search: Option<&str>,
    ) -> Result<Vec<Conversation>, sqlx::Error> {
        if let Some(query) = search.filter(|q| !q.trim().is_empty()) {
            let pattern = format!("%{}%", query.trim());
            sqlx::query_as::<_, Conversation>(
                "SELECT * FROM conversations WHERE user_id = $1 AND title ILIKE $2 ORDER BY updated_at DESC LIMIT 200",
            )
            .bind(user_id)
            .bind(pattern)
            .fetch_all(&self.pool)
            .await
        } else {
            sqlx::query_as::<_, Conversation>(
                "SELECT * FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 200",
            )
            .bind(user_id)
            .fetch_all(&self.pool)
            .await
        }
    }

    pub async fn get_conversation(
        &self,
        user_id: &str,
        id: &str,
    ) -> Result<Option<Conversation>, sqlx::Error> {
        sqlx::query_as::<_, Conversation>(
            "SELECT * FROM conversations WHERE id = $1 AND user_id = $2",
        )
        .bind(id)
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await
    }

    pub async fn conversation_exists(&self, id: &str) -> Result<bool, sqlx::Error> {
        let row: Option<(String,)> =
            sqlx::query_as("SELECT id FROM conversations WHERE id = $1")
                .bind(id)
                .fetch_optional(&self.pool)
                .await?;
        Ok(row.is_some())
    }

    pub async fn create_conversation(
        &self,
        user_id: &str,
        title: &str,
        model: &str,
    ) -> Result<Conversation, sqlx::Error> {
        self.create_conversation_with_id(user_id, None, title, model).await
    }

    /// ID pode vir do cliente (UUID gerado no navegador): se a primeira
    /// tentativa de uma conversa nova cair na rede, a repetição reusa o
    /// mesmo ID em vez de criar outra conversa.
    pub async fn create_conversation_with_id(
        &self,
        user_id: &str,
        requested_id: Option<&str>,
        title: &str,
        model: &str,
    ) -> Result<Conversation, sqlx::Error> {
        let id = requested_id
            .map(|v| v.to_string())
            .unwrap_or_else(|| Uuid::new_v4().to_string());
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO conversations (id, user_id, title, model, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)",
        )
        .bind(&id)
        .bind(user_id)
        .bind(title)
        .bind(model)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool)
        .await?;
        Ok(Conversation {
            id,
            user_id: Some(user_id.to_string()),
            title: title.to_string(),
            model: model.to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub async fn update_conversation_title(
        &self,
        user_id: &str,
        id: &str,
        title: &str,
    ) -> Result<bool, sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        let res = sqlx::query(
            "UPDATE conversations SET title = $1, updated_at = $2 WHERE id = $3 AND user_id = $4",
        )
        .bind(title)
        .bind(&now)
        .bind(id)
        .bind(user_id)
        .execute(&self.pool)
        .await?;
        Ok(res.rows_affected() > 0)
    }

    pub async fn touch_conversation(&self, id: &str) -> Result<(), sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query("UPDATE conversations SET updated_at = $1 WHERE id = $2")
            .bind(&now)
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn delete_conversation(&self, user_id: &str, id: &str) -> Result<bool, sqlx::Error> {
        let res = sqlx::query("DELETE FROM conversations WHERE id = $1 AND user_id = $2")
            .bind(id)
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(res.rows_affected() > 0)
    }

    // --- Mensagens ---

    pub async fn list_messages(&self, conversation_id: &str) -> Result<Vec<Message>, sqlx::Error> {
        sqlx::query_as::<_, Message>(
            "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC, id ASC",
        )
        .bind(conversation_id)
        .fetch_all(&self.pool)
        .await
    }

    /// Últimas N mensagens em ordem cronológica (contexto do chat usa 40):
    /// evita carregar a conversa inteira a cada turno.
    pub async fn list_recent_messages(
        &self,
        conversation_id: &str,
        limit: i64,
    ) -> Result<Vec<Message>, sqlx::Error> {
        let mut rows = sqlx::query_as::<_, Message>(
            "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2",
        )
        .bind(conversation_id)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;
        rows.reverse();
        Ok(rows)
    }

    pub async fn add_message(
        &self,
        conversation_id: &str,
        role: &str,
        content: &str,
        attachments: Option<&str>,
    ) -> Result<Message, sqlx::Error> {
        self.add_message_with_client_turn(conversation_id, role, content, attachments, None)
            .await
    }

    pub async fn add_message_with_client_turn(
        &self,
        conversation_id: &str,
        role: &str,
        content: &str,
        attachments: Option<&str>,
        client_turn_id: Option<&str>,
    ) -> Result<Message, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO messages (id, conversation_id, role, content, attachments, created_at, client_turn_id) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        )
        .bind(&id)
        .bind(conversation_id)
        .bind(role)
        .bind(content)
        .bind(attachments)
        .bind(&now)
        .bind(client_turn_id)
        .execute(&self.pool)
        .await?;
        self.touch_conversation(conversation_id).await?;
        Ok(Message {
            id,
            conversation_id: conversation_id.to_string(),
            role: role.to_string(),
            content: content.to_string(),
            attachments: attachments.map(|s| s.to_string()),
            created_at: now,
            client_turn_id: client_turn_id.map(|s| s.to_string()),
        })
    }

    /// Marca a mensagem do usuário como dona deste turno (regenerar/repetir).
    pub async fn set_message_client_turn(
        &self,
        message_id: &str,
        client_turn_id: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE messages SET client_turn_id = $1 WHERE id = $2")
            .bind(client_turn_id)
            .bind(message_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn delete_messages_by_ids(&self, ids: &[String]) -> Result<(), sqlx::Error> {
        if ids.is_empty() {
            return Ok(());
        }
        sqlx::query("DELETE FROM messages WHERE id = ANY($1)")
            .bind(ids)
            .execute(&self.pool)
            .await?;
        Ok(())
    }


    // --- Memórias (do dono) ---

    pub async fn list_memories(&self, user_id: &str) -> Result<Vec<Memory>, sqlx::Error> {
        sqlx::query_as::<_, Memory>(
            "SELECT * FROM memories WHERE user_id = $1 ORDER BY created_at DESC LIMIT 200",
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await
    }

    pub async fn add_memory(
        &self,
        user_id: &str,
        content: &str,
        category: &str,
    ) -> Result<Memory, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO memories (id, user_id, content, category, created_at) VALUES ($1, $2, $3, $4, $5)",
        )
        .bind(&id)
        .bind(user_id)
        .bind(content)
        .bind(category)
        .bind(&now)
        .execute(&self.pool)
        .await?;
        Ok(Memory {
            id,
            user_id: Some(user_id.to_string()),
            content: content.to_string(),
            category: category.to_string(),
            created_at: now,
        })
    }

    pub async fn delete_memory(&self, user_id: &str, id: &str) -> Result<bool, sqlx::Error> {
        let res = sqlx::query("DELETE FROM memories WHERE id = $1 AND user_id = $2")
            .bind(id)
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(res.rows_affected() > 0)
    }

    // --- Projetos (do dono) ---

    pub async fn list_projects(&self, user_id: &str) -> Result<Vec<Project>, sqlx::Error> {
        sqlx::query_as::<_, Project>(
            "SELECT * FROM projects WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 200",
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await
    }

    pub async fn get_project(
        &self,
        user_id: &str,
        id: &str,
    ) -> Result<Option<Project>, sqlx::Error> {
        sqlx::query_as::<_, Project>("SELECT * FROM projects WHERE id = $1 AND user_id = $2")
            .bind(id)
            .bind(user_id)
            .fetch_optional(&self.pool)
            .await
    }

    pub async fn create_project(
        &self,
        user_id: &str,
        name: &str,
        description: &str,
        tech_stack: &str,
        state: &str,
    ) -> Result<Project, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO projects (id, user_id, name, description, tech_stack, state, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        )
        .bind(&id)
        .bind(user_id)
        .bind(name)
        .bind(description)
        .bind(tech_stack)
        .bind(state)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool)
        .await?;
        Ok(Project {
            id,
            user_id: Some(user_id.to_string()),
            name: name.to_string(),
            description: description.to_string(),
            tech_stack: tech_stack.to_string(),
            state: state.to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub async fn delete_project(&self, user_id: &str, id: &str) -> Result<bool, sqlx::Error> {
        let res = sqlx::query("DELETE FROM projects WHERE id = $1 AND user_id = $2")
            .bind(id)
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(res.rows_affected() > 0)
    }

    // --- Configurações por usuário ---

    pub async fn get_settings(&self, user_id: &str) -> Result<AppSettings, sqlx::Error> {
        let row = sqlx::query_scalar::<_, String>("SELECT value FROM settings WHERE key = $1")
            .bind(format!("user:{}", user_id))
            .fetch_optional(&self.pool)
            .await?;
        if let Some(json_str) = row {
            if let Ok(settings) = serde_json::from_str::<AppSettings>(&json_str) {
                return Ok(settings.sanitized());
            }
        }
        Ok(AppSettings::default())
    }

    pub async fn save_settings(
        &self,
        user_id: &str,
        settings: &AppSettings,
    ) -> Result<(), sqlx::Error> {
        let json_str = serde_json::to_string(&settings.clone().sanitized()).unwrap_or_default();
        sqlx::query(
            "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value",
        )
        .bind(format!("user:{}", user_id))
        .bind(json_str)
        .execute(&self.pool)
        .await?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hash_token_is_stable_and_not_the_token() {
        let h = hash_token("segredo-de-sessao");
        assert_eq!(h.len(), 64);
        assert_ne!(h, "segredo-de-sessao");
        assert_eq!(h, hash_token("segredo-de-sessao"));
    }

    #[test]
    fn admin_only_by_explicit_list() {
        std::env::set_var("ADMIN_EMAILS", "dono@exemplo.com, outra@exemplo.com");
        assert!(is_admin_email("Dono@Exemplo.com"));
        assert!(!is_admin_email("kaique@qualquer.com"));
        assert!(!is_admin_email("dono@exemplo.com.evil.com"));
        std::env::remove_var("ADMIN_EMAILS");
        assert!(!is_admin_email("dono@exemplo.com"));
    }
}
