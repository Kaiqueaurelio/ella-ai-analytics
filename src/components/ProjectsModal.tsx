import React, { useState } from 'react';
import { X, FolderPlus, Trash2, Code, Layers, Sparkles } from 'lucide-react';
import { Project } from '../types';
import { api } from '../services/api';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onRefreshProjects: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  projects,
  onRefreshProjects,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [techStack, setTechStack] = useState('');
  const [state, setState] = useState('Em desenvolvimento');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await api.createProject({
        name: name.trim(),
        description: description.trim(),
        tech_stack: techStack.trim() || 'Geral',
        state,
      });
      setName('');
      setDescription('');
      setTechStack('');
      onRefreshProjects();
    } catch (err: any) {
      setError(err.message || 'Falha ao salvar. Tente de novo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadPineappleExample = () => {
    setName('Pineapple Note');
    setDescription('Aplicativo de notas para iPhone com sincronização inteligente');
    setTechStack('SwiftUI, Swift, iOS');
    setState('Em desenvolvimento');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este projeto?')) {
      await api.deleteProject(id);
      onRefreshProjects();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121826] border border-slate-700 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Cabeçalho */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Projetos & Continuidade</h2>
              <p className="text-xs text-slate-400">
                Ella Ribeiro mantém o contexto e decisões dos seus projetos ao longo das conversas.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Formulário Novo Projeto */}
          <form onSubmit={handleCreateProject} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-1.5">
                <FolderPlus className="w-4 h-4 text-brand-400" />
                Cadastrar Novo Projeto
              </span>
              <button
                type="button"
                onClick={handleLoadPineappleExample}
                className="text-[11px] text-brand-400 hover:text-brand-300 transition flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Carregar Exemplo (Pineapple Note)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Nome do Projeto</label>
                <input
                  type="text"
                  placeholder="Ex: Pineapple Note"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tecnologias (Tech Stack)</label>
                <input
                  type="text"
                  placeholder="Ex: Rust, Axum, React, SwiftUI..."
                  value={techStack}
                  onChange={(e) => setTechStack(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Objetivo / Descrição</label>
              <textarea
                rows={2}
                placeholder="Qual é a finalidade principal e o que já foi decidido?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="w-48">
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="Em planejamento">Em planejamento</option>
                  <option value="Em desenvolvimento">Em desenvolvimento</option>
                  <option value="Em revisão">Em revisão</option>
                  <option value="Concluído">Concluído</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="py-1.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-medium transition disabled:opacity-50"
              >
                Salvar Projeto
              </button>
            </div>
          </form>

          {/* Lista de Projetos Existentes */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Projetos Registrados ({projects.length})
            </h3>

            {projects.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                Nenhum projeto registrado ainda. Crie um para Ella manter a continuidade!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-white">{proj.name}</span>
                        <span className="text-[10px] bg-brand-500/20 text-brand-300 px-2 py-0.5 rounded-full font-mono">
                          {proj.tech_stack}
                        </span>
                        <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                          {proj.state}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{proj.description}</p>
                    </div>

                    <button
                      onClick={() => handleDelete(proj.id)}
                      className="p-1.5 text-slate-500 hover:text-red-400 transition"
                      title="Excluir projeto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
