use crate::models::{AppSettings, AuditLog, Conversation, Memory, Message, Project, User};
use sqlx::{sqlite::SqlitePoolOptions, Pool, Sqlite};
use uuid::Uuid;

#[derive(Clone)]
pub struct Database {
    pool: Pool<Sqlite>,
}

impl Database {
    pub async fn new(database_url: &str) -> Result<Self, sqlx::Error> {
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect(database_url)
            .await?;

        let db = Self { pool };
        db.init_schema().await?;
        Ok(db)
    }

    async fn init_schema(&self) -> Result<(), sqlx::Error> {
        // Ativa integridade referencial com cascata no SQLite (segurança LGPD e integridade de dados)
        let _ = sqlx::query("PRAGMA foreign_keys = ON;").execute(&self.pool).await;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                avatar_url TEXT,
                provider TEXT NOT NULL,
                provider_id TEXT,
                role TEXT NOT NULL DEFAULT 'user',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                title TEXT NOT NULL,
                model TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                attachments TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                content TEXT NOT NULL,
                category TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                name TEXT NOT NULL,
                description TEXT NOT NULL,
                tech_stack TEXT NOT NULL,
                state TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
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
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_messages_conv_id ON messages(conversation_id);
            CREATE INDEX IF NOT EXISTS idx_conv_updated_at ON conversations(updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
            "#,
        )
        .execute(&self.pool)
        .await?;

        // Garante que a coluna role exista se a tabela já tiver sido criada antes
        let _ = sqlx::query("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
            .execute(&self.pool)
            .await;

        // Garante que a coluna ai_assessment exista se a tabela audit_logs já existir
        let _ = sqlx::query("ALTER TABLE audit_logs ADD COLUMN ai_assessment TEXT")
            .execute(&self.pool)
            .await;

        // Garante que o usuário Kaique Aurélio (administrador da Decode Analytics) exista como ADMIN
        let now = chrono::Utc::now().to_rfc3339();
        let _ = sqlx::query(
            r#"
            INSERT INTO users (id, email, name, avatar_url, provider, provider_id, role, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'admin', ?)
            ON CONFLICT(email) DO UPDATE SET role = 'admin', name = 'Kaique Aurélio'
            "#,
        )
        .bind("user-kaique-admin")
        .bind("kcaiqueo@gmail.com")
        .bind("Kaique Aurélio")
        .bind("https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256")
        .bind("local")
        .bind("kaique-admin-01")
        .bind(&now)
        .execute(&self.pool)
        .await;

        Ok(())
    }

    // --- Autenticação & Usuários ---
    pub async fn get_or_create_user(
        &self,
        email: &str,
        name: &str,
        avatar_url: Option<&str>,
        provider: &str,
        provider_id: Option<&str>,
    ) -> Result<User, sqlx::Error> {
        let existing = sqlx::query_as::<_, User>("SELECT * FROM users WHERE email = ?")
            .bind(email)
            .fetch_optional(&self.pool)
            .await?;

        if let Some(user) = existing {
            // Atualiza o perfil existente com os dados mais recentes recebidos no login.
            // Isso evita que um nome antigo (por exemplo, "Visitante") continue aparecendo.
            // Não substitui o nome por valores vazios ou pelo placeholder genérico.
            if !name.trim().is_empty() && !name.trim().eq_ignore_ascii_case("visitante") {
                sqlx::query(
                    "UPDATE users SET name = ?, avatar_url = COALESCE(?, avatar_url), provider = ? WHERE id = ?",
                )
                .bind(name.trim())
                .bind(avatar_url)
                .bind(provider)
                .bind(&user.id)
                .execute(&self.pool)
                .await?;
            }

            // Se o email pertencer ao Kaique Aurélio (decoanalytics@outlook.com.br, kcaiqueo@gmail.com) ou equipe Decode Analytics, garante privilégio de admin
            let is_admin_email = email.to_lowercase() == "decoanalytics@outlook.com.br"
                || email.to_lowercase() == "kcaiqueo@gmail.com"
                || email.to_lowercase().contains("kaique")
                || email.ends_with("@decodeanalytics.com");
            if is_admin_email && user.role != "admin" {
                sqlx::query("UPDATE users SET role = 'admin' WHERE id = ?")
                    .bind(&user.id)
                    .execute(&self.pool)
                    .await?;
            }

            // Busca novamente para retornar o perfil já atualizado (incluindo role e avatar).
            return sqlx::query_as::<_, User>("SELECT * FROM users WHERE id = ?")
                .bind(&user.id)
                .fetch_one(&self.pool)
                .await;
        }

        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        let is_admin = email.to_lowercase() == "decoanalytics@outlook.com.br"
            || email.to_lowercase() == "kcaiqueo@gmail.com"
            || email.to_lowercase().contains("kaique")
            || email.ends_with("@decodeanalytics.com");
        let role = if is_admin { "admin" } else { "user" };

        sqlx::query(
            "INSERT INTO users (id, email, name, avatar_url, provider, provider_id, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(&id)
        .bind(email)
        .bind(name)
        .bind(avatar_url)
        .bind(provider)
        .bind(provider_id)
        .bind(role)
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
            created_at: now,
        })
    }

