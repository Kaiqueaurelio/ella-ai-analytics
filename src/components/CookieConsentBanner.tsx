import React, { useState, useEffect } from 'react';
import { Cookie, Shield, Check, X, SlidersHorizontal, ExternalLink } from 'lucide-react';
import { api } from '../services/api';
import { CookiePreferences } from '../types';

interface CookieConsentBannerProps {
  onOpenPrivacyPolicy: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPrivacyPolicy,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const [marketingAllowed, setMarketingAllowed] = useState(false);

  useEffect(() => {
    const saved = api.getCookiePreferences();
    if (!saved) {
      // Pequeno atraso para entrada suave na tela
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAcceptAll = () => {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics: true,
      marketing: true,
      timestamp: new Date().toISOString(),
      version: '1.0-LGPD',
    };
    api.saveCookiePreferences(prefs);
    setIsVisible(false);
  };

  const handleRejectNonEssential = () => {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics: false,
      marketing: false,
      timestamp: new Date().toISOString(),
      version: '1.0-LGPD',
    };
    api.saveCookiePreferences(prefs);
    setIsVisible(false);
  };

  const handleSavePreferences = () => {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics: analyticsAllowed,
      marketing: marketingAllowed,
      timestamp: new Date().toISOString(),
      version: '1.0-LGPD',
    };
    api.saveCookiePreferences(prefs);
    setIsVisible(false);
    setShowPreferences(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Consentimento de cookies e privacidade LGPD"
      className="fixed bottom-3 sm:bottom-5 left-3 sm:left-6 right-3 sm:right-6 max-w-4xl mx-auto z-[110] max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#121620]/95 backdrop-blur-xl border border-brand-500/30 rounded-2xl p-3 sm:p-5 shadow-2xl shadow-black/60 text-slate-200 animate-in fade-in slide-in-from-bottom-3 duration-300"
    >
      <div className="flex flex-col gap-2 sm:gap-3">
        {/* Linha principal */}
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 items-center justify-center text-brand-300 flex-shrink-0 mt-0.5">
            <Cookie className="w-5 h-5" />
          </div>

          <div className="flex-1 text-xs leading-relaxed">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-white text-sm">Privacidade e Uso de Cookies (LGPD)</span>
              <span className="hidden sm:inline-flex text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.2 rounded-full font-medium">
                Sem rastreadores pré-ativados
              </span>
            </div>
            <p className="text-slate-300">
              <span className="sm:hidden">
                Só o necessário para sua sessão. Opcional, só com sua autorização (LGPD).
              </span>
              <span className="hidden sm:inline">
                Utilizamos cookies estritamente necessários para manter sua sessão segura e preferências operacionais.
                Nenhum dado ou rastreador opcional é ativado antes da sua autorização expressa, em conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018).
              </span>
            </p>
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="text-brand-300 hover:text-brand-200 underline inline-flex items-center gap-1 font-medium text-[11px]"
              >
                Ler Política de Privacidade e Prazos de Retenção
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Painel expansível de preferências granulares */}
        {showPreferences && (
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-3 mt-1 text-xs animate-in fade-in duration-150">
            <div className="font-semibold text-white flex items-center justify-between">
              <span>Personalizar Consentimento Granular</span>
              <span className="text-[11px] text-slate-400 font-normal">Controle total do titular</span>
            </div>

            <div className="space-y-2.5">
              {/* Necessários */}
              <label className="flex items-start justify-between gap-3 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                <div>
                  <div className="font-medium text-white flex items-center gap-1.5">
                    Cookies Estritamente Necessários
                    <span className="text-[9px] bg-brand-500/20 text-brand-300 px-1.5 py-0.5 rounded font-mono">OBRIGATÓRIO</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Indispensáveis para autenticação segura, criptografia de tokens e integridade do app.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={true}
                  disabled
                  className="mt-1 accent-brand-500 cursor-not-allowed"
                />
              </label>

              {/* Analíticos */}
              <label className="flex items-start justify-between gap-3 p-2 rounded-lg bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04]">
                <div>
                  <div className="font-medium text-white">Desempenho e Métricas Anônimas</div>
                  <div className="text-[11px] text-slate-400">
                    Ajuda a identificar lentidão e taxa de erros sem coletar identificação pessoal.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsAllowed}
                  onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-brand-500 cursor-pointer"
                />
              </label>

              {/* Marketing (Consentimento separado) */}
              <label className="flex items-start justify-between gap-3 p-2 rounded-lg bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04]">
                <div>
                  <div className="font-medium text-white flex items-center gap-1.5">
                    Comunicações e Marketing
                    <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-mono">SEPARADO</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Avisos de novas funcionalidades e artigos técnicos (com link de descadastro em 1 clique em todas as mensagens).
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={marketingAllowed}
                  onChange={(e) => setMarketingAllowed(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-brand-500 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleSavePreferences}
                className="px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs transition"
              >
                Salvar Minhas Escolhas
              </button>
            </div>
          </div>
        )}

        {/* Botões de Ação */}
        <div className="grid grid-cols-3 items-center gap-2 pt-2 border-t border-white/5 sm:flex sm:flex-wrap sm:justify-end sm:pt-1">
          <button
            type="button"
            onClick={() => setShowPreferences((prev) => !prev)}
            className="px-2 sm:px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-[11px] sm:text-xs font-medium transition flex items-center justify-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showPreferences ? 'Ocultar Opções' : 'Gerenciar Preferências'}
          </button>

          <button
            type="button"
            onClick={handleRejectNonEssential}
            className="px-2 sm:px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] sm:text-xs font-medium transition"
          >
            Recusar Não Essenciais
          </button>

          <button
            type="button"
            onClick={handleAcceptAll}
            className="px-2 sm:px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-[11px] sm:text-xs font-semibold transition active:scale-[0.99] flex items-center justify-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            Aceitar Todos
          </button>
        </div>
      </div>
    </aside>
  );
};
