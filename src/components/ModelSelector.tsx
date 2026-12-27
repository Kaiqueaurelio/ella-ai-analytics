import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Sparkles, Check } from 'lucide-react';
import { ModelInfo } from '../types';

interface ModelSelectorProps {
  models: ModelInfo[];
  selectedModel: string;
  onSelectModel: (id: string) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models,
  selectedModel,
  onSelectModel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const activeModel = models.find((m) => m.id === selectedModel) || models[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-10 items-center gap-1.5 py-1 px-2.5 sm:px-3 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/20 text-xs text-slate-200 transition shadow-sm"
        title="Alterar modelo de inteligência"
      >
        <Sparkles className="w-3.5 h-3.5 text-brand-400" />
        <span className="font-medium text-xs truncate max-w-[120px] sm:max-w-none">
          {activeModel ? activeModel.name.replace(/\s*\([^)]*\)/, '') : 'Modelo'}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 max-w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-[#141822] border border-white/10 shadow-2xl p-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-white/[0.06] flex items-center justify-between">
            <span>Modelos de Inteligência</span>
            <span className="text-[10px] text-brand-400 font-mono">Decode Analytics</span>
          </div>
          <div className="mt-1 space-y-1">
            {models.map((model) => {
              const isSelected = model.id === selectedModel;
              return (
                <button
                  key={model.id}
                  onClick={() => {
                    onSelectModel(model.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl transition flex items-start justify-between ${
                    isSelected
                      ? 'bg-brand-500/15 text-white border border-brand-500/30'
                      : 'hover:bg-white/[0.05] text-slate-300'
                  }`}
                >
                  <div className="flex-1 pr-2">
                    <div className="flex items-center gap-1.5 font-medium text-xs text-white">
                      {model.name}
                      {model.is_default && (
                        <span className="text-[10px] bg-brand-500/20 text-brand-300 px-1.5 py-0.2 rounded-full font-normal">
                          Padrão
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {model.description}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
