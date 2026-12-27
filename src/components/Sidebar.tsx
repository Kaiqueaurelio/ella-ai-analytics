import React, { useState } from 'react';
import {
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Edit2,
  Check,
  X,
  Settings,
  Brain,
  FolderGit2,
  LogIn,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { Conversation, Project, User } from '../types';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onOpenSettings: () => void;
  onOpenMemories: () => void;
  onOpenProjects: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  currentUser: User | null;
  accountLoading?: boolean;
  onLogout: () => void;
  projects: Project[];
  activeProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
  onOpenLegal?: (tab?: 'privacy' | 'terms' | 'consumer' | 'licenses') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onOpenSettings,
  onOpenMemories,
  onOpenProjects,
  onOpenAdmin,
  onOpenAuth,
  currentUser,
  accountLoading,
  onLogout,
  projects,
  activeProjectId,
  onSelectProject,
  searchQuery,
  setSearchQuery,
  isOpen = false,
  onClose,
  onOpenLegal,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const handleStartRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const handleConfirmRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const isAdmin = currentUser?.role === 'admin';

  // Agrupamento temporal de conversas (Hoje, Ontem, Últimos 7 dias)
  const getGroupedConversations = () => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? conversations.filter((c) => c.title.toLowerCase().includes(query))
      : conversations;

    if (query) {
      return [{ label: 'Resultados da Pesquisa', items: filtered }];
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const last7DaysStart = todayStart - 7 * 86400000;
    const last30DaysStart = todayStart - 30 * 86400000;

    const groups: { label: string; items: Conversation[] }[] = [
      { label: 'Hoje', items: [] },
      { label: 'Ontem', items: [] },
      { label: 'Últimos 7 dias', items: [] },
      { label: 'Últimos 30 dias', items: [] },
      { label: 'Anteriores', items: [] },
    ];

    filtered.forEach((conv) => {
      const dateVal = conv.updated_at || conv.created_at;
      const t = dateVal ? new Date(dateVal).getTime() : NaN;
      if (isNaN(t) || t >= todayStart) {
        groups[0].items.push(conv);
      } else if (t >= yesterdayStart) {
        groups[1].items.push(conv);
      } else if (t >= last7DaysStart) {
        groups[2].items.push(conv);
      } else if (t >= last30DaysStart) {
        groups[3].items.push(conv);
      } else {
        groups[4].items.push(conv);
      }
    });

    return groups.filter((g) => g.items.length > 0);
  };

  const grouped = getGroupedConversations();

  return (
    <aside className={"ella-sidebar w-72 shrink-0 h-full bg-[#101319] border-r border-white/[0.06] flex flex-col select-none text-slate-300 " + (isOpen ? "is-open" : "")}>
      {/* Cabeçalho */}
      <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative w-10 h-10 rounded-full overflow-hidden border border-white/15 shadow-md bg-slate-900 flex-shrink-0">
            <img
              src={ELLA_AVATAR}
              alt="Ella Ribeiro"
              className="block w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/ella-avatar-humano.png';
              }}
            />
          </div>
          <div>
            <h1 className="font-semibold text-white tracking-tight text-sm flex items-center gap-1">
              ELLA RIBEIRO
            </h1>
            <p className="text-[10px] tracking-wider text-slate-400 font-medium">
              Decode Analytics
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="ella-sidebar-close" aria-label="Fechar menu"><X className="w-5 h-5" /></button>
      </div>

      {/* Botão Nova Conversa Minimalista estilo GPT */}
      <div className="p-3">
        <button
          onClick={() => { onNewConversation(); onClose?.(); }}
          className="w-full flex items-center justify-between py-2.5 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white font-medium text-xs transition duration-150 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-300" />
            Nova conversa
          </span>
          <span className="text-[10px] text-slate-400 font-mono border border-white/10 px-1.5 py-0.5 rounded">
            Ctrl K
          </span>
        </button>
      </div>

      {/* Barra de Pesquisa */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar conversas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-900/70 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition"
          />
        </div>
      </div>

      {/* Contexto de Projeto */}
      <div className="px-3 py-1.5 border-b border-slate-800/60">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mb-1.5 px-1">
          <span className="flex items-center gap-1">
            <FolderGit2 className="w-3.5 h-3.5 text-brand-400" />
            Contexto de Projeto
          </span>
          <button
            onClick={onOpenProjects}
            className="text-brand-400 hover:text-brand-300 text-[11px] transition"
          >
            Gerenciar
          </button>
        </div>
        <select
          value={activeProjectId || ''}
          onChange={(e) => onSelectProject(e.target.value ? e.target.value : null)}
          className="w-full py-1.5 px-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-brand-500"
        >
          <option value="">Nenhum (Conversa Geral)</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              📁 {p.name} ({p.tech_stack})
            </option>
          ))}
        </select>
      </div>

      {/* Histórico agrupado por data */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
        {conversations.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 px-4">
            Nenhuma conversa encontrada. Comece uma nova!
          </div>
        ) : grouped.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 px-4">
            Nenhuma conversa coincide com a busca.
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2.5 py-1">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onClose?.();
                    }}
                    className={`group relative flex min-h-11 items-center justify-between p-2 rounded-xl text-[13px] cursor-pointer transition-all ${
                      isActive
                        ? 'bg-brand-500/15 text-white border border-brand-500/30 shadow-sm'
                        : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden flex-1 mr-2 min-w-0">
                      <MessageSquare
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          isActive ? 'text-brand-400' : 'text-slate-400'
                        }`}
                      />
                      {isEditing ? (
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className="bg-slate-950 border border-brand-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none flex-1"
                          autoFocus
                        />
                      ) : (
                        <span className="truncate">{conv.title}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex-shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            onClick={(e) => handleConfirmRename(conv.id, e)}
                            className="p-2 md:p-1 hover:text-green-400 rounded transition"
                            title="Salvar"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={handleCancelRename}
                            className="p-2 md:p-1 hover:text-red-400 rounded transition"
                            title="Cancelar"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={(e) => handleStartRename(conv, e)}
                            className="p-2 md:p-1 hover:text-slate-200 rounded transition"
                            title="Renomear conversa"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteConversation(conv.id);
                            }}
                            className="p-2 md:p-1 hover:text-red-400 rounded transition"
                            title="Excluir conversa"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Rodapé: Ações, Painel Admin e Perfil */}
      <div className="p-3 border-t border-slate-800/80 bg-[#0c101c] flex flex-col gap-1">
        {/* Botão de Painel de Administração de Auditoria (Exclusivo para Kaique / Admin) */}
        {isAdmin && (
          <button
            onClick={onOpenAdmin}
            className="flex items-center gap-2.5 w-full py-2 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-xs text-amber-300 border border-amber-500/30 font-medium transition"
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Auditoria & Moderação (Admin)</span>
          </button>
        )}

        <button
          onClick={onOpenMemories}
          className="flex items-center gap-2.5 w-full py-2 px-3 rounded-lg hover:bg-slate-900 text-xs text-slate-300 hover:text-white transition"
        >
          <Brain className="w-4 h-4 text-brand-300" />
          <span>Memória personalizada</span>
        </button>

        <button
          onClick={onOpenProjects}
          className="flex items-center gap-2.5 w-full py-2 px-3 rounded-lg hover:bg-slate-900 text-xs text-slate-300 hover:text-white transition"
        >
          <FolderGit2 className="w-4 h-4 text-indigo-400" />
          <span>Projetos & Continuidade</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="flex items-center gap-2.5 w-full py-2 px-3 rounded-lg hover:bg-slate-900 text-xs text-slate-300 hover:text-white transition"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>Configurações & Ajustes</span>
        </button>

        {/* Card de Usuário / Login Google & Apple */}
        <div className="mt-2 pt-2 border-t border-slate-800/60">
          {accountLoading ? <span>Carregando conta…</span> : currentUser ? (
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="flex items-center gap-2.5 overflow-hidden">
                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover border border-brand-500/40"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold">
                    {(currentUser.name || 'K').charAt(0)}
                  </div>
                )}
                <div className="truncate">
                  <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                    {currentUser.name || 'Kaique Aurélio'}
                    {isAdmin && (
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 py-0.2 rounded font-bold">
                        ADMIN
                      </span>
                    )}
                    {currentUser.plan === 'pro' && (
                      <span className="text-[9px] bg-brand-500/20 text-brand-300 border border-brand-500/30 px-1 py-0.2 rounded font-bold">
                        PRO
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {currentUser.email || 'kcaiqueo@gmail.com'}
                  </div>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg transition"
                title="Sair da conta"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-brand-500/40 text-xs text-brand-300 font-medium transition"
            >
              <LogIn className="w-3.5 h-3.5 text-brand-400" />
              <span>Entrar com Google ou Apple</span>
            </button>
          )}
        </div>

        {/* Rodapé Institucional de Transparência (CDC & LGPD) */}
        <div className="mt-2 pt-2 border-t border-white/[0.04] px-1 text-[10px] text-slate-400 leading-tight space-y-1">
          <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
            <span>Decode Analytics</span>
            <span>decoanalytics@outlook.com.br</span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <button
              type="button"
              onClick={() => onOpenLegal?.('privacy')}
              className="hover:text-brand-300 transition underline underline-offset-2"
            >
              Privacidade (LGPD)
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => onOpenLegal?.('terms')}
              className="hover:text-brand-300 transition underline underline-offset-2"
            >
              Termos de Uso
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => onOpenLegal?.('consumer')}
              className="hover:text-brand-300 transition underline underline-offset-2"
            >
              SAC & CDC
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
