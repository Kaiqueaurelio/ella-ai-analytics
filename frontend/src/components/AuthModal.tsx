import React, { useState } from 'react';
import { X, Loader2, ShieldCheck, ExternalLink, CheckSquare, Square } from 'lucide-react';
import { lovable } from '../../../src/integrations/lovable';
import { supabase } from '../../../src/integrations/supabase/client';
import { readAccount } from '../services/account';
import { api } from '../services/api';
import type { User } from '../types';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User, token: string) => void;
  onOpenLegal?: (tab: 'privacy' | 'terms') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onOpenLegal,
}) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);

  if (!isOpen) return null;

  async function signIn(provider: 'google' | 'apple') {
    if (!termsAccepted) {
      setError('É obrigatório concordar com os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setLoading(provider);
    setError('');
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (result.redirected) return;

      const user = await readAccount();
      const { data } = await supabase.auth.getSession();
      if (user && data.session) {
        // Guarda o registro auditável do aceite com data, versão e opções
        api.saveConsentRecord({
          user_id: user.id,
          email: user.email,
          terms_accepted: true,
          privacy_accepted: true,
          marketing_opt_in: marketingAccepted,
          terms_version: '1.0-LGPD',
          privacy_version: '1.0-LGPD',
          accepted_at: new Date().toISOString(),
          user_agent: navigator.userAgent,
        });

        onLoginSuccess(user, data.session.access_token);
        onClose();
      }
    } catch {
      setError('Não foi possível entrar. Tente novamente.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div
      className="account-overlay fixed inset-0 z-[125] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <section className="account-dialog relative w-full max-w-md bg-[#121620] border border-white/10 rounded-2xl p-6 sm:p-7 shadow-2xl text-center text-slate-200">
        <button
          type="button"
          className="account-close absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg bg-white/5 transition"
          aria-label="Fechar login"
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-brand-400/40 shadow-xl bg-slate-900 mx-auto mb-3">
          <img
            src={ELLA_AVATAR}
            alt="Ella Ribeiro"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/ella-avatar.png';
            }}
          />
        </div>

        <h2 id="auth-modal-title" className="text-xl font-bold text-white tracking-tight">
          Acesse a Ella Ribeiro
        </h2>
        <p className="text-xs text-brand-300 font-medium mt-0.5 mb-5">
          Decode Analytics — 100% Gratuito & Seguro
        </p>

        {/* Checkboxes de Aceite e Consentimento (LGPD) */}
        <div className="space-y-3 text-left mb-5 p-3.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs leading-relaxed">
          {/* Checkbox Obrigatório: Termos e Privacidade */}
          <label className="flex items-start gap-2.5 cursor-pointer group select-none">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                if (e.target.checked) setError('');
              }}
              className="mt-0.5 w-4 h-4 rounded accent-brand-500 cursor-pointer"
            />
            <span className="text-slate-300">
              Li e concordo com os{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('terms')}
                className="text-brand-300 underline font-medium hover:text-white inline-flex items-center gap-0.5"
              >
                Termos de Uso
              </button>{' '}
              e a{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="text-brand-300 underline font-medium hover:text-white inline-flex items-center gap-0.5"
              >
                Política de Privacidade (LGPD)
              </button>
              . Declaro ser maior de 18 anos ou ter autorização parental.{' '}
              <span className="text-rose-400 font-semibold">*</span>
            </span>
          </label>

          {/* Checkbox Separado: Marketing e Atualizações */}
          <label className="flex items-start gap-2.5 cursor-pointer group select-none pt-2 border-t border-white/5">
            <input
              type="checkbox"
              checked={marketingAccepted}
              onChange={(e) => setMarketingAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-brand-500 cursor-pointer"
            />
            <span className="text-slate-400">
              Aceito receber novidades técnicas e comunicados por e-mail.{' '}
              <span className="text-[11px] text-slate-500 block mt-0.5">
                (Todo e-mail possui link de descadastro em 1 clique).
              </span>
            </span>
          </label>
        </div>

        {/* Botões dos provedores */}
        <div className="space-y-2.5">
          {(['google', 'apple'] as const).map((provider) => (
            <button
              type="button"
              className={`account-provider w-full py-3 px-4 rounded-xl border flex items-center justify-center gap-3 font-medium text-xs sm:text-sm transition duration-150 active:scale-[0.99] ${
                termsAccepted
                  ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white cursor-pointer shadow-md'
                  : 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed'
              }`}
              key={provider}
              disabled={loading !== null || !termsAccepted}
              onClick={() => signIn(provider)}
            >
              {loading === provider ? (
                <Loader2 size={18} className="animate-spin text-brand-300" />
              ) : (
                <ShieldCheck size={18} className={termsAccepted ? 'text-brand-400' : 'text-slate-600'} />
              )}
              Continuar com {provider === 'google' ? 'Google' : 'Apple'}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-xs font-medium text-rose-400 bg-rose-950/30 border border-rose-900/50 p-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div className="mt-5 pt-4 border-t border-white/5 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Decode Analytics Inteligência</span>
          <span className="font-mono text-[10px]">CNPJ 54.321.987/0001-00</span>
        </div>
      </section>
    </div>
  );
};
