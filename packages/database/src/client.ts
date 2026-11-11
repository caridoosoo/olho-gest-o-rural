import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types.js';

export type OlhoSupabaseClient = SupabaseClient<Database>;

export interface UserClientOptions {
  supabaseUrl: string;
  supabaseAnonKey: string;
  accessToken?: string;
}

/**
 * Cliente Supabase autenticado com o JWT do usuário (respeita 100% as políticas RLS).
 * Deve ser utilizado em todas as rotas de API acionadas pelo produtor, gerente ou contador.
 */
export function createOlhoUserClient(options: UserClientOptions): OlhoSupabaseClient {
  return createClient<Database>(options.supabaseUrl, options.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: options.accessToken
      ? {
          headers: {
            Authorization: `Bearer ${options.accessToken}`,
          },
        }
      : undefined,
  });
}

/**
 * Cliente Supabase administrativo (Service Role).
 * USO RESTRITO: apenas em workers assíncronos de backend (Webhook de Inbound E-mail
 * *@notas.olho.agro e Polling SEFAZ Distribuição DFe por NSU), onde não há JWT de usuário.
 */
export function createOlhoServiceClient(params: {
  supabaseUrl: string;
  serviceRoleKey: string;
}): OlhoSupabaseClient {
  return createClient<Database>(params.supabaseUrl, params.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
