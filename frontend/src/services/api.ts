import {
  AppSettings,
  AttachmentInfo,
  Conversation,
  ConversationDetail,
  Memory,
  ModelInfo,
  Project,
} from '../types';

const API_BASE = '/api';

export const api = {
  // Conversas
  async listConversations(query?: string): Promise<Conversation[]> {
    const url = query ? `${API_BASE}/conversations?q=${encodeURIComponent(query)}` : `${API_BASE}/conversations`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha ao listar conversas');
    return res.json();
  },

  async getConversation(id: string): Promise<ConversationDetail> {
    const res = await fetch(`${API_BASE}/conversations/${id}`);
    if (!res.ok) throw new Error('Falha ao obter conversa');
    return res.json();
  },

  async createConversation(title?: string, model?: string): Promise<Conversation> {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, model }),
    });
    if (!res.ok) throw new Error('Falha ao criar conversa');
    return res.json();
  },

  async updateConversationTitle(id: string, title: string): Promise<void> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error('Falha ao atualizar conversa');
  },

  async deleteConversation(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Falha ao excluir conversa');
  },

  // Streaming de Chat
  async sendMessageStream(
    params: {
      conversation_id?: string;
      content: string;
      model?: string;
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
        headers: { 'Content-Type': 'application/json' },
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
            // Ignora fragmentos que não sejam json completos ainda
          }
        }
      }

      onDone(convId);
    } catch (err: any) {
      onError(err.message || 'Falha na comunicação de streaming');
    }
  },

  // Modelos
  async listModels(): Promise<ModelInfo[]> {
    const res = await fetch(`${API_BASE}/models`);
    if (!res.ok) throw new Error('Falha ao carregar modelos');
    return res.json();
  },

  // Memórias
  async listMemories(): Promise<Memory[]> {
    const res = await fetch(`${API_BASE}/memories`);
    if (!res.ok) throw new Error('Falha ao listar memórias');
    return res.json();
  },

  async createMemory(content: string, category = 'fact'): Promise<Memory> {
    const res = await fetch(`${API_BASE}/memories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, category }),
    });
    if (!res.ok) throw new Error('Falha ao salvar memória');
    return res.json();
  },

  async deleteMemory(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/memories/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Falha ao excluir memória');
  },

  // Projetos
  async listProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/projects`);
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    if (!res.ok) throw new Error('Falha ao criar projeto');
    return res.json();
  },

  async deleteProject(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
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
      body: formData,
    });
    if (!res.ok) throw new Error('Falha no upload do arquivo');
    return res.json();
  },

  // Configurações
  async getSettings(): Promise<AppSettings> {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('Falha ao carregar configurações');
    return res.json();
  },

  async updateSettings(settings: AppSettings): Promise<void> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error('Falha ao salvar configurações');
  },
};
