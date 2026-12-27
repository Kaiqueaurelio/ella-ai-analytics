import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Gauge } from 'lucide-react';
import { ELLA_MODES, getMode, type EllaModeId } from '../services/modes';

interface ModeSelectorProps {
  selectedMode: EllaModeId;
  onSelectMode: (mode: EllaModeId) => void;
}

/**
 * Seletor de esforço em linguagem humana (Rápido/Equilibrado/Profundo).
 * No celular abre como bottom sheet; no desktop, como menu suspenso.
 * Nunca mostra nome de modelo nem de provedor.
 */
export const ModeSelector: React.FC<ModeSelectorProps> = ({ selectedMode, onSelectMode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = getMode(selectedMode);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="relative inline-block text-left" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="flex min-h-11 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1 text-xs text-slate-200 shadow-sm transition hover:border-white/20 hover:bg-white/[0.08]"
        title="Como a Ella deve responder"
      >
        <Gauge className="h-3.5 w-3.5 text-brand-400" />
        <span className="font-medium">{active.label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Fechar seletor de modo"
            className="fixed inset-0 z-40 bg-black/50 sm:hidden"
            onClick={() => setIsOpen(false)}
          />
          <div
            role="listbox"
            aria-label="Modo de resposta"
            className="fixed inset-x-3 bottom-3 z-50 rounded-3xl border border-white/10 bg-[#141822] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:mt-2 sm:w-80 sm:rounded-2xl sm:pb-2"
          >
            <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Como a Ella responde
            </div>
            <div className="space-y-1">
              {ELLA_MODES.map((mode) => {
                const isSelected = mode.id === selectedMode;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectMode(mode.id);
                      setIsOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-start justify-between rounded-2xl px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'border border-brand-500/40 bg-brand-500/10 text-white'
                        : 'border border-transparent text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="pr-2">
                      <span className="block text-sm font-medium text-white">{mode.label}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-400">
                        {mode.description}
                      </span>
                    </span>
                    {isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
