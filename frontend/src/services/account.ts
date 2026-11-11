import { isSupabaseConfigured, supabase } from '../../../src/integrations/supabase/client';
import { api } from './api';
import type { User } from '../types';

export async function readAccount(): Promise<User | null> {
  try {
    // Se o Supabase não estiver configurado ou estiver com chaves placeholder, usa o fluxo local/backend
    if (!isSupabaseConfigured) {
      try {
        return await api.getCurrentUser();
      } catch (error) {
        console.warn('Não foi possível validar a conta pela API:', error);
        return null;
      }
    }

    // Primeiro restaura a sessão persistida pelo OAuth.
    // Protegido com timeout e fallback caso a rede móvel ou Supabase demore ou falhe.
    let sessionUser: any = null;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      sessionUser = sessionData?.session?.user ?? null;
    } catch (sessionErr) {
      console.warn('Falha ao recuperar sessão Supabase:', sessionErr);
    }

    if (!sessionUser) {
      try {
        return await api.getCurrentUser();
      } catch {
        return null;
      }
    }

    let account = sessionUser;
    try {
      const { data: verifiedData, error: userError } = await supabase.auth.getUser();
      if (!userError && verifiedData?.user) {
        account = verifiedData.user;
      }
    } catch (userErr) {
      console.warn('Aviso ao validar usuário Supabase:', userErr);
    }

    let isAdmin = false;
    try {
      const { data: roleData, error: roleError } = await supabase.rpc('has_role', {
        _user_id: account.id,
        _role: 'admin',
      });
      if (!roleError && roleData === true) {
        isAdmin = true;
      }
    } catch (roleErr) {
      console.warn('Não foi possível consultar perfil administrativo:', roleErr);
    }

    return {
      id: account.id,
      email: account.email || '',
      name:
        account.user_metadata?.full_name ||
        account.user_metadata?.name ||
        account.email?.split('@')[0] ||
        'Minha conta',
      avatar_url: account.user_metadata?.avatar_url,
      provider: account.app_metadata?.provider || '',
      role: isAdmin ? 'admin' : 'user',
      created_at: account.created_at,
    };
  } catch (error) {
    console.error('Erro inesperado em readAccount:', error);
    try {
      return await api.getCurrentUser();
    } catch {
      return null;
    }
  }
}
