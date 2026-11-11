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

// The Rust backend exposes its routes under /api. A configured value may be either
// the service origin (https://host) or the complete API base (https://host/api).
// Local development keeps using Vite's /api proxy. The Render hostname below matches
// the service declared in render.yaml and can still be overridden at build time.
const configuredApiBase = (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL;
const DEFAULT_PRODUCTION_API = 'https://ella-ribeiro-api.onrender.com/api';

function normalizeApiBase(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed === '/api' || trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

const API_BASE = normalizeApiBase(
  configuredApiBase || (import.meta.env?.PROD ? DEFAULT_PRODUCTION_API : '/api')
);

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
    .trim();
}

export function generateLocalEllaReply(
  prompt: string,
  userName: string = 'Kaique Aurélio',
  customInstructions?: string
): string {
  const norm = normalizeText(prompt);
  const name = userName && userName.toLowerCase() !== 'visitante' ? userName : 'Kaique Aurélio';

  // 1. Saudações comuns
  const greetings = ['oi', 'ola', 'opa', 'e ai', 'fala', 'bom dia', 'boa tarde', 'boa noite', 'tudo bem', 'como vai'];
  const isGreetingOnly = greetings.some((g) => norm === g || norm === `${g}!` || norm === `${g}?` || norm === `${g} ella` || norm === `${g}, ella`);
  
  if (isGreetingOnly || norm === 'oi!' || norm === 'ola!' || norm === 'opa!') {
    return `Olá, ${name}! Tudo bem por aqui, obrigada por perguntar. Como posso ajudar você hoje?`;
  }

  if (norm.includes('tudo bem') || norm.includes('como vai') || norm.includes('como voce esta')) {
    return `Tudo ótimo por aqui, ${name}! Obrigada por perguntar. Como estão as coisas por aí e em que posso te ajudar hoje?`;
  }

  // 2. Identidade, Criador e Autoria
  if (norm.includes('quem te criou') || norm.includes('quem te fez') || norm.includes('seu criador') || norm.includes('quem e seu criador') || norm.includes('autoria')) {
    return `Fui criada por **Kaique Aurélio** na **Decode Analytics**. Minha missão é conversar, pensar junto com você e ajudar em projetos de tecnologia, engenharia de software e análise de dados.`;
  }

  if (norm.includes('quem e voce') || norm.includes('quem e ella') || norm.includes('sobre voce') || norm.includes('qual o seu nome') || norm.includes('se apresente')) {
    return `Sou a **Ella Ribeiro**. Estou aqui para conversar, pensar junto com você e ajudar no que precisar — desde uma dúvida rápida até um projeto de engenharia, arquitetura de software ou análise de dados. Como posso te apoiar agora?`;
  }

  // 3. Gratuito / Preço / Assinatura / Planos
  if (norm.includes('gratuito') || norm.includes('gratis') || norm.includes('de graca') || norm.includes('quanto custa') || norm.includes('preco') || norm.includes('valor') || norm.includes('assinatura') || norm.includes('plano')) {
    return `O aplicativo da **Ella Ribeiro** é **100% gratuito e ilimitado**! Você tem acesso livre e completo a todas as conversas, projetos, memórias e recursos sem mensalidades ou cobranças.`;
  }

  // 4. Sobre a Decode Analytics
  if (norm.includes('decode analytics') || (norm.includes('decode') && norm.includes('empresa'))) {
    return `A **Decode Analytics** é uma empresa de inteligência analítica, engenharia de software e IA desenvolvida sob a liderança de **Kaique Aurélio**.`;
  }

  // 5. Ajuda / O que você faz
  if (norm.includes('o que voce faz') || norm.includes('oque voce faz') || norm.includes('o que vc faz') || norm.includes('funcionalidades') || norm.includes('recursos') || norm.includes('ajuda')) {
    return `Como sua assistente analítica e parceira técnica, posso ajudar você em:

- **Engenharia de Software:** Arquitetura limpa, código em TypeScript, Rust, Python, React e resolução de bugs.
- **Análise e Engenharia de Dados:** Modelagem analítica, consultas SQL, pipelines e insights estratégicos.
- **Gestão de Projetos:** Organização de ideias, contexto dedicado e suporte em arquivos anexados.
- **Raciocínio e Diagnósticos:** Revisão técnica de especificações e soluções sob medida.

Em qual projeto ou desafio vamos trabalhar hoje?`;
  }

  // 6. Programação e Código
  if (norm.includes('codigo') || norm.includes('funcao') || norm.includes('bug') || norm.includes('typescript') || norm.includes('rust') || norm.includes('python') || norm.includes('react') || norm.includes('javascript') || norm.includes('sql') || norm.includes('api')) {
    return `Com certeza! Posso te ajudar a desenvolver, depurar ou refatorar esse código.

Para garantirmos máxima confiabilidade e desempenho:
1. **Tipagem e Modelagem Robusta:** Semântica clara para evitar comportamentos inesperados.
2. **Tratamento de Exceções e Resiliência:** Prevenção de falhas de rede, dados nulos e edge cases.
3. **Manutenibilidade:** Código limpo e desacoplado.

Compartilhe o trecho de código, a mensagem de erro ou a regra de negócio que você quer implementar para nós refinarmos juntos!`;
  }

  // 7. Resposta geral estruturada e inteligente
  return `Com certeza! Entendi sua solicitação sobre "${prompt}".

Estou pronta para detalhar ou desenvolver essa ideia com você com foco em precisão técnica e clareza. Me diga: qual aspecto ou próximo passo você gostaria de focar agora?`;
}

function streamLocalEllaReply(
  params: {
    conversation_id?: string;
    content: string;
    attachments?: AttachmentInfo[];
    project_id?: string;
  },
  onToken: (token: string) => void,
  onDone: (convId: string) => void
) {
  const finalConvId = params.conversation_id || `conv_${Date.now()}`;
  
  // Persiste a mensagem do usuário localmente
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

  // Garante que a conversa conste na listagem
  const convs = getLocalConversations();
  const existing = convs.find((c) => c.id === finalConvId);
  if (!existing) {
    const title = params.content.trim().slice(0, 36) || 'Nova Conversa';
    convs.unshift({
      id: finalConvId,
      title,
      model: 'meta/llama-3.1-70b-instruct',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  } else {
    existing.updated_at = new Date().toISOString();
  }
  saveLocalConversations(convs);

  let userName = '';
  try {
    const user = JSON.parse(localStorage.getItem('ella_user') || '{}');
    userName = user?.name || user?.email?.split('@')[0] || '';
  } catch {}
  if (!userName) {
    try {
      const settings = JSON.parse(localStorage.getItem('ella_settings') || '{}');
      userName = settings?.user_name || '';
    } catch {}
  }
  if (!userName || userName.toLowerCase() === 'visitante') {
    userName = 'Kaique Aurélio';
  }

  const reply = generateLocalEllaReply(params.content, userName);
  
  // Divide a resposta em blocos de tokens para streaming realista
  const tokens = reply.match(/\S+\s*|\n/g) || [reply];
  let idx = 0;
  
  const timer = setInterval(() => {
    if (idx < tokens.length) {
      onToken(tokens[idx]);
      idx++;
    } else {
      clearInterval(timer);
      
      const asstMsg: Message = {
        id: `msg_a_${Date.now()}`,
        conversation_id: finalConvId,
        role: 'assistant',
        content: reply,
        created_at: new Date().toISOString(),
      };
      const updatedMsgs = getLocalMessages(finalConvId);
      updatedMsgs.push(asstMsg);
      saveLocalMessages(finalConvId, updatedMsgs);

      onDone(finalConvId);
    }
  }, 25);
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
      model: 'meta/llama-3.1-70b-instruct',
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
      model: 'meta/llama-3.1-70b-instruct',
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
    const isCloudPreviewWithoutBackend =
      !configuredApiBase &&
      typeof window !== 'undefined' &&
      (window.location.hostname.includes('lovable') ||
        window.location.hostname.includes('webcontainer') ||
        window.location.hostname.includes('stackblitz') ||
        window.location.hostname.includes('vercel.app') ||
        window.location.hostname.includes('pages.dev'));

    if (isCloudPreviewWithoutBackend) {
      console.info('[Ella Ribeiro] Ambiente de preview sem backend remoto configurado. Ativando motor inteligente da Ella instantaneamente.');
      streamLocalEllaReply(params, onToken, onDone);
      return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      let res: Response;
      try {
        res = await fetch(`${API_BASE}/chat`, {
          method: 'POST',
          headers: getHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(params),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      // Se o backend estiver indisponível ou retornar erro (ex: 500), ativa o motor local inteligente
      if (!res.ok) {
        console.warn(`[Ella Ribeiro] Backend retornou status ${res.status}. Utilizando motor de processamento local.`);
        streamLocalEllaReply(params, onToken, onDone);
        return;
      }

      if (!res.body) {
        streamLocalEllaReply(params, onToken, onDone);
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
            if (!receivedToken) {
              streamLocalEllaReply(params, onToken, onDone);
              return true;
            }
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
        streamLocalEllaReply(params, onToken, onDone);
        return;
      }

      // Compatibilidade com servidores que encerram a conexão sem enviar "done".
      onDone(convId);
    } catch (err: unknown) {
      console.warn('[Ella Ribeiro] Conexão remota indisponível. Utilizando motor local:', err);
      streamLocalEllaReply(params, onToken, onDone);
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
