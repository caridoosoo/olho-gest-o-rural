/**
 * OLHO Supabase Client Singleton & Runtime Validator
 * Version: 2.0.0
 * Architecture: Singleton Gateway with Environment Integrity Checks
 */

let supabaseInstance = null;

/**
 * Validates public runtime configuration object.
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateRuntimeConfig() {
  const errors = [];
  const config = (typeof window !== 'undefined' ? window.OLHO_CONFIG : null) || {};

  if (!config.SUPABASE_URL || typeof config.SUPABASE_URL !== 'string') {
    errors.push('SUPABASE_URL não informada.');
  } else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.SUPABASE_URL)) {
    errors.push('SUPABASE_URL com formato inválido.');
  }

  if (!config.SUPABASE_PUBLISHABLE_KEY || typeof config.SUPABASE_PUBLISHABLE_KEY !== 'string') {
    errors.push('SUPABASE_PUBLISHABLE_KEY não informada.');
  } else if (config.SUPABASE_PUBLISHABLE_KEY.length < 20) {
    errors.push('SUPABASE_PUBLISHABLE_KEY curta demais ou inválida.');
  } else if (/SUA_|SEU_|service_role|secret/i.test(config.SUPABASE_PUBLISHABLE_KEY)) {
    errors.push('Chave proibida ou placeholder detectado (service_role ou secret não permitido no frontend).');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Returns the initialized Supabase client singleton instance.
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
export function getSupabaseClient() {
  if (supabaseInstance) {
    return supabaseInstance;
  }

  if (typeof window === 'undefined') {
    throw new Error('Supabase client requires a browser environment.');
  }

  const { valid, errors } = validateRuntimeConfig();
  if (!valid) {
    throw new Error(`Falha de configuração do Supabase: ${errors.join(', ')}`);
  }

  if (!window.supabase?.createClient) {
    throw new Error('SDK do Supabase (@supabase/supabase-js) não foi carregado.');
  }

  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = window.OLHO_CONFIG;

  supabaseInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce'
    }
  });

  return supabaseInstance;
}

/**
 * Sets a custom or mock instance for testing.
 * @param {any} mockClient
 */
export function setSupabaseClient(mockClient) {
  supabaseInstance = mockClient;
}
