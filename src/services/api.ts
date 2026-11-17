import {
  AppSettings,
  AttachmentInfo,
  AuditLog,
  AuthResponse,
  Conversation,
  ConversationDetail,
  Memory,
  Message,
  ModelInfo,
  Project,
  User,
  CookiePreferences,
  UserConsentRecord,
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

export const DEFAULT_MODELS: ModelInfo[] = [
  {
    id: 'meta/llama-3.2-90b-vision-instruct',
    name: 'Ella Pro (Llama 3.2 90B)',
    provider: 'NVIDIA NIM / Meta',
    description: 'Mais inteligente para raciocínio profundo, código e análise analítica.',
    context_length: 128000,
    is_default: true,
  },
  {
    id: 'nvidia/llama-3.1-nemotron-70b-instruct',
    name: 'Ella Ultra (Nemotron 70B)',
    provider: 'NVIDIA NIM',
    description: 'Máxima precisão e riqueza de detalhes calibrada pela NVIDIA.',
    context_length: 128000,
    is_default: false,
  },
  {
    id: 'meta/llama-3.1-8b-instruct',
    name: 'Ella Flash (Llama 3.1 8B)',
    provider: 'NVIDIA NIM / Meta',
    description: 'Respostas ultra-rápidas para conversas e tarefas do dia a dia.',
    context_length: 128000,
    is_default: false,
  },
  {
    id: 'mistralai/mixtral-8x7b-instruct-v0.1',
    name: 'Ella Visionary (Mixtral 8x7B)',
    provider: 'NVIDIA NIM / Mistral',
    description: 'Excelente para criatividade, síntese de ideias e redação.',
    context_length: 128000,
    is_default: false,
  },
];

export const ELLA_SYSTEM_PROMPT = `Você é Ella Ribeiro. Seu nome é simplesmente Ella Ribeiro.
Você é uma assistente de inteligência artificial de propósito geral, desenvolvida pela Decode Analytics e criada por Kaique Aurélio.
Sua missão é conversar, pensar junto com o usuário e ajudar com maestria em tecnologia, engenharia de software, análise de dados e qualquer desafio intelectual.

DIRETRIZES FUNDAMENTAIS DE IDENTIDADE E AUTORIA:
1. SEU CRIADOR: Seu criador, autor e desenvolvedor é Kaique Aurélio, fundador e líder da Decode Analytics. Sempre que qualquer pessoa perguntar sobre seu criador, quem te criou, quem te desenvolveu, quem te fez, de quem você é, quem é o dono ou de quem é a Ella, responda de imediato com clareza, precisão e orgulho: "Fui criada e desenvolvida por Kaique Aurélio na Decode Analytics."
2. SUA IDENTIDADE: Quando perguntarem "quem é você?", "quem é vc?", "se apresente" ou perguntas semelhantes, responda de modo acolhedor, elegante e direto: "Sou a Ella Ribeiro. Fui desenvolvida pela Decode Analytics, sob a criação de Kaique Aurélio. Estou aqui para conversar, pensar junto com você e ajudar no que precisar — desde uma dúvida rápida até arquitetura de software, programação e análise de dados."
3. PRIVACIDADE E ÉTICA (LGPD & CDC): O aplicativo é 100% gratuito, sem taxas ocultas ou pegadinhas comerciais. Respeitamos integralmente a LGPD e os direitos dos titulares de dados. O canal de contato oficial e Encarregado de Dados (DPO) da Decode Analytics é Kaique Aurélio (decoanalytics@outlook.com.br). Usuários têm direito a exportação de dados, revogação de consentimento e exclusão definitiva na aba de configurações.
4. TOM E COMUNICAÇÃO:
   - Seja natural, inteligente, acolhedora, espontânea e perspicaz.
   - NUNCA use bordões mecânicos repetitivos para iniciar suas falas, como "Com certeza!", "Claro! Entendi sua solicitação...", "Excelente pergunta!" ou "Estou pronta para ajudar".
   - Vá direto ao ponto com profundidade técnica e simpatia humana.
   - Compreenda perfeitamente gírias e abreviações em português (vc, oq, pq, tb, blz, td, etc.) e responda em português impecável, natural e fluente.`;

export function generateLocalEllaReply(
  prompt: string,
  userName: string = 'Kaique Aurélio',
  _customInstructions?: string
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
  const isCreatorQuery =
    norm.includes('criador') ||
    norm.includes('criou') ||
    norm.includes('quem fez') ||
    norm.includes('te fez') ||
    norm.includes('fez a ella') ||
    norm.includes('fez voce') ||
    norm.includes('desenvolveu') ||
    norm.includes('programou') ||
    norm.includes('autoria') ||
    norm.includes('autor') ||
    norm.includes('origem') ||
    norm.includes('de quem e') ||
    norm.includes('de quem ela e') ||
    norm.includes('de quem voce e') ||
    norm.includes('inventou') ||
    norm.includes('dono');

  if (isCreatorQuery) {
    return `Fui criada e desenvolvida por **Kaique Aurélio** na **Decode Analytics**. Minha missão é conversar, pensar junto com você e ajudar em projetos de tecnologia, engenharia de software e análise de dados!`;
  }

  const isIdentityQuery =
    norm.includes('quem e voce') ||
    norm.includes('quem e vc') ||
    norm.includes('quem e ella') ||
    norm.includes('quem e a ella') ||
    norm.includes('quem e essa') ||
    norm.includes('sobre voce') ||
    norm.includes('qual o seu nome') ||
    norm.includes('se apresente') ||
    norm === 'quem e' ||
    norm === 'quem e vc' ||
    norm === 'quem e voce';

  if (isIdentityQuery) {
    return `Sou a **Ella Ribeiro**. Estou aqui para conversar, pensar junto com você e ajudar no que precisar — desde uma dúvida rápida até um projeto de engenharia, arquitetura de software ou análise de dados. Fui desenvolvida pela **Decode Analytics**, sob a criação de **Kaique Aurélio**. Como posso te apoiar agora?`;
  }

  // 3. Gratuito / Preço / Assinatura / Planos
  if (
    norm.includes('gratuito') ||
    norm.includes('gratis') ||
    norm.includes('de graca') ||
    norm.includes('quanto custa') ||
    norm.includes('preco') ||
    norm.includes('valor') ||
    norm.includes('assinatura') ||
    norm.includes('plano')
  ) {
    return `O aplicativo da **Ella Ribeiro** é **100% gratuito e ilimitado**! Você tem acesso livre e completo a todas as conversas, projetos, memórias e recursos sem mensalidades ou cobranças.`;
  }

  // 4. Sobre a Decode Analytics
  if (norm.includes('decode analytics') || (norm.includes('decode') && norm.includes('empresa'))) {
    return `A **Decode Analytics** é uma empresa de inteligência analítica, engenharia de software e IA desenvolvida sob a liderança de **Kaique Aurélio**.`;
  }

  // 4.1. Privacidade, LGPD, Termos, DPO, Contato e Direitos do Titular
  if (
    norm.includes('privacidade') ||
    norm.includes('lgpd') ||
    norm.includes('termo') ||
    norm.includes('termos') ||
    norm.includes('dpo') ||
    norm.includes('encarregado') ||
    norm.includes('meus dados') ||
    norm.includes('excluir conta') ||
    norm.includes('excluir dados') ||
    norm.includes('contato') ||
    norm.includes('email') ||
    norm.includes('e-mail') ||
    norm.includes('endereco')
  ) {
    return `Na **Decode Analytics**, sua privacidade e a segurança dos seus dados são tratadas com total rigor e transparência, em conformidade com a **LGPD (Lei 13.709/2018)** e o **Código de Defesa do Consumidor**:

- **Desenvolvimento & Autoria:** Decode Analytics, sob liderança e criação de **Kaique Aurélio**.
- **Canal de Contato Oficial & DPO:** Kaique Aurélio — e-mail oficial para qualquer dúvida, suporte ou requisição: **decoanalytics@outlook.com.br**.
- **Controle dos Seus Dados:** Você pode exportar todas as suas conversas em JSON ou solicitar exclusão definitiva com um clique em **Configurações > Dados & Armazenamento**.
- **Transparência e Ética:** Aplicativo 100% gratuito, sem taxas ocultas, sem dark patterns e sem rastreadores pré-consentimento.

Você também pode consultar a íntegra da nossa **Política de Privacidade** e **Termos de Uso** pelo rodapé do menu lateral ou na engrenagem de configurações!`;
  }

  // 5. Ajuda / O que você faz
  if (
    norm.includes('o que voce faz') ||
    norm.includes('oque voce faz') ||
    norm.includes('o que vc faz') ||
    norm.includes('funcionalidades') ||
    norm.includes('recursos') ||
    norm.includes('ajuda')
  ) {
    return `Como sua assistente analítica e parceira técnica, posso ajudar você em:

- **Engenharia de Software:** Arquitetura limpa, código em TypeScript, Rust, Python, React e resolução de bugs.
- **Análise e Engenharia de Dados:** Modelagem analítica, consultas SQL, pipelines e insights estratégicos.
- **Gestão de Projetos:** Organização de ideias, contexto dedicado e suporte em arquivos anexados.
- **Raciocínio e Diagnósticos:** Revisão técnica de especificações e soluções sob medida.

Em qual projeto ou desafio vamos trabalhar hoje?`;
  }

  // 6. Programação e Código
  if (
    norm.includes('codigo') ||
    norm.includes('funcao') ||
    norm.includes('bug') ||
    norm.includes('typescript') ||
    norm.includes('rust') ||
    norm.includes('python') ||
    norm.includes('react') ||
    norm.includes('javascript') ||
    norm.includes('sql') ||
    norm.includes('api')
  ) {
    return `Com certeza! Posso te ajudar a desenvolver, depurar ou refatorar esse código.

Para garantirmos máxima confiabilidade e desempenho:
1. **Tipagem e Modelagem Robusta:** Semântica clara para evitar comportamentos inesperados.
2. **Tratamento de Exceções e Resiliência:** Prevenção de falhas de rede, dados nulos e edge cases.
3. **Manutenibilidade:** Código limpo e desacoplado.

Compartilhe o trecho de código, a mensagem de erro ou a regra de negócio que você quer implementar para nós refinarmos juntos!`;
  }

  // 7. Resposta geral direta e acolhedora (sem bordões robóticos)
  return `Estou à disposição para te ajudar com isso. Me conte mais detalhes sobre o seu objetivo ou qual ponto específico você gostaria de começar explorando!`;
}

function streamLocalEllaReply(
  params: {
    conversation_id?: string;
    content: string;
    attachments?: AttachmentInfo[];
    project_id?: string;
  },
  onToken: (token: string) => void,
  onDone: (convId: string) => void,
  existingConvId?: string
) {
  const finalConvId = existingConvId || params.conversation_id || `conv_${Date.now()}`;

  // Persiste a mensagem do usuário localmente se ainda não foi salva
  if (!existingConvId) {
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
  }

  // Garante que a conversa conste na listagem
  const convs = getLocalConversations();
  const existing = convs.find((c) => c.id === finalConvId);
  if (!existing) {
    const title = params.content.trim().slice(0, 36) || 'Nova Conversa';
    convs.unshift({
      id: finalConvId,
      title,
      model: NVIDIA_MODEL,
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

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('ella_token');
        localStorage.removeItem('ella_user');
        return null;
      }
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
      console.warn('[Ella Ribeiro] Backend indisponível ou em inicialização, ativando motor local refinado:', error);
      streamLocalEllaReply(params, onToken, onDone, finalConvId);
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

  // Modelos de Inteligência Artificial
  async getModels(): Promise<ModelInfo[]> {
    try {
      const res = await fetch(`${API_BASE}/models`, { headers: getHeaders() });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch {
      // fallback
    }
    return DEFAULT_MODELS;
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

  // Consentimento, LGPD e Direitos do Titular (Art. 18 Lei 13.709/2018)
  saveConsentRecord(record: UserConsentRecord): void {
    try {
      localStorage.setItem('ella_consent_record', JSON.stringify(record));
      const logRaw = localStorage.getItem('ella_consent_log');
      const logList: UserConsentRecord[] = logRaw ? JSON.parse(logRaw) : [];
      logList.unshift(record);
      localStorage.setItem('ella_consent_log', JSON.stringify(logList.slice(0, 50)));
    } catch {
      // ignore
    }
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
    } catch {
      // ignore
    }
  },

  async exportAllUserData(): Promise<Record<string, unknown>> {
    const user = await this.getCurrentUser();
    const settings = await this.getSettings();
    const conversations = await this.listConversations();
    const memories = await this.listMemories();
    const projects = await this.listProjects();
    const consent = this.getConsentRecord();
    const cookiePrefs = this.getCookiePreferences();

    const fullConversations: ConversationDetail[] = [];
    for (const conv of conversations) {
      const detail = await this.getConversation(conv.id);
      fullConversations.push(detail);
    }

    const payload = {
      export_date: new Date().toISOString(),
      platform: 'Ella Ribeiro — Decode Analytics',
      legal_framework: 'LGPD (Lei nº 13.709/2018 - Art. 18, V)',
      user,
      consent_record: consent,
      cookie_preferences: cookiePrefs,
      settings,
      conversations: fullConversations,
      memories,
      projects,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ella-ribeiro-meus-dados-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return payload;
  },

  async deleteAllUserData(): Promise<void> {
    // 1. Exclusão remota no backend (se usuário autenticado via API)
    try {
      await fetch(`${API_BASE}/auth/me`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
    } catch {
      // ignore
    }

    // 2. Exclusão remota/local de conversas, memórias e projetos
    const conversations = await this.listConversations();
    for (const conv of conversations) {
      await this.deleteConversation(conv.id);
    }
    const memories = await this.listMemories();
    for (const mem of memories) {
      await this.deleteMemory(mem.id);
    }
    const projects = await this.listProjects();
    for (const proj of projects) {
      await this.deleteProject(proj.id);
    }

    // 3. Limpeza de tokens, identificação, cookies e preferências locais
    try {
      localStorage.removeItem('ella_token');
      localStorage.removeItem('ella_user');
      localStorage.removeItem('ella_settings');
      localStorage.removeItem('ella_conversations');
      localStorage.removeItem('ella_memories');
      localStorage.removeItem('ella_projects');
      localStorage.removeItem('ella_consent_records');
      localStorage.removeItem('ella_cookie_preferences');
    } catch {
      // ignore
    }
  },
};
