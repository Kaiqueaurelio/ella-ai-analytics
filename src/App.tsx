import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { VoiceMode } from './components/VoiceMode';
import { ProjectsModal } from './components/ProjectsModal';
import { MemoryModal } from './components/MemoryModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { LegalModal } from './components/LegalModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { api, DEFAULT_MODELS } from './services/api';
import { readAccount } from './services/account';
import { isSupabaseConfigured, supabase } from './integrations/supabase/client';
import {
  AppSettings,
  AttachmentInfo,
  Conversation,
  Memory,
  Message,
  ModelInfo,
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
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);

  const [settings, setSettings] = useState<AppSettings>({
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
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');

  // Modelos de Inteligência Artificial
  const [models, setModels] = useState<ModelInfo[]>(DEFAULT_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>(
    settings.default_model || DEFAULT_MODELS[0].id
  );

  useEffect(() => {
    api
      .getModels()
      .then((m) => {
        if (m && m.length > 0) setModels(m);
      })
      .catch(() => {});
  }, []);

  // Modais
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMemoriesOpen, setIsMemoriesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<'privacy' | 'terms' | 'consumer' | 'licenses'>('privacy');

  const handleOpenLegal = (tab?: 'privacy' | 'terms' | 'consumer' | 'licenses') => {
    setLegalInitialTab(tab || 'privacy');
    setIsLegalOpen(true);
  };

  // Escuta o ciclo completo do Supabase OAuth quando configurado, inclusive a sessão restaurada após redirect.
  useEffect(() => {
    // Timer de segurança: nunca deixa a aplicação travada em carregamento indefinido
    const safetyTimer = setTimeout(() => {
      setAccountLoading(false);
    }, 2500);

    let unsubscribe: (() => void) | undefined;

    if (isSupabaseConfigured) {
      try {
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_OUT') {
            setCurrentUser(null);
            setAccountLoading(false);
            return;
          }
          if (event === 'INITIAL_SESSION' && !session) {
            setCurrentUser(null);
            setAccountLoading(false);
            return;
          }
          if (
            session?.user &&
            ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED'].includes(event)
          ) {
            Promise.resolve()
              .then(() => readAccount())
              .then((user) => {
                setCurrentUser(user);
                if (user) setIsAuthOpen(false);
              })
              .catch((error) => console.error('Falha ao sincronizar a conta autenticada:', error))
              .finally(() => setAccountLoading(false));
          }
        });
        if (data?.subscription) {
          unsubscribe = () => {
            try {
              data.subscription.unsubscribe();
            } catch (unsubErr) {
              console.warn('Erro ao desinscrever auth:', unsubErr);
            }
          };
        }
      } catch (authErr) {
        console.warn('Falha ao iniciar listener de auth:', authErr);
      }
    }

    void loadInitialData();

    return () => {
      clearTimeout(safetyTimer);
      try {
        unsubscribe?.();
      } catch (err) {
        console.warn('Aviso no cleanup de auth:', err);
      }
    };
  }, []);

  const loadInitialData = async () => {
    try {
      const user = await readAccount();
      if (user) setCurrentUser(user);
    } catch (e) {
      console.warn('Aviso ao inicializar conta:', e);
    } finally {
      setAccountLoading(false);
    }

    try {
      const results = await Promise.allSettled([
        api.listConversations(),
        api.listProjects(),
        api.listMemories(),
        api.getSettings(),
      ]);

      if (results[0].status === 'fulfilled') setConversations(results[0].value);
      else console.warn('Falha ao carregar conversas:', results[0].reason);
      if (results[1].status === 'fulfilled') setProjects(results[1].value);
      else console.warn('Falha ao carregar projetos:', results[1].reason);
      if (results[2].status === 'fulfilled') setMemories(results[2].value);
      else console.warn('Falha ao carregar memórias:', results[2].reason);
      if (results[3].status === 'fulfilled') setSettings(results[3].value);
      else console.warn('Falha ao carregar configurações:', results[3].reason);
    } catch (err) {
      console.warn('Erro ao carregar dados iniciais:', err);
    }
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

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Atalho Ctrl+K ou Cmd+K para iniciar nova conversa rapidamente
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewConversation();
        const textarea = document.querySelector('.ella-chat-textarea') as HTMLTextAreaElement | null;
        textarea?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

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

  const handleRegenerateLast = () => {
    if (messages.length === 0 || isStreaming) return;
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) return;
    let atts: AttachmentInfo[] = [];
    if (lastUserMsg.attachments) {
      try {
        atts =
          typeof lastUserMsg.attachments === 'string'
            ? JSON.parse(lastUserMsg.attachments)
            : lastUserMsg.attachments;
      } catch {}
    }
    handleSendMessage(lastUserMsg.content, atts);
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
        model: selectedModel,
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
        console.warn('Erro na transmissão:', error);
        setMessages((prev) => [
          ...prev,
          {
            id: 'error-' + Date.now(),
            conversation_id: activeConversationId || '',
            role: 'assistant',
            content: 'Não consegui concluir a resposta neste momento. Por favor, tente enviar sua mensagem novamente.',
            created_at: new Date().toISOString(),
          },
        ]);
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
    await supabase.auth.signOut();
    localStorage.removeItem('ella_token');
    localStorage.removeItem('ella_user');
    setCurrentUser(null);
    setConversations([]);
    setMessages([]);
    setProjects([]);
    setMemories([]);
    setIsSettingsOpen(false);
    setIsAuthOpen(true);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-[#0d0f12] text-slate-100 font-sans">
      {isSidebarOpen && <button type="button" aria-label="Fechar menu" className="ella-mobile-backdrop" onClick={() => setIsSidebarOpen(false)} />}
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
        accountLoading={accountLoading}
        onLogout={handleLogout}
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={setActiveProjectId}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpenLegal={handleOpenLegal}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <ChatArea
          messages={messages}
          streamingToken={streamingToken}
          isStreaming={isStreaming}
          onQuickPrompt={(prompt) => handleSendMessage(prompt, [])}
          onRegenerateLast={handleRegenerateLast}
          activeProjectName={activeProject?.name}
          onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
          models={models}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
        />

        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={() => setIsStreaming(false)}
          onOpenVoiceMode={() => setIsVoiceOpen(true)}
        />
        <VoiceMode
          open={isVoiceOpen}
          onClose={() => setIsVoiceOpen(false)}
          onSend={(text) => handleSendMessage(text, [])}
          messages={messages}
          isStreaming={isStreaming}
        />
      </main>

      {/* Painel Administrativo de Auditoria (Admin Exclusivo) */}
      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
      />

      {/* Modal de Autenticação Google & Apple com Consentimento Obrigatório e Granular */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onOpenLegal={handleOpenLegal}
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

      {/* Modal de Configurações e Personalização */}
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
        onLogout={handleLogout}
        onUserUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
          localStorage.setItem('ella_user', JSON.stringify(updatedUser));
        }}
        onOpenLegal={handleOpenLegal}
        onResetCookies={() => {
          localStorage.removeItem('ella_cookie_preferences');
          window.location.reload();
        }}
      />

      {/* Central Jurídica, Termos de Uso e Política de Privacidade (LGPD & CDC) */}
      <LegalModal
        isOpen={isLegalOpen}
        onClose={() => setIsLegalOpen(false)}
        initialTab={legalInitialTab}
      />

      {/* Banner de Consentimento de Cookies e Minimização de Dados (LGPD) */}
      <CookieConsentBanner
        onOpenPrivacyPolicy={() => handleOpenLegal('privacy')}
      />
    </div>
  );
};
