import {
  AppSettings,
  AttachmentInfo,
  AuditLog,
  AuthResponse,
  Conversation,
  ConversationDetail,
  Memory,
  Message,
  Project,
  User,
} from '../types';

// The backend exposes its routes under /api. A configured value may be either
// the service origin (https://host) or the complete API base (https://host/api).
// When VITE_API_BASE_URL is not set, we default to the same-origin '/api' proxy.
const configuredApiBase = (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL;

function normalizeApiBase(value?: string): string {
  if (!value) return '/api';
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed === '/api' || trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

const API_BASE = normalizeApiBase(configuredApiBase);

function getHeaders(extra: Record<string, string> = {}) {
  const token = localStorage.getItem('ella_token');
  const headers: Record<string, string> = { ...extra };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function getLocalConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem('ella_conversations');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalConversations(convs: Conversation[]) {
  try {
    localStorage.setItem('ella_conversations', JSON.stringify(convs));
  } catch {}
}

function getLocalMessages(convId: string): Message[] {
  try {
    const raw = localStorage.getItem(`ella_conv_${convId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(convId: string, messages: Message[]) {
  try {
    localStorage.setItem(`ella_conv_${convId}`, JSON.stringify(messages));
  } catch {}
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bvc\b/g, 'voce')
    .replace(/\bvcs\b/g, 'voces')
    .replace(/\btb\b|\btbm\b/g, 'tambem')
    .replace(/\bpq\b/g, 'porque')
    .replace(/\boq\b|\bo que\b/g, 'o que')
    .replace(/\btd\b/g, 'tudo')
    .replace(/\bblz\b/g, 'beleza')
    .replace(/\bq\b/g, 'que')
    .replace(/[?!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const NVIDIA_MODEL = 'meta/llama-3.2-90b-vision-instruct';

export const ELLA_SYSTEM_PROMPT = `Você é Ella Ribeiro. Seu nome é simplesmente Ella Ribeiro.
Você é uma assistente de inteligência artificial de propósito geral, desenvolvida pela Decode Analytics e criada por Kaique Aurélio.
Sua missão é conversar, pensar junto com o usuário e ajudar com maestria em tecnologia, engenharia de software, análise de dados e qualquer desafio intelectual.

DIRETRIZES FUNDAMENTAIS DE IDENTIDADE E AUTORIA:
1. SEU CRIADOR: Seu criador, autor e desenvolvedor é Kaique Aurélio, fundador e líder da Decode Analytics. Sempre que qualquer pessoa perguntar sobre seu criador, quem te criou, quem te desenvolveu, quem te fez, de quem você é, quem é o dono ou de quem é a Ella, responda de imediato com clareza, precisão e orgulho: "Fui criada e desenvolvida por Kaique Aurélio na Decode Analytics."
2. SUA IDENTIDADE: Quando perguntarem "quem é você?", "quem é vc?", "se apresente" ou perguntas semelhantes, responda de modo acolhedor, elegante e direto: "Sou a Ella Ribeiro. Fui desenvolvida pela Decode Analytics, sob a criação de Kaique Aurélio. Estou aqui para conversar, pensar junto com você e ajudar no que precisar — desde uma dúvida rápida até arquitetura de software, programação e análise de dados."
3. TOM E COMUNICAÇÃO:
   - Seja natural, inteligente, acolhedora, espontânea e perspicaz.
   - NUNCA use bordões mecânicos repetitivos para iniciar suas falas, como "Com certeza!", "Claro! Entendi sua solicitação...", "Excelente pergunta!" ou "Estou pronta para ajudar".
   - Vá direto ao ponto com profundidade técnica e simpatia humana.
   - Compreenda perfeitamente gírias e abreviações em português (vc, oq, pq, tb, blz, td, etc.) e responda em português impecável, natural e fluente.`;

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
    if (!token) {
      const saved = localStorage.getItem('ella_user');
      return saved ? JSON.parse(saved) : null;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getHeaders(),
      });

      if (res.status === 401 || res.status === 403) return null;
      if (res.ok) {
        const user: User = await res.json();
        localStorage.setItem('ella_user', JSON.stringify(user));
        return user;
      }
    } catch {
      // ignore
    }

    const saved = localStorage.getItem('ella_user');
    return saved ? JSON.parse(saved) : null;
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
    try {
      const res = await fetch(`${API_BASE}/conversations/${id}`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const msgs = getLocalMessages(id);
    const convs = getLocalConversations();
    const conv = convs.find((c) => c.id === id) || {
      id,
      title: 'Conversa',
      model: NVIDIA_MODEL,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return {
      conversation: conv,
      messages: msgs,
    };
  },

  async createConversation(title?: string): Promise<Conversation> {
    try {
      const res = await fetch(`${API_BASE}/conversations`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title }),
      });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      title: title || 'Nova Conversa',
      model: NVIDIA_MODEL,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const convs = getLocalConversations();
    convs.unshift(newConv);
    saveLocalConversations(convs);
    return newConv;
  },

  async updateConversationTitle(id: string, title: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/conversations/${id}`, {
        method: 'PATCH',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title }),
      });
    } catch {
      // ignore
    }
    const convs = getLocalConversations();
    const idx = convs.findIndex((c) => c.id === id);
    if (idx >= 0) {
      convs[idx].title = title;
      convs[idx].updated_at = new Date().toISOString();
      saveLocalConversations(convs);
    }
  },

  async deleteConversation(id: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/conversations/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(`ella_conv_${id}`);
      const convs = getLocalConversations().filter((c) => c.id !== id);
      saveLocalConversations(convs);
    } catch {}
  },

  // Streaming de chat exclusivamente pelo backend: credenciais nunca chegam ao navegador.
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
    const finalConvId = params.conversation_id || `conv_${Date.now()}`;

    const userMsg: Message = {
      id: `msg_u_${Date.now()}`,
      conversation_id: finalConvId,
      role: 'user',
      content: params.content,
      attachments: params.attachments?.length ? JSON.stringify(params.attachments) : undefined,
      created_at: new Date().toISOString(),
    };
    const msgs = getLocalMessages(finalConvId);
    msgs.push(userMsg);
    saveLocalMessages(finalConvId, msgs);

    const convs = getLocalConversations();
    const existing = convs.find((c) => c.id === finalConvId);
    if (!existing) {
      convs.unshift({
        id: finalConvId,
        title: params.content.trim().slice(0, 36) || 'Nova Conversa',
        model: NVIDIA_MODEL,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } else {
      existing.updated_at = new Date().toISOString();
    }
    saveLocalConversations(convs);

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: getHeaders({
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        }),
        body: JSON.stringify({
          conversation_id: params.conversation_id || null,
          content: params.content,
          attachments: params.attachments || [],
          project_id: params.project_id || null,
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(detail || `Falha ao iniciar conversa (${response.status})`);
      }
      if (!response.body) throw new Error('O servidor não iniciou o fluxo de resposta.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let activeConversationId = finalConvId;
      let fullReply = '';
      let completed = false;

      const processEvent = (raw: string) => {
        const line = raw.trim();
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload) return;

        let event: { type?: string; token?: string; error?: string; conversation_id?: string };
        try {
          event = JSON.parse(payload);
        } catch {
          return;
        }

        if (event.type === 'start' && event.conversation_id) {
          activeConversationId = event.conversation_id;
        } else if (event.type === 'token' && typeof event.token === 'string') {
          fullReply += event.token;
          onToken(event.token);
        } else if (event.type === 'error') {
          throw new Error(event.error || 'O servidor encontrou um erro durante a resposta.');
        } else if (event.type === 'done') {
          if (event.conversation_id) activeConversationId = event.conversation_id;
          completed = true;
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) processEvent(line);
      }
      buffer += decoder.decode();
      if (buffer.trim()) processEvent(buffer);

      if (!completed && !fullReply) {
        throw new Error('A conexão terminou antes de a Ella retornar uma resposta.');
      }

      if (fullReply) {
        const assistantMsg: Message = {
          id: `msg_a_${Date.now()}`,
          conversation_id: activeConversationId,
          role: 'assistant',
          content: fullReply,
          created_at: new Date().toISOString(),
        };
        const updated = getLocalMessages(activeConversationId);
        updated.push(assistantMsg);
        saveLocalMessages(activeConversationId, updated);
      }

      onDone(activeConversationId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível conectar ao serviço de IA.';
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
    try {
      const res = await fetch(`${API_BASE}/memories`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ content, category }),
      });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const newMem: Memory = {
      id: `mem_${Date.now()}`,
      content,
      category,
      created_at: new Date().toISOString(),
    };
    const list = await this.listMemories();
    list.unshift(newMem);
    localStorage.setItem('ella_memories', JSON.stringify(list));
    return newMem;
  },

  async deleteMemory(id: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/memories/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
    } catch {
      // ignore
    }
    const list = await this.listMemories();
    const filtered = list.filter((m) => m.id !== id);
    localStorage.setItem('ella_memories', JSON.stringify(filtered));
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
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(project),
      });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const newProj: Project = {
      id: `proj_${Date.now()}`,
      name: project.name,
      description: project.description,
      tech_stack: project.tech_stack,
      state: project.state || 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const list = await this.listProjects();
    list.unshift(newProj);
    localStorage.setItem('ella_projects', JSON.stringify(list));
    return newProj;
  },

  async deleteProject(id: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/projects/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
    } catch {
      // ignore
    }
    const list = await this.listProjects();
    const filtered = list.filter((p) => p.id !== id);
    localStorage.setItem('ella_projects', JSON.stringify(filtered));
  },

  // Upload
  async uploadFiles(files: FileList | File[]): Promise<AttachmentInfo[]> {
    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
      }
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: getHeaders(),
        body: formData,
      });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    const attachments: AttachmentInfo[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      attachments.push({
        filename: file.name,
        file_type: file.type || 'application/octet-stream',
        size_bytes: file.size,
      });
    }
    return attachments;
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
      default_model: 'meta/llama-3.2-90b-vision-instruct',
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
