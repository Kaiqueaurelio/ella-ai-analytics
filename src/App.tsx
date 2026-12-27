import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { AuthModal } from './components/AuthModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { api, DEFAULT_MODELS, DEFAULT_SETTINGS } from './services/api';
import { setVoice, ELLA_VOICES, type EllaVoice } from './services/voice';
import { ELLA_AVATAR } from './assets/ellaAvatar';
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


const VoiceMode = lazy(() => import('./components/VoiceMode').then((m) => ({ default: m.VoiceMode })));
const ProjectsModal = lazy(() => import('./components/ProjectsModal').then((m) => ({ default: m.ProjectsModal })));
const MemoryModal = lazy(() => import('./components/MemoryModal').then((m) => ({ default: m.MemoryModal })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const AdminDashboardModal = lazy(() => import('./components/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal })));
const LegalModal = lazy(() => import('./components/LegalModal').then((m) => ({ default: m.LegalModal })));

type LegalTab = 'privacy' | 'terms' | 'consumer' | 'licenses';

interface LastTurn {
  content: string;
  attachments: AttachmentInfo[];
  conversationId: string;
  clientTurnId: string;
  regenerate: boolean;
}

function createClientId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `turn-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export const App: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');
  const [chatError, setChatError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [serverWaking, setServerWaking] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>(DEFAULT_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODELS[0].id);

  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMemoriesOpen, setIsMemoriesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTab>('privacy');

  const stopStreamRef = useRef<(() => void) | null>(null);
  const lastTurnRef = useRef<LastTurn | null>(null);

  const handleOpenLegal = (tab?: LegalTab) => {
    setLegalInitialTab(tab || 'privacy');
    setIsLegalOpen(true);
  };

  const loadUserData = useCallback(async () => {
    const [convs, projs, mems, userSettings, modelList] = await Promise.all([
      api.listConversations(),
      api.listProjects(),
      api.listMemories(),
      api.getSettings(),
      api.getModels().catch(() => DEFAULT_MODELS),
    ]);
    setConversations(convs);
    setProjects(projs);
    setMemories(mems);
    setSettings(userSettings);
    setModels(modelList);
    setSelectedModel((prev) =>
      modelList.some((m) => m.id === prev)
        ? prev
        : modelList.find((m) => m.id === userSettings.default_model)?.id || modelList[0].id,
    );
    if (userSettings.voice_name && ELLA_VOICES.includes(userSettings.voice_name as EllaVoice)) {
      setVoice(userSettings.voice_name as EllaVoice);
    }
  }, []);

  // Sessão restaurada do servidor; servidor gratuito pode estar acordando.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const wakingTimer = setTimeout(() => !cancelled && setServerWaking(true), 4000);
      try {
        const user = await api.getCurrentUser();
        if (cancelled) return;
        setCurrentUser(user);
        if (user) await loadUserData();
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Não consegui falar com o servidor. Tente recarregar.',
          );
        }
      } finally {
        clearTimeout(wakingTimer);
        if (!cancelled) {
          setServerWaking(false);
          setAccountLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadUserData]);

  // Busca no servidor (com debounce), só logado.
  useEffect(() => {
    if (!currentUser) return;
    const handler = setTimeout(() => {
      api
        .listConversations(searchQuery || undefined)
        .then(setConversations)
        .catch(() => {});
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery, currentUser]);

  useEffect(() => {
    if (!activeConversationId || !currentUser) {
      if (!activeConversationId) setMessages([]);
      return;
    }
    let cancelled = false;
    api
      .getConversation(activeConversationId)
      .then((detail) => {
        if (!cancelled) setMessages(detail.messages);
      })
      .catch((err) => {
        if (!cancelled) setChatError(err instanceof Error ? err.message : 'Falha ao abrir a conversa.');
      });
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, currentUser]);

  const handleNewConversation = useCallback(() => {
    lastTurnRef.current = null;
    stopStreamRef.current?.();
    setIsStreaming(false);
    setStreamingToken('');
    setChatError('');
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewConversation();
        document.querySelector<HTMLTextAreaElement>('.ella-chat-textarea')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleNewConversation]);

  const refreshConversation = async (convId: string) => {
    const [convs, detail] = await Promise.all([
      api.listConversations(),
      api.getConversation(convId),
    ]);
    setConversations(convs);
    setMessages(detail.messages);
  };

  const handleSendMessage = useCallback(
    (
      content: string,
      attachments: AttachmentInfo[],
      regenerate = false,
      retry?: { conversationId: string; clientTurnId: string },
    ) => {
      if (!currentUser) {
        setIsAuthOpen(true);
        return;
      }
      if ((!content.trim() && attachments.length === 0) || isStreaming) return;
      // IDs gerados aqui e reusados no "tentar de novo": se a conexão cair
      // depois de o servidor salvar, a repetição não duplica turno/conversa.
      const conversationId = retry?.conversationId || activeConversationId || createClientId();
      const clientTurnId = retry?.clientTurnId || createClientId();
      lastTurnRef.current = { content, attachments, conversationId, clientTurnId, regenerate };
      setChatError('');
      if (!regenerate && !retry) {
        setMessages((prev) => [
          ...prev,
          {
            id: `temp-${clientTurnId}`,
            conversation_id: conversationId,
            role: 'user',
            content,
            attachments: attachments.length ? JSON.stringify(attachments) : undefined,
            created_at: new Date().toISOString(),
            client_turn_id: clientTurnId,
          },
        ]);
      } else {
        // Tira a última resposta da tela; o servidor faz o mesmo no histórico.
        setMessages((prev) => {
          const copy = [...prev];
          for (let i = copy.length - 1; i >= 0; i--) {
            if (copy[i].role === 'assistant') {
              copy.splice(i, 1);
              break;
            }
          }
          return copy;
        });
      }
      setIsStreaming(true);
      setStreamingToken('');
      let accumulated = '';

      stopStreamRef.current = api.sendMessageStream(
        {
          conversation_id: conversationId,
          content,
          model: selectedModel,
          attachments: attachments.length ? attachments : undefined,
          project_id: activeProjectId || undefined,
          regenerate,
          client_turn_id: clientTurnId,
        },
        (token) => {
          accumulated += token;
          setStreamingToken(accumulated);
        },
        (error, convId) => {
          setIsStreaming(false);
          setStreamingToken('');
          setChatError(error);
          if (convId) {
            if (lastTurnRef.current?.clientTurnId === clientTurnId) {
              lastTurnRef.current = { ...lastTurnRef.current, conversationId: convId };
            }
            setActiveConversationId(convId);
            refreshConversation(convId).catch(() => {});
          }
          if (error.includes('login') || error.includes('Sessão')) {
            setCurrentUser(null);
          }
        },
        (finalConvId) => {
          lastTurnRef.current = null;
          setIsStreaming(false);
          setStreamingToken('');
          setActiveConversationId(finalConvId);
          refreshConversation(finalConvId).catch((err) =>
            setChatError(err instanceof Error ? err.message : 'Falha ao atualizar a conversa.'),
          );
        },
      );
    },
    [currentUser, isStreaming, activeConversationId, selectedModel, activeProjectId],
  );

  const handleStopStreaming = () => {
    stopStreamRef.current?.();
    setIsStreaming(false);
    if (streamingToken) {
      setMessages((prev) => [
        ...prev,
        {
          id: `partial-${Date.now()}`,
          conversation_id: activeConversationId || '',
          role: 'assistant',
          content: streamingToken,
          created_at: new Date().toISOString(),
        },
      ]);
    }
    setStreamingToken('');
  };

  const handleRegenerateLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser || isStreaming) return;
    let atts: AttachmentInfo[] = [];
    if (lastUser.attachments) {
      try {
        atts = JSON.parse(lastUser.attachments);
      } catch {}
    }
    handleSendMessage(lastUser.content, atts, true);
  };

  const handleRetry = () => {
    const last = lastTurnRef.current;
    if (!last) return;
    setChatError('');
    // Mesma conversa, mesmo turno e mesmo modo: o servidor deduplica.
    handleSendMessage(last.content, last.attachments, last.regenerate, {
      conversationId: last.conversationId,
      clientTurnId: last.clientTurnId,
    });
  };

  const handleDeleteConversation = async (id: string) => {
    if (!confirm('Excluir esta conversa permanentemente?')) return;
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) handleNewConversation();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Falha ao excluir a conversa.');
    }
  };

  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      await api.updateConversationTitle(id, newTitle);
      setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c)));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Falha ao renomear a conversa.');
    }
  };

  const handleLogout = async () => {
    lastTurnRef.current = null;
    stopStreamRef.current?.();
    await api.logout().catch(() => {});
    setCurrentUser(null);
    setConversations([]);
    setMessages([]);
    setProjects([]);
    setMemories([]);
    setActiveConversationId(null);
    setIsSettingsOpen(false);
  };

  const handleLoginSuccess = async (user: User) => {
    setCurrentUser(user);
    setLoadError('');
    try {
      await loadUserData();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar seus dados.');
    }
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  if (accountLoading) {
    return (
      <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-[#0d0f12] text-slate-200">
        <img src={ELLA_AVATAR} alt="Ella Ribeiro" className="h-20 w-20 rounded-full object-cover border border-white/15" />
        <p className="text-sm text-slate-400">
          {serverWaking ? 'Acordando o servidor da Ella… pode levar até um minuto.' : 'Carregando…'}
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-5 bg-[#0d0f12] px-6 text-center text-slate-200">
        <img src={ELLA_AVATAR} alt="Ella Ribeiro" className="h-24 w-24 rounded-full object-cover border-2 border-brand-400/40 shadow-xl" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Ella Ribeiro</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Sua assistente de IA da Decode Analytics, criada por Kaique Aurélio.
            Entre com Google para conversar — seu histórico fica salvo na sua conta.
          </p>
        </div>
        {loadError && (
          <p role="alert" className="max-w-md rounded-2xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            {loadError}
          </p>
        )}
        <button
          type="button"
          onClick={() => setIsAuthOpen(true)}
          className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 active:scale-[0.98]"
        >
          Entrar com Google
        </button>
        <button type="button" onClick={() => handleOpenLegal('privacy')} className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-300">
          Privacidade e termos
        </button>
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onOpenLegal={handleOpenLegal}
          onLoginSuccess={handleLoginSuccess}
        />
        <Suspense fallback={null}>{isLegalOpen && <LegalModal isOpen onClose={() => setIsLegalOpen(false)} initialTab={legalInitialTab} />}</Suspense>
        <CookieConsentBanner onOpenPrivacyPolicy={() => handleOpenLegal('privacy')} />
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#0d0f12] text-slate-100 font-sans">
      {isSidebarOpen && (
        <button type="button" aria-label="Fechar menu" className="ella-mobile-backdrop" onClick={() => setIsSidebarOpen(false)} />
      )}
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => {
          lastTurnRef.current = null;
          setChatError('');
          setActiveConversationId(id);
        }}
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
        {loadError && (
          <div role="alert" className="border-b border-rose-900/60 bg-rose-950/40 px-4 py-2 text-center text-xs text-rose-200">
            {loadError}{' '}
            <button type="button" className="underline font-semibold" onClick={() => loadUserData().then(() => setLoadError('')).catch(() => {})}>
              Tentar de novo
            </button>
          </div>
        )}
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
          userName={settings.user_name || currentUser.name}
          chatError={chatError}
          onRetry={handleRetry}
        />
        <ChatInput
          onSendMessage={(content, attachments) => handleSendMessage(content, attachments)}
          isStreaming={isStreaming}
          onStopStreaming={handleStopStreaming}
          onOpenVoiceMode={() => setIsVoiceOpen(true)}
        />
        <Suspense fallback={null}>
        {isVoiceOpen && <VoiceMode
          open={isVoiceOpen}
          onClose={() => setIsVoiceOpen(false)}
          onSend={(text) => handleSendMessage(text, [])}
          messages={messages}
          isStreaming={isStreaming}
        />}
        </Suspense>
      </main>

      <AdminDashboardModal isOpen={isAdminOpen} onClose={() => setIsAdminOpen(false)} />
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onOpenLegal={handleOpenLegal}
        onLoginSuccess={handleLoginSuccess}
      />
      <Suspense fallback={null}>{isProjectsOpen && <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projects}
        onRefreshProjects={async () => setProjects(await api.listProjects())}
      />}</Suspense>
      <Suspense fallback={null}>{isMemoriesOpen && <MemoryModal
        isOpen={isMemoriesOpen}
        onClose={() => setIsMemoriesOpen(false)}
        memories={memories}
        onRefreshMemories={async () => setMemories(await api.listMemories())}
      />}</Suspense>
      <Suspense fallback={null}>{isSettingsOpen && <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={settings}
        models={models}
        onSettingsUpdated={(newSettings) => {
          setSettings(newSettings);
          setSelectedModel(newSettings.default_model);
        }}
        onOpenMemories={() => {
          setIsSettingsOpen(false);
          setIsMemoriesOpen(true);
        }}
        currentUser={currentUser}
        onLogout={handleLogout}
        onAccountDeleted={handleLogout}
        onOpenLegal={handleOpenLegal}
        onResetCookies={() => {
          localStorage.removeItem('ella_cookie_preferences');
          window.location.reload();
        }}
      />}</Suspense>
      <LegalModal isOpen={isLegalOpen} onClose={() => setIsLegalOpen(false)} initialTab={legalInitialTab} />
      <CookieConsentBanner onOpenPrivacyPolicy={() => handleOpenLegal('privacy')} />
    </div>
  );
};
