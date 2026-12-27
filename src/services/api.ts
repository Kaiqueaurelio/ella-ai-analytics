import {
  AppSettings,
  AttachmentInfo,
  AuditLog,
  AuthResponse,
  Conversation,
  ConversationDetail,
  HealthStatus,
  Memory,
  ModelInfo,
  Project,
  User,
  CookiePreferences,
  UserConsentRecord,
} from '../types';

// Backend próprio (Rust). VITE_API_BASE_URL pode ser a origem do serviço
// (https://host) ou a base completa (https://host/api). Sem a variável,
// usa o proxy de desenvolvimento /api.
function normalizeApiBase(value?: string): string {
  if (!value) return '/api';
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed === '/api' || trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

export const API_BASE = normalizeApiBase(import.meta.env?.VITE_API_BASE_URL);

/**
 * Aquece o backend (Render free hiberna) enquanto a pessoa lê a landing:
 * preconnect para a origem da API + health fire-and-forget, sem bloquear a tela.
 */
export function warmUpServer(): void {
  try {
    if (/^https?:\/\//.test(API_BASE)) {
      const origin = new URL(API_BASE).origin;
      if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = origin;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
      }
    }
    fetch(`${API_BASE}/health`, { method: 'GET', keepalive: true }).catch(() => {});
  } catch {
    // Aquecimento é oportunista: falha aqui nunca quebra a tela.
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = localStorage.getItem('ella_token');
  const headers: Record<string, string> = { ...extra };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: getHeaders(init.headers as Record<string, string> | undefined),
    });
  } catch {
    throw new ApiError(
      'Não consegui falar com o servidor da Ella. Ele pode estar acordando — tente de novo em instantes.',
      0,
    );
  }
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('ella_token');
    localStorage.removeItem('ella_user');
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).trim();
    throw new ApiError(detail || `O servidor retornou um erro (${res.status}).`, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const jsonInit = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const DEFAULT_MODELS: ModelInfo[] = [
  {
    id: 'z-ai/glm-5.3-flash',
    name: 'Ella',
    provider: 'NVIDIA · GLM-5.3-Flash',
    description: 'Modelo principal: raciocínio, código e escrita com contexto longo.',
    context_length: 1_000_000,
    is_default: true,
  },
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    name: 'Ella Rápida',
    provider: 'NVIDIA · Nemotron 3.5 Lightning',
    description: 'Respostas mais rápidas para o dia a dia.',
    context_length: 262_144,
    is_default: false,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  user_name: '',
  default_model: DEFAULT_MODELS[1].id,
  temperature: 0.4,
  custom_instructions: '',
  theme: 'dark',
  memory_enabled: true,
  warmth: 'Padrão',
  enthusiasm: 'Padrão',
  emoji_usage: 'Padrão',
  titles_and_lists: 'Padrão',
  tone_style: 'Padrão',
  cordiality: 'Padrão',
  visual_responses: 'Padrão',
  code_review_mode: false,
  voice_name: 'Isabela',
};

export const api = {
  async health(): Promise<HealthStatus> {
    return request<HealthStatus>('/health');
  },

  async googleLogin(idToken: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/social', jsonInit('POST', {
      provider: 'google',
      id_token: idToken,
    }));
    localStorage.setItem('ella_token', data.token);
    localStorage.setItem('ella_user', JSON.stringify(data.user));
    return data;
  },

  async getCurrentUser(): Promise<User | null> {
    if (!localStorage.getItem('ella_token')) return null;
    try {
      const user = await request<User>('/auth/me');
      localStorage.setItem('ella_user', JSON.stringify(user));
      return user;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return null;
      throw err;
    }
  },

  async logout(): Promise<void> {
    try {
      await request<void>('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('ella_token');
      localStorage.removeItem('ella_user');
    }
  },

  // Administração
  listAuditLogs: () => request<AuditLog[]>('/admin/audit-logs'),
  listAllUsers: () => request<User[]>('/admin/users'),
  setUserPlan: (id: string, plan: 'free' | 'pro') =>
    request<User>(`/admin/users/${id}/plan`, jsonInit('PATCH', { plan })),
  updateAuditStatus: (id: string, status: string) =>
    request<void>(`/admin/audit-logs/${id}/status`, jsonInit('PATCH', { status })),
  assessPolicyViolation: (params: {
    log_id?: string;
    content: string;
    user_email?: string;
    user_name?: string;
  }) =>
    request<{
      log_id: string;
      violation_detected: boolean;
      severity: string;
      policy_category: string;
      ai_explanation: string;
    }>('/admin/assess-policy', jsonInit('POST', params)),

  // Conversas (servidor é a fonte da verdade)
  listConversations: (query?: string) =>
    request<Conversation[]>(
      query ? `/conversations?q=${encodeURIComponent(query)}` : '/conversations',
    ),
  getConversation: (id: string) => request<ConversationDetail>(`/conversations/${id}`),
  createConversation: (title?: string, model?: string) =>
    request<Conversation>('/conversations', jsonInit('POST', { title, model })),
  updateConversationTitle: (id: string, title: string) =>
    request<void>(`/conversations/${id}`, jsonInit('PATCH', { title })),
  deleteConversation: (id: string) =>
    request<void>(`/conversations/${id}`, { method: 'DELETE' }),

  /**
   * Streaming real do backend (SSE). Erro vira onError honesto — nunca
   * resposta pronta local. Retorna função para interromper de verdade.
   */
  sendMessageStream(
    params: {
      conversation_id?: string;
      content: string;
      model?: string;
      attachments?: AttachmentInfo[];
      project_id?: string;
      regenerate?: boolean;
      client_turn_id?: string;
      mode?: string;
      temperature?: number;
      web_search?: boolean;
    },
    onToken: (token: string) => void,
    onError: (err: string, conversationId?: string) => void,
    onDone: (convId: string) => void,
  ): () => void {
    const controller = new AbortController();
    let stopped = false;

    (async () => {
      let response: Response;
      try {
        response = await fetch(`${API_BASE}/chat`, {
          method: 'POST',
          headers: getHeaders({
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          }),
          body: JSON.stringify({
            conversation_id: params.conversation_id || null,
            content: params.content,
            model: params.model || null,
            attachments: params.attachments || [],
            project_id: params.project_id || null,
            regenerate: params.regenerate || false,
            client_turn_id: params.client_turn_id || null,
            mode: params.mode || null,
            temperature: params.temperature ?? null,
            web_search: params.web_search || false,
          }),
          signal: controller.signal,
        });
      } catch (err) {
        if (stopped || (err as Error).name === 'AbortError') return;
        onError(
          'Não consegui falar com o servidor da Ella. Ele pode estar acordando (o plano gratuito hiberna) — aguarde alguns segundos e tente de novo.',
        );
        return;
      }

      if (!response.ok || !response.body) {
        const detail = (await response.text().catch(() => '')).trim();
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('ella_token');
          localStorage.removeItem('ella_user');
        }
        onError(detail || `O servidor retornou um erro (${response.status}).`);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let conversationId = params.conversation_id || '';
      let fullReply = '';
      let completed = false;
      let streamError = '';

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
        if (event.conversation_id) conversationId = event.conversation_id;
        if (event.type === 'token' && typeof event.token === 'string') {
          fullReply += event.token;
          onToken(event.token);
        } else if (event.type === 'error') {
          streamError = event.error || 'O servidor encontrou um erro durante a resposta.';
        } else if (event.type === 'done') {
          completed = true;
        }
      };

      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) processEvent(line);
        }
        buffer += decoder.decode();
        if (buffer.trim()) processEvent(buffer);
      } catch (err) {
        if (stopped || (err as Error).name === 'AbortError') return;
        onError('A conexão caiu durante a resposta. Tente de novo.', conversationId || undefined);
        return;
      }

      if (stopped) return;
      if (streamError) {
        onError(streamError, conversationId || undefined);
      } else if (!completed && !fullReply) {
        onError('A conexão terminou antes de a Ella responder. Tente de novo.', conversationId || undefined);
      } else {
        onDone(conversationId);
      }
    })();

    return () => {
      stopped = true;
      controller.abort();
    };
  },

  // Memórias e projetos
  listMemories: () => request<Memory[]>('/memories'),
  createMemory: (content: string, category = 'fact') =>
    request<Memory>('/memories', jsonInit('POST', { content, category })),
  deleteMemory: (id: string) => request<void>(`/memories/${id}`, { method: 'DELETE' }),
  listProjects: () => request<Project[]>('/projects'),
  createProject: (project: {
    name: string;
    description: string;
    tech_stack: string;
    state?: string;
  }) => request<Project>('/projects', jsonInit('POST', project)),
  deleteProject: (id: string) => request<void>(`/projects/${id}`, { method: 'DELETE' }),

  async uploadFiles(files: FileList | File[]): Promise<AttachmentInfo[]> {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) formData.append('files', files[i]);
    return request<AttachmentInfo[]>('/upload', { method: 'POST', body: formData });
  },

  async getModels(): Promise<ModelInfo[]> {
    const list = await request<ModelInfo[]>('/models');
    return Array.isArray(list) && list.length > 0 ? list : DEFAULT_MODELS;
  },

  getSettings: () => request<AppSettings>('/settings'),
  updateSettings: (settings: AppSettings) =>
    request<void>('/settings', jsonInit('POST', settings)),

  async synthesizeSpeech(text: string, voice: string): Promise<Blob> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/tts`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ text, voice }),
      });
    } catch {
      throw new ApiError('Não consegui falar com o servidor de voz.', 0);
    }
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).trim();
      throw new ApiError(detail || 'A voz da Ella está indisponível agora.', res.status);
    }
    return res.blob();
  },

  // Consentimento e cookies (registro local do navegador)
  saveConsentRecord(record: UserConsentRecord): void {
    try {
      localStorage.setItem('ella_consent_record', JSON.stringify(record));
    } catch {}
  },
  getConsentRecord(): UserConsentRecord | null {
    try {
      const raw = localStorage.getItem('ella_consent_record');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  getCookiePreferences(): CookiePreferences | null {
    try {
      const raw = localStorage.getItem('ella_cookie_preferences');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveCookiePreferences(prefs: CookiePreferences): void {
    try {
      localStorage.setItem('ella_cookie_preferences', JSON.stringify(prefs));
    } catch {}
  },

  async exportAllUserData(): Promise<void> {
    const [user, settings, conversations, memories, projects] = await Promise.all([
      api.getCurrentUser(),
      api.getSettings(),
      api.listConversations(),
      api.listMemories(),
      api.listProjects(),
    ]);
    const fullConversations: ConversationDetail[] = [];
    for (const conv of conversations) {
      fullConversations.push(await api.getConversation(conv.id));
    }
    const payload = {
      export_date: new Date().toISOString(),
      platform: 'Ella Ribeiro — Decode Analytics',
      legal_framework: 'LGPD (Lei nº 13.709/2018 - Art. 18, V)',
      user,
      consent_record: api.getConsentRecord(),
      settings,
      conversations: fullConversations,
      memories,
      projects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ella-ribeiro-meus-dados-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  async deleteAllUserData(): Promise<void> {
    await request<void>('/auth/me', { method: 'DELETE' });
    localStorage.removeItem('ella_token');
    localStorage.removeItem('ella_user');
    localStorage.removeItem('ella_consent_record');
    localStorage.removeItem('ella_cookie_preferences');
    localStorage.removeItem('ella_voice');
  },
};
