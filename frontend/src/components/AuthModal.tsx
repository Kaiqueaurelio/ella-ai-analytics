import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { lovable } from '../../../src/integrations/lovable';
import { supabase } from '../../../src/integrations/supabase/client';
import { readAccount } from '../services/account';
import type { User } from '../types';
import { ELLA_AVATAR } from '../assets/ellaAvatar';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  if (!isOpen) return null;
  async function signIn(provider: 'google' | 'apple') {
    setLoading(provider);
    setError('');
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const user = await readAccount();
      const { data } = await supabase.auth.getSession();
      if (user && data.session) {
        onLoginSuccess(user, data.session.access_token);
        onClose();
      }
    } catch {
      setError('Não foi possível entrar. Tente novamente.');
    } finally { setLoading(null); }
  }
  return <div className="account-overlay">
    <section className="account-dialog" role="dialog" aria-modal="true" aria-label="Entrar na Ella Ribeiro">
      <button type="button" className="account-close" aria-label="Fechar login" onClick={onClose}><X size={20} /></button>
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
      <h2>Acesse a Ella Ribeiro</h2>
      <p>Decode Analytics</p>
      {(['google', 'apple'] as const).map(provider => <button type="button" className="account-provider" key={provider} disabled={loading !== null} onClick={() => signIn(provider)}>
        {loading === provider && <Loader2 size={18} className="animate-spin" />}
        Continuar com {provider === 'google' ? 'Google' : 'Apple'}
      </button>)}
      {error && <p role="alert">{error}</p>}
    </section>
  </div>;
};
