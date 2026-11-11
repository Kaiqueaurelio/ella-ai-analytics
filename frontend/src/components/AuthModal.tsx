import React, { useState } from 'react';
import { X, Shield, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);

  if (!isOpen) return null;

  const handleSocialLogin = async (
    provider: 'google' | 'apple' | 'demo' | 'custom',
    emailParam?: string,
    nameParam?: string
  ) => {
    setIsLoading(provider);
    try {
      const email = emailParam || 'kcaiqueo@gmail.com';
      const name = nameParam || 'Kaique Aurélio';

      const payload = {
        provider,
        email,
        name,
        avatar_url:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      };

      const res = await api.socialLogin(payload);
      localStorage.setItem('ella_token', res.token);
      localStorage.setItem('ella_user', JSON.stringify(res.user));
      onLoginSuccess(res.user, res.token);
      onClose();
    } catch (err: any) {
      alert(`Falha no login: ${err.message}`);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#121826] border border-slate-700/80 rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Detalhe de fundo de luz suave */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-brand-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-700 to-indigo-600 p-3 shadow-lg shadow-brand-500/20 mb-3">
            <img src="/logo.svg" alt="Ella Ribeiro" className="w-full h-full" />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Acesse a Ella Ribeiro
          </h2>
          <p className="text-xs text-brand-300 font-medium mt-0.5">
            Decode Analytics — Inteligência Artificial Pessoal
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Faça login para sincronizar suas conversas, memórias personalizadas e contexto de projetos.
          </p>
        </div>

        {/* Botões Oficiais de Autenticação */}
        <div className="space-y-3">
          {/* Botão Google */}
          <button
            onClick={() => handleSocialLogin('google')}
            disabled={!!isLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-medium text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {isLoading === 'google' ? (
              <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>Continuar com o Google</span>
          </button>

          {/* Botão Apple */}
          <button
            onClick={() => handleSocialLogin('apple')}
            disabled={!!isLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-black hover:bg-slate-900 border border-slate-700 text-white font-medium text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {isLoading === 'apple' ? (
              <Loader2 className="w-5 h-5 animate-spin text-white" />
            ) : (
              <svg className="w-5 h-5 fill-current" viewBox="0 0 170 170">
                <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.67-7.81-11.96-14.34-6.3-9.56-11.33-20.53-15.09-32.91-3.76-12.38-5.64-24.23-5.64-35.55 0-14.34 3.59-26.4 10.77-36.19 7.18-9.78 16.3-14.74 27.36-14.88 4.35 0 9.29 1.13 14.82 3.39 5.53 2.26 9.49 3.44 11.88 3.53 2.18 0 6.32-1.26 12.42-3.77 6.1-2.52 11.45-3.64 16.06-3.37 14.23.65 25.13 5.98 32.71 16-12.38 7.51-18.44 17.65-18.17 30.41.22 10.11 4.17 18.57 11.85 25.39 7.68 6.82 16.92 10.73 27.72 11.73-2.18 6.64-4.8 13.54-7.85 20.69zm-38.32-106.9c0-6.95 2.45-13.48 7.35-19.59 4.9-6.11 11.08-10.05 18.54-11.83 1.09 5.54.58 11.51-1.53 17.91-2.11 6.4-5.67 11.92-10.68 16.56-4.68 4.35-9.87 7.02-15.58 8.01-.22-3.7-.33-7.39-.33-11.06z" />
              </svg>
            )}
            <span>Continuar com a Apple</span>
          </button>

          {/* Acesso Rápido / Decode Analytics */}
          <div className="pt-2 space-y-2">
            <button
              onClick={() => handleSocialLogin('demo')}
              disabled={!!isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-600/20 hover:bg-brand-600/30 border border-brand-500/40 text-brand-200 hover:text-white text-xs font-semibold transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              Entrar como Administrador Kaique Aurélio
            </button>

            {/* Alternar formulário manual */}
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowCustomForm(!showCustomForm)}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline transition"
              >
                {showCustomForm
                  ? 'Ocultar entrada personalizada'
                  : 'Entrar com outro e-mail ou nome'}
              </button>
            </div>

            {showCustomForm && (
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5 mt-2 animate-in fade-in duration-150">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Ex: Kaique Aurélio"
                    className="w-full bg-[#161c2d] border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Seu E-mail
                  </label>
                  <input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="Ex: kcaiqueo@gmail.com"
                    className="w-full bg-[#161c2d] border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <button
                  onClick={() =>
                    handleSocialLogin(
                      'custom',
                      customEmail.trim() || undefined,
                      customName.trim() || undefined
                    )
                  }
                  disabled={!!isLoading || (!customEmail.trim() && !customName.trim())}
                  className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold shadow transition disabled:opacity-50"
                >
                  Conectar Conta
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <Shield className="w-3.5 h-3.5 text-brand-400" />
          Seus dados estão protegidos conforme as diretrizes da Decode Analytics.
        </div>
      </div>
    </div>
  );
};
