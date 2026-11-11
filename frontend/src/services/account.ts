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

  // Primeiro restaura a sessão persistida pelo OAuth. getUser() pode falhar
  // temporariamente em redes móveis mesmo quando o callback já salvou a sessão.
  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user;
  if (!sessionUser) return null;

  const { data: verifiedData, error: userError } = await supabase.auth.getUser();
  const account = !userError && verifiedData.user ? verifiedData.user : sessionUser;
  const { data: isAdmin, error: roleError } = await supabase.rpc('has_role', {
    _user_id: account.id,
    _role: 'admin',
  });
  if (roleError) console.warn('Não foi possível consultar o perfil administrativo:', roleError);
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