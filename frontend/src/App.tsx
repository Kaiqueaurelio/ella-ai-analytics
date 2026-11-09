import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { ProjectsModal } from './components/ProjectsModal';
import { MemoryModal } from './components/MemoryModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { api } from './services/api';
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
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('meta/llama-3.1-70b-instruct');

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [memories, setMemories] = useState<Memory[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [settings, setSettings] = useState<AppSettings>({
    user_name: 'Kaique Aurélio',
    default_model: 'meta/llama-3.1-70b-instruct',
    temperature: 0.7,
    custom_instructions: '',
    theme: 'dark',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');

  // Modais
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMemoriesOpen, setIsMemoriesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Carregamento inicial
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      // Verifica usuário local
      const savedUserStr = localStorage.getItem('ella_user');
      if (savedUserStr) {
        try {
          setCurrentUser(JSON.parse(savedUserStr));
        } catch {
          // ignore
        }
      }

      const [user, convs, mods, projs, mems, sett] = await Promise.all([
        api.getCurrentUser(),
        api.listConversations(),
        api.listModels(),
        api.listProjects(),
        api.listMemories(),
        api.getSettings(),
      ]);

      if (user) {
        setCurrentUser(user);
      } else if (!savedUserStr) {
        // Usuário padrão Kaique Aurélio (Decode Analytics)
        setCurrentUser({
          id: 'user-kaique-decode',
          email: 'kaique@decodeanalytics.com',
          name: 'Kaique Aurélio',
          avatar_url:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
          provider: 'local',
          created_at: new Date().toISOString(),
        });
      }

      setConversations(convs);
      setModels(mods);
      setProjects(projs);
      setMemories(mems);
      setSettings(sett);
      if (sett.default_model) {
        setSelectedModel(sett.default_model);
      }
    } catch (err) {
      console.error('Falha ao carregar dados iniciais:', err);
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

  const handleSendMessage = async (content: string, attachments: AttachmentInfo[]) => {
    if (!content.trim() && attachments.length === 0) return;

    const userTempMsg: Message = {
      id: 'temp-' + Date.now(),
      conversation_id: activeConversationId || '',
      role: 'user',
      content,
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
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0f19] text-slate-100 font-sans">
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
          models={models}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          onQuickPrompt={(prompt) => handleSendMessage(prompt, [])}
          activeProjectName={activeProject?.name}
        />

        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={() => setIsStreaming(false)}
        />
      </main>

      {/* Modais do Sistema */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user) => setCurrentUser(user)}
      />

      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projects}
        onRefreshProjects={async () => {
          const projs = await api.listProjects();
          setProjects(projs);
        }}
      />

      <MemoryModal
        isOpen={isMemoriesOpen}
        onClose={() => setIsMemoriesOpen(false)}
        memories={memories}
        onRefreshMemories={async () => {
          const mems = await api.listMemories();
          setMemories(mems);
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        models={models}
        currentSettings={settings}
        onSettingsUpdated={(newSettings) => {
          setSettings(newSettings);
          if (newSettings.default_model) {
            setSelectedModel(newSettings.default_model);
          }
        }}
      />
    </div>
  );
};
