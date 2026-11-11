import { isSupabaseConfigured, supabase } from '../../../src/integrations/supabase/client';
import { api } from './api';
import type { User } from '../types';

export async function readAccount(): Promise<User | null> {
  // A deployment without Supabase env vars must still be able to open the app.
  if (!isSupabaseConfigured) {
    try {
      return await api.getCurrentUser();
    } catch (error) {
      console.error('Não foi possível validar a conta pela API:', error);
      return null;
    }
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const account = data.user;
  const { data: isAdmin } = await supabase.rpc('has_role', {
    _user_id: account.id,
    _role: 'admin',
  });
  return {
    id: account.id,
    email: account.email || '',
    name: account.user_metadata?.full_name || account.user_metadata?.name || account.email?.split('@')[0] || 'Minha conta',
    avatar_url: account.user_metadata?.avatar_url,
    provider: account.app_metadata?.provider || '',
    role: isAdmin === true ? 'admin' : 'user',
    created_at: account.created_at,
  };
}