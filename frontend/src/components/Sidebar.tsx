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
  Sparkles,
} from 'lucide-react';
import { Conversation, Project } from '../types';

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
  projects: Project[];
  activeProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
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
  projects,
  activeProjectId,
  onSelectProject,
  searchQuery,
  setSearchQuery,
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

  return (
    <aside className="w-80 h-full bg-[#0f1422] border-r border-slate-800 flex flex-col select-none text-slate-300">
      {/* Cabeçalho da Aplicação: Identidade ELLA RIBEIRO & Decode Analytics */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-500 shadow-lg shadow-brand-500/20">
            <img src="/logo.svg" alt="Ella Ribeiro Logo" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-semibold text-white tracking-wide text-base flex items-center gap-1.5">
              ELLA RIBEIRO
            </h1>
            <p className="text-[11px] uppercase tracking-wider text-brand-400 font-medium">
              Decode Analytics
            </p>
          </div>
        </div>
      </div>

      {/* Botão Nova Conversa */}
      <div className="p-3">
        <button
          onClick={onNewConversation}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-medium text-sm shadow-md shadow-brand-900/30 transition-all duration-200 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>Nova conversa</span>
        </button>
      </div>

      {/* Barra de Pesquisa */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Pesquisar conversas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-900/70 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition"
          />
        </div>
      </div>

      {/* Projeto Ativo / Seletor de Contexto de Projeto */}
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

      {/* Lista de Histórico de Conversas */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">
          Histórico
        </div>

        {conversations.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 px-4">
            Nenhuma conversa encontrada. Comece uma nova!
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isEditing = editingId === conv.id;

            return (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`group relative flex items-center justify-between p-2.5 rounded-lg text-xs cursor-pointer transition-all ${
                  isActive
                    ? 'bg-brand-950/60 text-white border border-brand-800/50'
                    : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden flex-1 mr-2">
                  <MessageSquare
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-brand-400' : 'text-slate-500'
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

                {/* Ações (Renomear / Excluir) */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {isEditing ? (
                    <>
                      <button
                        onClick={(e) => handleConfirmRename(conv.id, e)}
                        className="p-1 hover:text-green-400 rounded transition"
                        title="Salvar"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={handleCancelRename}
                        className="p-1 hover:text-red-400 rounded transition"
                        title="Cancelar"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => handleStartRename(conv, e)}
                        className="p-1 hover:text-slate-200 rounded transition"
                        title="Renomear conversa"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="p-1 hover:text-red-400 rounded transition"
                        title="Excluir conversa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Rodapé: Memória, Projetos e Configurações */}
      <div className="p-3 border-t border-slate-800/80 bg-[#0c101c] flex flex-col gap-1">
        <button
          onClick={onOpenMemories}
          className="flex items-center gap-2.5 w-full py-2 px-3 rounded-lg hover:bg-slate-900 text-xs text-slate-300 hover:text-white transition"
        >
          <Brain className="w-4 h-4 text-purple-400" />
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
          <span>Configurações & Perfil</span>
        </button>

        <div className="mt-2 pt-2 border-t border-slate-800/50 flex items-center justify-between px-2 text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Ella Online
          </span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};