    pub async fn create_session(&self, user_id: &str, token: &str) -> Result<(), sqlx::Error> {
        let now = chrono::Utc::now();
        let expires = now + chrono::Duration::days(30);

        sqlx::query(
            "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        )
        .bind(token)
        .bind(user_id)
        .bind(expires.to_rfc3339())
        .bind(now.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn get_user_by_session(&self, token: &str) -> Result<Option<User>, sqlx::Error> {
        let session = sqlx::query_as::<_, User>(
            r#"
            SELECT u.* FROM users u
            INNER JOIN sessions s ON u.id = s.user_id
            WHERE s.token = ?
            "#,
        )
        .bind(token)
        .fetch_optional(&self.pool)
        .await?;

        Ok(session)
    }

    pub async fn delete_session(&self, token: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM sessions WHERE token = ?")
            .bind(token)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    /// Exclusão definitiva de usuário e todos os dados vinculados (Art. 18, VI da LGPD)
    pub async fn delete_user(&self, user_id: &str) -> Result<(), sqlx::Error> {
        sqlx::query("PRAGMA foreign_keys = ON;").execute(&self.pool).await?;
        sqlx::query("DELETE FROM users WHERE id = ?")
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    // --- Auditoria / Moderação de Segurança (Admin) ---
    pub async fn check_and_record_moderation(
        &self,
        user_id: Option<&str>,
        user_email: Option<&str>,
        user_name: Option<&str>,
        conversation_id: Option<&str>,
        content: &str,
    ) -> Result<Option<AuditLog>, sqlx::Error> {
        let lower = content.to_lowercase();

        // Regras de detecção de violação de diretrizes
        let flag = if lower.contains("bypass") && lower.contains("jailbreak")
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
        } else if lower.contains("pornô") || lower.contains("nsfw explícito") {
            Some(("Conteúdo sexual explícito não permitido", "medium"))
        } else {
            None
        };

        if let Some((reason, severity)) = flag {
            let log_id = Uuid::new_v4().to_string();
            let now = chrono::Utc::now().to_rfc3339();

            sqlx::query(
                r#"
                INSERT INTO audit_logs (id, user_id, user_email, user_name, conversation_id, content, flag_reason, severity, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
                "#,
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
        sqlx::query_as::<_, User>("SELECT * FROM users ORDER BY created_at DESC")
            .fetch_all(&self.pool)
            .await
    }

    pub async fn update_audit_status(&self, log_id: &str, status: &str) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE audit_logs SET status = ? WHERE id = ?")
            .bind(status)
            .bind(log_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn save_audit_assessment(
        &self,
        log_id: &str,
        assessment: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE audit_logs SET ai_assessment = ? WHERE id = ?")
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
            r#"
            INSERT INTO audit_logs (id, user_id, user_email, user_name, conversation_id, content, flag_reason, severity, status, ai_assessment, created_at)
            VALUES (?, NULL, ?, ?, NULL, ?, ?, ?, ?, ?, ?)
            "#,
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

    // --- Conversations ---
    pub async fn list_conversations(&self, search: Option<&str>) -> Result<Vec<Conversation>, sqlx::Error> {
        if let Some(query) = search {
            let pattern = format!("%{}%", query);
            sqlx::query_as::<_, Conversation>(
                "SELECT * FROM conversations WHERE title LIKE ? ORDER BY updated_at DESC",
            )
            .bind(pattern)
            .fetch_all(&self.pool)
            .await
        } else {
            sqlx::query_as::<_, Conversation>(
                "SELECT * FROM conversations ORDER BY updated_at DESC",
            )
            .fetch_all(&self.pool)
            .await
        }
    }

    pub async fn get_conversation(&self, id: &str) -> Result<Option<Conversation>, sqlx::Error> {
        sqlx::query_as::<_, Conversation>("SELECT * FROM conversations WHERE id = ?")
            .bind(id)
            .fetch_optional(&self.pool)
            .await
    }

    pub async fn create_conversation(
        &self,
        id: &str,
        title: &str,
        model: &str,
    ) -> Result<Conversation, sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO conversations (id, user_id, title, model, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(id)
        .bind(Option::<String>::None)
        .bind(title)
        .bind(model)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool)
        .await?;

        Ok(Conversation {
            id: id.to_string(),
            user_id: None,
            title: title.to_string(),
            model: model.to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub async fn update_conversation_title(&self, id: &str, title: &str) -> Result<(), sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query("UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?")
            .bind(title)
            .bind(&now)
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn touch_conversation(&self, id: &str) -> Result<(), sqlx::Error> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query("UPDATE conversations SET updated_at = ? WHERE id = ?")
            .bind(&now)
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn delete_conversation(&self, id: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM messages WHERE conversation_id = ?")
            .bind(id)
            .execute(&self.pool)
            .await?;

        sqlx::query("DELETE FROM conversations WHERE id = ?")
            .bind(id)
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    // --- Messages ---
    pub async fn list_messages(&self, conversation_id: &str) -> Result<Vec<Message>, sqlx::Error> {
        sqlx::query_as::<_, Message>(
            "SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
        )
        .bind(conversation_id)
        .fetch_all(&self.pool)
        .await
    }

    pub async fn add_message(
        &self,
        conversation_id: &str,
        role: &str,
        content: &str,
        attachments: Option<&str>,
    ) -> Result<Message, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "INSERT INTO messages (id, conversation_id, role, content, attachments, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(&id)
        .bind(conversation_id)
        .bind(role)
        .bind(content)
        .bind(attachments)
        .bind(&now)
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
        })
    }

    // --- Memories ---
    pub async fn list_memories(&self) -> Result<Vec<Memory>, sqlx::Error> {
        sqlx::query_as::<_, Memory>("SELECT * FROM memories ORDER BY created_at DESC")
            .fetch_all(&self.pool)
            .await
    }

    pub async fn add_memory(&self, content: &str, category: &str) -> Result<Memory, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "INSERT INTO memories (id, user_id, content, category, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(&id)
        .bind(Option::<String>::None)
        .bind(content)
        .bind(category)
        .bind(&now)
        .execute(&self.pool)
        .await?;

        Ok(Memory {
            id,
            user_id: None,
            content: content.to_string(),
            category: category.to_string(),
            created_at: now,
        })
    }

    pub async fn delete_memory(&self, id: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM memories WHERE id = ?")
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    // --- Projects ---
    pub async fn list_projects(&self) -> Result<Vec<Project>, sqlx::Error> {
        sqlx::query_as::<_, Project>("SELECT * FROM projects ORDER BY updated_at DESC")
            .fetch_all(&self.pool)
            .await
    }

    pub async fn get_project(&self, id: &str) -> Result<Option<Project>, sqlx::Error> {
        sqlx::query_as::<_, Project>("SELECT * FROM projects WHERE id = ?")
            .bind(id)
            .fetch_optional(&self.pool)
            .await
    }

    pub async fn create_project(
        &self,
        name: &str,
        description: &str,
        tech_stack: &str,
        state: &str,
    ) -> Result<Project, sqlx::Error> {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "INSERT INTO projects (id, user_id, name, description, tech_stack, state, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(&id)
        .bind(Option::<String>::None)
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
            user_id: None,
            name: name.to_string(),
            description: description.to_string(),
            tech_stack: tech_stack.to_string(),
            state: state.to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub async fn delete_project(&self, id: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM projects WHERE id = ?")
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    // --- Settings ---
    pub async fn get_settings(&self) -> Result<AppSettings, sqlx::Error> {
        let row = sqlx::query_scalar::<_, String>("SELECT value FROM settings WHERE key = 'app_settings'")
            .fetch_optional(&self.pool)
            .await?;

        if let Some(json_str) = row {
            if let Ok(settings) = serde_json::from_str::<AppSettings>(&json_str) {
                return Ok(settings);
            }
        }

        Ok(AppSettings::default())
    }

    pub async fn save_settings(&self, settings: &AppSettings) -> Result<(), sqlx::Error> {
        let json_str = serde_json::to_string(settings).unwrap_or_default();
        sqlx::query(
            "INSERT INTO settings (key, value) VALUES ('app_settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        )
        .bind(json_str)
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}
