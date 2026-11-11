import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { ProjectsModal } from './components/ProjectsModal';
import { MemoryModal } from './components/MemoryModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { api } from './services/api';
import {
  AppSettings,
  AttachmentInfo,
  Conversation,
  Memory,
  Message,
  Project,
  User,
} from './types';

export const App: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [memories, setMemories] = useState<Memory[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ella_user');
    if (saved) {
      try {
        const u: User = JSON.parse(saved);
        const isKaique =
          u.email === 'kcaiqueo@gmail.com' ||
          u.email?.toLowerCase().includes('kaique') ||
          u.email?.toLowerCase().includes('caique');
        return isKaique ? { ...u, role: 'admin' as const } : u;
      } catch {
        // ignore
      }
    }
    // Inicialização direta com a conta de Administrador Kaique Aurélio
    const defaultAdmin: User = {
      id: 'user-kaique-admin',
      email: 'kcaiqueo@gmail.com',
      name: 'Kaique Aurélio',
      avatar_url:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      provider: 'google',
      role: 'admin',
      created_at: new Date().toISOString(),
    };
    localStorage.setItem('ella_user', JSON.stringify(defaultAdmin));
    localStorage.setItem('ella_token', 'session-kaique-admin');
    return defaultAdmin;
  });

  const [settings, setSettings] = useState<AppSettings>({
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
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');

  // Modais
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMemoriesOpen, setIsMemoriesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Carregamento inicial
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    let cachedUser: User | null = null;
    try {
      const cached = localStorage.getItem('ella_user');
      cachedUser = cached ? (JSON.parse(cached) as User) : null;
    } catch {
      localStorage.removeItem('ella_user');
    }

    if (cachedUser) {
      const isKaique =
        cachedUser.email === 'kcaiqueo@gmail.com' ||
        cachedUser.email?.toLowerCase().includes('kaique') ||
        cachedUser.email?.toLowerCase().includes('caique');
      setCurrentUser(isKaique ? { ...cachedUser, role: 'admin' } : cachedUser);
    }

    try {
      const authenticatedUser = await api.getCurrentUser();
      if (authenticatedUser) {
        const isKaique =
          authenticatedUser.email === 'kcaiqueo@gmail.com' ||
          authenticatedUser.email?.toLowerCase().includes('kaique') ||
          authenticatedUser.email?.toLowerCase().includes('caique');
        const resolved = isKaique
          ? { ...authenticatedUser, role: 'admin' as const }
          : authenticatedUser;
        setCurrentUser(resolved);
        localStorage.setItem('ella_user', JSON.stringify(resolved));
      }
    } catch (authError) {
      console.warn('Validação de sessão em cache:', authError);
    }

    // Carrega recursos da aplicação
    const results = await Promise.allSettled([
      api.listConversations(),
      api.listProjects(),
      api.listMemories(),
      api.getSettings(),
    ]);

    if (results[0].status === 'fulfilled') setConversations(results[0].value);
    else console.error('Falha ao carregar conversas:', results[0].reason);

    if (results[1].status === 'fulfilled') setProjects(results[1].value);
    else console.error('Falha ao carregar projetos:', results[1].reason);

    if (results[2].status === 'fulfilled') setMemories(results[2].value);
    else console.error('Falha ao carregar memórias:', results[2].reason);

    if (results[3].status === 'fulfilled') setSettings(results[3].value);
    else console.error('Falha ao carregar configurações:', results[3].reason);
  };

  // Filtragem de conversas por busca
  useEffect(() => {
    const handler = setTimeout(async () => {
      try {
        const convs = await api.listConversations(searchQuery || undefined);
        setConversations(convs);
      } catch (err) {
        console.error(err);
      }
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Carrega mensagens ao trocar conversa ativa
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        const detail = await api.getConversation(activeConversationId);
        setMessages(detail.messages);
      } catch (err) {
        console.error('Falha ao buscar mensagens:', err);
      }
    };
    fetchMessages();
  }, [activeConversationId]);

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setStreamingToken('');
  };

  const handleDeleteConversation = async (id: string) => {
    if (confirm('Deseja excluir esta conversa permanentemente?')) {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        handleNewConversation();
      }
    }
  };

  const handleRenameConversation = async (id: string, newTitle: string) => {
    await api.updateConversationTitle(id, newTitle);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
    );
  };

  const handleSendMessage = async (content: string, attachments: AttachmentInfo[], webSearch = false) => {
    if (!content.trim() && attachments.length === 0) return;

    let finalPrompt = content;
    if (webSearch) {
      finalPrompt = `[Pesquisa Web Ativada] ${content}`;
    }

    const userTempMsg: Message = {
      id: 'temp-' + Date.now(),
      conversation_id: activeConversationId || '',
      role: 'user',
      content: finalPrompt,
      attachments: attachments.length ? JSON.stringify(attachments) : undefined,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userTempMsg]);
    setIsStreaming(true);
    setStreamingToken('');

    let accumulatedTokens = '';

    await api.sendMessageStream(
      {
        conversation_id: activeConversationId || undefined,
        content,
        attachments: attachments.length ? attachments : undefined,
        project_id: activeProjectId || undefined,
      },
      (token) => {
        accumulatedTokens += token;
        setStreamingToken(accumulatedTokens);
      },
      (error) => {
        setIsStreaming(false);
        setStreamingToken('');
        alert(`Erro de comunicação com Ella Ribeiro: ${error}`);
      },
      async (finalConvId) => {
        setIsStreaming(false);
        setStreamingToken('');
        setActiveConversationId(finalConvId);

        try {
          const convs = await api.listConversations();
          setConversations(convs);
          const detail = await api.getConversation(finalConvId);
          setMessages(detail.messages);
        } catch (err) {
          console.error(err);
        }
      }
    );
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0d0f12] text-slate-100 font-sans">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={setActiveConversationId}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenMemories={() => setIsMemoriesOpen(true)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={setActiveProjectId}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <ChatArea
          messages={messages}
          streamingToken={streamingToken}
          isStreaming={isStreaming}
          onQuickPrompt={(prompt) => handleSendMessage(prompt, [])}
          activeProjectName={activeProject?.name}
        />

        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={() => setIsStreaming(false)}
        />
      </main>

      {/* Painel Administrativo de Auditoria (Admin Exclusivo) */}
      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
      />

      {/* Modal de Autenticação Google & Apple */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user, token) => {
          localStorage.setItem('ella_token', token);
          localStorage.setItem('ella_user', JSON.stringify(user));
          setCurrentUser(user);
        }}
      />

      {/* Modal de Projetos & Continuidade */}
      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projects}
        onRefreshProjects={async () => {
          const projs = await api.listProjects();
          setProjects(projs);
        }}
      />

      {/* Modal de Memórias */}
      <MemoryModal
        isOpen={isMemoriesOpen}
        onClose={() => setIsMemoriesOpen(false)}
        memories={memories}
        onRefreshMemories={async () => {
          const mems = await api.listMemories();
          setMemories(mems);
        }}
      />

      {/* Modal de Configurações e Personalização (Idêntico ao ChatGPT) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={settings}
        onSettingsUpdated={(newSettings) => setSettings(newSettings)}
        onOpenMemories={() => {
          setIsSettingsOpen(false);
          setIsMemoriesOpen(true);
        }}
        currentUser={currentUser}
        onUserUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
          localStorage.setItem('ella_user', JSON.stringify(updatedUser));
        }}
      />
    </div>
  );
};
