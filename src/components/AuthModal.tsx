import React, { useEffect, useRef, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import type { User } from '../types';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  onOpenLegal?: (tab: 'privacy' | 'terms') => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID?.trim();

// O script e o initialize do Google Identity Services são únicos por página:
// reabrir o modal só redesenha o botão, sem inicializar de novo.
let googleScriptPromise: Promise<void> | null = null;
let initializedClientId: string | null = null;
let credentialHandler: ((credential?: string) => void) | null = null;

function loadGoogleIdentity(): Promise<void> {
  if (window.google) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;
  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => {
        googleScriptPromise = null;
        reject(new Error('google-script'));
      },
      { once: true },
    );
    if (!existing) {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
  return googleScriptPromise;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onOpenLegal,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);
  const acceptedRef = useRef(false);
  acceptedRef.current = termsAccepted;
  const marketingRef = useRef(false);
  marketingRef.current = marketingAccepted;

  useEffect(() => {
    if (!isOpen || !GOOGLE_CLIENT_ID) return;
    let cancelled = false;

    const handleCredential = async (credential?: string) => {
      if (!acceptedRef.current) {
        setError('É obrigatório concordar com os Termos de Uso e a Política de Privacidade para continuar.');
        return;
      }
      if (!credential) {
        setError('O Google não retornou a credencial. Tente de novo.');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const { user } = await api.googleLogin(credential);
        api.saveConsentRecord({
          user_id: user.id,
          email: user.email,
          terms_accepted: true,
          privacy_accepted: true,
          marketing_opt_in: marketingRef.current,
          terms_version: '1.0-LGPD',
          privacy_version: '1.0-LGPD',
          accepted_at: new Date().toISOString(),
          user_agent: navigator.userAgent,
        });
        onLoginSuccess(user);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Não foi possível entrar. Tente novamente.');
      } finally {
        setLoading(false);
      }
    };
    credentialHandler = handleCredential;

    (async () => {
      try {
        await loadGoogleIdentity();
      } catch {
        if (!cancelled) {
          setError('Não consegui carregar o login do Google. Verifique a conexão.');
        }
        return;
      }
      if (cancelled || !window.google || !buttonRef.current) return;
      if (initializedClientId !== GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => credentialHandler?.(response.credential),
        });
        initializedClientId = GOOGLE_CLIENT_ID;
      }
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        locale: 'pt-BR',
        width: 320,
      });
    })();

    return () => {
      cancelled = true;
      if (credentialHandler === handleCredential) credentialHandler = null;
    };
  }, [isOpen, onClose, onLoginSuccess]);
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <section className="relative w-full max-w-md bg-[#121620] border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl text-center text-slate-200">
        <button
          type="button"
          className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg bg-white/5 transition"
          aria-label="Fechar login"
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-brand-400/40 shadow-xl bg-slate-900 mx-auto mb-3">
          <img src={ELLA_AVATAR} alt="Ella Ribeiro" className="w-full h-full object-cover" />
        </div>

        <h2 id="auth-modal-title" className="text-xl font-bold text-white tracking-tight">
          Acesse a Ella Ribeiro
        </h2>
        <p className="text-xs text-brand-300 font-medium mt-0.5 mb-5">
          Decode Analytics — gratuito, suas conversas salvas na sua conta
        </p>

        <div className="space-y-3 text-left mb-5 p-3.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs leading-relaxed">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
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
              <button type="button" onClick={() => onOpenLegal?.('terms')} className="text-brand-300 underline font-medium hover:text-white">
                Termos de Uso
              </button>{' '}
              e a{' '}
              <button type="button" onClick={() => onOpenLegal?.('privacy')} className="text-brand-300 underline font-medium hover:text-white">
                Política de Privacidade (LGPD)
              </button>
              . <span className="text-rose-400 font-semibold">*</span>
            </span>
          </label>
          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-2 border-t border-white/5">
            <input
              type="checkbox"
              checked={marketingAccepted}
              onChange={(e) => setMarketingAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-brand-500 cursor-pointer"
            />
            <span className="text-slate-400">Aceito receber novidades da Decode Analytics por e-mail.</span>
          </label>
        </div>

        {GOOGLE_CLIENT_ID ? (
          <div className={`flex justify-center ${termsAccepted ? '' : 'opacity-40 pointer-events-none'}`}>
            <div ref={buttonRef} />
          </div>
        ) : (
          <p className="text-xs text-amber-300 bg-amber-950/30 border border-amber-900/50 p-3 rounded-lg">
            O login com Google ainda não foi configurado neste ambiente.
          </p>
        )}

        {loading && (
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-300">
            <Loader2 size={16} className="animate-spin" /> Entrando…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-xs font-medium text-rose-400 bg-rose-950/30 border border-rose-900/50 p-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div className="mt-5 pt-4 border-t border-white/5 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Decode Analytics</span>
          <span className="font-mono text-[10px]">decoanalytics@outlook.com.br</span>
        </div>
      </section>
    </div>
  );
};
