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

const API_BASE = '/api';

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
    name?: string;
    email?: string;
    avatar_url?: string;
  }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/auth/social`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Erro de autenticação: ${err}`);
    }
    return res.json();
  },

  async getCurrentUser(): Promise<User | null> {
    const token = localStorage.getItem('ella_token');
    if (!token) return null;

    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders(),
    });

    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) {
      throw new Error(`Não foi possível validar a sessão (HTTP ${res.status}).`);
    }
    return res.json();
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
    const url = query ? `${API_BASE}/conversations?q=${encodeURIComponent(query)}` : `${API_BASE}/conversations`;
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) throw new Error('Falha ao listar conversas');
    return res.json();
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
        const text = await res.text();
        onError(`Erro ${res.status}: ${text}`);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        onError('Stream indisponível');
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let convId = params.conversation_id || '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;

          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);
            if (data.type === 'start') {
              convId = data.conversation_id;
            } else if (data.type === 'token') {
              onToken(data.token);
            } else if (data.type === 'error') {
              onError(data.error);
              return;
            } else if (data.type === 'done') {
              onDone(data.conversation_id || convId);
              return;
            }
          } catch {
            // fragmento parcial
          }
        }
      }

      onDone(convId);
    } catch (err: any) {
      onError(err.message || 'Falha na comunicação de streaming');
    }
  },

  // Memórias
  async listMemories(): Promise<Memory[]> {
    const res = await fetch(`${API_BASE}/memories`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Falha ao listar memórias');
    return res.json();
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
    const res = await fetch(`${API_BASE}/projects`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Falha ao listar projetos');
    return res.json();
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
    const res = await fetch(`${API_BASE}/settings`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Falha ao carregar configurações');
    return res.json();
  },

  async updateSettings(settings: AppSettings): Promise<void> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error('Falha ao salvar configurações');
  },
};
