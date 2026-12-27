import React, { useState } from 'react';
import { X, Brain, Plus, Trash2, ShieldCheck, Sparkles } from 'lucide-react';
import { Memory } from '../types';
import { api } from '../services/api';

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  memories: Memory[];
  onRefreshMemories: () => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({
  isOpen,
  onClose,
  memories,
  onRefreshMemories,
}) => {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('preference');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      await api.createMemory(content.trim(), category);
      setContent('');
      onRefreshMemories();
    } catch (err: any) {
      setError(err.message || 'Falha ao salvar. Tente de novo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteMemory(id);
    onRefreshMemories();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121826] border border-slate-700 rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Memória Personalizada</h2>
              <p className="text-xs text-slate-400">
                Informações e preferências que você autorizou Ella Ribeiro a recordar.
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

        {error && <p role="alert" className="mx-5 mt-4 rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">{error}</p>}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="bg-brand-950/40 border border-brand-800/40 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-brand-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              A Ella respeita sua privacidade: ela nunca inventa lembranças e só utiliza fatos
              explicitamente informados ou salvos aqui.
            </div>
          </div>

          <form onSubmit={handleAddMemory} className="flex gap-2">
            <input
              type="text"
              placeholder="Ex: 'Prefiro exemplos em Rust e TypeScript' ou 'Meu nome é Kaique'..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
              required
            />
            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Lembrar
            </button>
          </form>

          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
              Fatos e Preferências Atuais ({memories.length})
            </h3>
            {memories.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">
                Nenhuma memória cadastrada ainda.
              </div>
            ) : (
              <div className="space-y-2">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between text-xs text-slate-200"
                  >
                    <span>{m.content}</span>
                    <button
                      onClick={() => handleDelete(m.id)}
                      className="text-slate-500 hover:text-red-400 p-1 transition"
                      title="Esquecer memória"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
