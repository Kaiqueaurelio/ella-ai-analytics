import {
  AppSettings,
  AttachmentInfo,
  AuditLog,
  AuthResponse,
  Conversation,
  ConversationDetail,
  Memory,
  Project,
  User,
} from '../types';

// In production, point this to the separately hosted Rust API (for example, a Render URL).
// Local development keeps using Vite's /api proxy.
const configuredApiBase = (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL;
const API_BASE = configuredApiBase?.trim().replace(/\\/+$/, '') || '/api';

function getHeaders(extra: Record<string, string> = {}) {
  const token = localStorage.getItem('ella_token');
  const headers: Record<string, string> = { ...extra };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // Autenticação (Google, Apple, Local)
  async socialLogin(payload: {
    provider: string;
    id_token?: string;
  }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/auth/social`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const detail = await res.text();
      throw new Error(detail || `Falha no login (${res.status})`);
    }
    const data: AuthResponse = await res.json();
    localStorage.setItem('ella_token', data.token);
    localStorage.setItem('ella_user', JSON.stringify(data.user));
    return data;
  },

  async getCurrentUser(): Promise<User | null> {
    const token = localStorage.getItem('ella_token');
    if (!token) return null;

    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders(),
    });

    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) throw new Error(`Falha ao validar sessão (${res.status})`);

    const user: User = await res.json();
    localStorage.setItem('ella_user', JSON.stringify(user));
    return user;
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
    } finally {
      localStorage.removeItem('ella_token');
      localStorage.removeItem('ella_user');
    }
  },

  // Painel de Moderação e Auditoria (Admin Exclusivo)
  async listAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Falha ao carregar registros de auditoria');
    return res.json();
  },

  async listAllUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/admin/users`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Falha ao listar usuários');
    return res.json();
  },

  async updateAuditStatus(id: string, status: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/audit-logs/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Falha ao atualizar status de auditoria');
  },

  async assessPolicyViolation(params: {
    message_id?: string;
    log_id?: string;
    content: string;
    user_email?: string;
    user_name?: string;
  }): Promise<{
    log_id: string;
    violation_detected: boolean;
    severity: string;
    policy_category: string;
    ai_explanation: string;
  }> {
    const res = await fetch(`${API_BASE}/admin/assess-policy`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Falha na avaliação do modelo via AI Gateway: ${errText}`);
    }
    return res.json();
  },

  // Conversas
  async listConversations(query?: string): Promise<Conversation[]> {
    try {
      const url = query
        ? `${API_BASE}/conversations?q=${encodeURIComponent(query)}`
        : `${API_BASE}/conversations`;
      const res = await fetch(url, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const saved = localStorage.getItem('ella_conversations');
    if (saved) {
      try {
        const list: Conversation[] = JSON.parse(saved);
        if (query) {
          return list.filter((c) =>
            c.title.toLowerCase().includes(query.toLowerCase())
          );
        }
        return list;
      } catch {
        // ignore
      }
    }
    return [];
  },

  async getConversation(id: string): Promise<ConversationDetail> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Falha ao obter conversa');
    return res.json();
  },

  async createConversation(title?: string): Promise<Conversation> {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error('Falha ao criar conversa');
    return res.json();
  },

  async updateConversationTitle(id: string, title: string): Promise<void> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error('Falha ao atualizar conversa');
  },

  async deleteConversation(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Falha ao excluir conversa');
  },

  // Streaming de Chat (sem exposição de modelo ao usuário)
  async sendMessageStream(
    params: {
      conversation_id?: string;
      content: string;
      attachments?: AttachmentInfo[];
      project_id?: string;
    },
    onToken: (token: string) => void,
    onError: (err: string) => void,
    onDone: (convId: string) => void
  ): Promise<void> {
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(params),
      });

      if (!res.ok) {
        const detail = (await res.text()).trim();
        const endpointHint = API_BASE === '/api'
          ? ' A API ainda não está configurada neste ambiente. Configure VITE_API_BASE_URL com a URL pública do backend.'
          : '';
        onError(`Erro HTTP ${res.status}: ${detail || res.statusText || 'o servidor não retornou detalhes.'}${endpointHint}`);
        return;
      }

      if (!res.body) {
        onError('O servidor não disponibilizou o fluxo de resposta.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let convId = params.conversation_id || '';
      let receivedToken = false;
      let finished = false;

      const processFrame = (frame: string): boolean => {
        const data = frame
          .split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('\n');

        if (!data) return false;
        if (data === '[DONE]') return false;

        try {
          const event = JSON.parse(data);
          if (event.type === 'start' && event.conversation_id) {
            convId = event.conversation_id;
          } else if (event.type === 'token' && typeof event.token === 'string') {
            if (event.token.length > 0) {
              receivedToken = true;
              onToken(event.token);
            }
          } else if (event.type === 'error') {
            onError(String(event.error || 'Erro desconhecido durante a geração.'));
            return true;
          } else if (event.type === 'done') {
            convId = event.conversation_id || convId;
            finished = true;
            return true;
          }
        } catch {
          // Um frame incompleto será mantido no buffer até chegar o restante.
        }
        return false;
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || '';

        for (const frame of frames) {
          if (processFrame(frame)) {
            await reader.cancel();
            return;
          }
        }
      }

      buffer += decoder.decode();
      if (buffer.trim() && processFrame(buffer)) return;

      if (!receivedToken) {
        onError('A conexão terminou sem uma resposta da Ella. Tente novamente em instantes.');
        return;
      }

      // Compatibilidade com servidores que encerram a conexão sem enviar "done".
      onDone(convId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha na comunicação de streaming';
      onError(message);
    }
  },

  // Memórias
  async listMemories(): Promise<Memory[]> {
    try {
      const res = await fetch(`${API_BASE}/memories`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const saved = localStorage.getItem('ella_memories');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [];
  },

  async createMemory(content: string, category = 'fact'): Promise<Memory> {
    const res = await fetch(`${API_BASE}/memories`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ content, category }),
    });
    if (!res.ok) throw new Error('Falha ao salvar memória');
    return res.json();
  },

  async deleteMemory(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/memories/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Falha ao excluir memória');
  },

  // Projetos
  async listProjects(): Promise<Project[]> {
    try {
      const res = await fetch(`${API_BASE}/projects`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const saved = localStorage.getItem('ella_projects');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [];
  },

  async createProject(project: {
    name: string;
    description: string;
    tech_stack: string;
    state?: string;
  }): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(project),
    });
    if (!res.ok) throw new Error('Falha ao criar projeto');
    return res.json();
  },

  async deleteProject(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Falha ao excluir projeto');
  },

  // Upload
  async uploadFiles(files: FileList | File[]): Promise<AttachmentInfo[]> {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData,
    });
    if (!res.ok) throw new Error('Falha no upload do arquivo');
    return res.json();
  },

  // Configurações
  async getSettings(): Promise<AppSettings> {
    try {
      const res = await fetch(`${API_BASE}/settings`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const saved = localStorage.getItem('ella_settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return {
      user_name: 'Kaique Aurélio',
      default_model: 'meta/llama-3.1-70b-instruct',
      temperature: 0.7,
      custom_instructions: '',
      theme: 'dark',
      memory_enabled: true,
      warmth: 'Acolhedor',
      tone_style: 'Amigável',
      cordiality: 'Padrão',
      enthusiasm: 'Padrão',
      emoji_usage: 'Padrão',
      visual_responses: 'Padrão',
      titles_and_lists: 'Padrão',
      code_review_mode: true,
    };
  },

  async updateSettings(settings: AppSettings): Promise<void> {
    localStorage.setItem('ella_settings', JSON.stringify(settings));
    try {
      await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(settings),
      });
    } catch {
      // ignore
    }
  },
};
