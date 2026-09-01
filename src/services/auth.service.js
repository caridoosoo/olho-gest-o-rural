/**
 * OLHO Authentication & Session Management Service
 * Version: 2.0.0
 * Architecture: Supabase Auth Gateway, Robust Session Lifecycles, and Password Policy
 */

import { getSupabaseClient } from './supabase.service.js';
import { getState, setState, resetState } from '../core/state.js';
import { emit, EVENT_CHANNELS } from '../core/events.js';
import { senhaForte } from '../utils/parsers.js';

let authListenerSubscription = null;
let visibilityListenerAttached = false;

export function redirectAuthUrl() {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

/**
 * Clears legacy credentials from localStorage to avoid token leakage.
 */
export function clearLegacyTokens() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('olho_usuarios');
      localStorage.removeItem('olho_sessao');
    }
  } catch (_) {}
}

/**
 * Authenticates user via email and password.
 * 
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: any, session: any }>}
 */
export async function signIn(email, password) {
  const supabase = getSupabaseClient();
  clearLegacyTokens();

  const cleanEmail = String(email || '').trim();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password
  });

  if (error) {
    throw error;
  }

  setState(prev => ({
    auth: {
      ...prev.auth,
      user: data.user,
      isAuthenticated: true,
      isRecoveryMode: false
    }
  }), 'AUTH_SIGN_IN');

  emit(EVENT_CHANNELS.AUTH_STATE_CHANGED, { user: data.user, event: 'SIGNED_IN' });
  return data;
}

/**
 * Registers a new producer account with required profile metadata.
 * 
 * @param {Object} payload
 * @param {string} payload.email
 * @param {string} payload.password
 * @param {string} payload.fullName
 * @param {string} payload.cpfCnpj
 * @param {string} payload.farmName
 * @returns {Promise<{ user: any, session: any | null }>}
 */
export async function signUp({ email, password, fullName, cpfCnpj, farmName }) {
  if (!senhaForte(password)) {
    throw new Error('A senha não atende aos requisitos mínimos de segurança (mínimo 12 caracteres, maiúscula, minúscula, número e símbolo).');
  }

  const supabase = getSupabaseClient();
  clearLegacyTokens();

  const cleanEmail = String(email || '').trim();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      emailRedirectTo: redirectAuthUrl(),
      data: {
        nome: String(fullName || '').trim(),
        cpf_cnpj: String(cpfCnpj || '').trim(),
        fazenda: String(farmName || '').trim()
      }
    }
  });

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Requests password recovery email dispatch.
 * @param {string} email
 * @returns {Promise<void>}
 */
export async function requestPasswordReset(email) {
  const supabase = getSupabaseClient();
  const cleanEmail = String(email || '').trim();
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: redirectAuthUrl()
  });

  if (error) {
    throw error;
  }
}

/**
 * Updates password during recovery flow.
 * @param {string} newPassword
 * @returns {Promise<void>}
 */
export async function updateRecoveryPassword(newPassword) {
  if (!senhaForte(newPassword)) {
    throw new Error('A senha não atende aos requisitos mínimos de segurança (mínimo 12 caracteres, maiúscula, minúscula, número e símbolo).');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw error;
  }

  setState(prev => ({
    auth: {
      ...prev.auth,
      isRecoveryMode: false
    }
  }), 'AUTH_RECOVERY_COMPLETED');
}

/**
 * Updates password from User Profile view.
 * @param {string} newPassword
 * @returns {Promise<void>}
 */
export async function updateProfilePassword(newPassword) {
  if (!senhaForte(newPassword)) {
    throw new Error('A senha não atende aos requisitos mínimos de segurança.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw error;
  }
}

/**
 * Updates user profile metadata in `public.profiles` / auth metadata.
 * @param {Object} profileData
 * @param {string} profileData.fullName
 * @param {string} [profileData.phone]
 * @param {string} [profileData.farmName]
 */
export async function updateProfileMetadata({ fullName, phone, farmName }) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.updateUser({
    data: {
      nome: fullName,
      telefone: phone,
      fazenda: farmName
    }
  });

  if (error) {
    throw error;
  }

  // Update profiles table if profile exists
  const state = getState();
  if (state.auth.user?.id) {
    await supabase.from('profiles').update({
      full_name: fullName,
      phone: phone || null
    }).eq('id', state.auth.user.id);
  }

  setState(prev => ({
    auth: {
      ...prev.auth,
      profile: {
        ...(prev.auth.profile || {}),
        id: prev.auth.user?.id || '',
        full_name: fullName,
        phone: phone || null,
        cpf_cnpj: prev.auth.profile?.cpf_cnpj || ''
      }
    }
  }), 'UPDATE_PROFILE');

  return data;
}

/**
 * Signs out current user session.
 * @param {'global' | 'local'} [scope='global']
 */
export async function signOut(scope = 'global') {
  const supabase = getSupabaseClient();
  try {
    await supabase.auth.signOut({ scope });
  } catch (err) {
    console.warn('[Auth Service] Remote sign-out warning:', err);
  } finally {
    clearLegacyTokens();
    resetState();
    emit(EVENT_CHANNELS.AUTH_STATE_CHANGED, { user: null, event: 'SIGNED_OUT' });
  }
}

/**
 * Validates and returns current active session.
 * @returns {Promise<{ user: any | null, session: any | null }>}
 */
export async function getCurrentSession() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error || !data?.session) {
    return { user: null, session: null };
  }

  // Validate session integrity with server
  const { data: userRes, error: userError } = await supabase.auth.getUser();
  if (userError || !userRes?.user) {
    return { user: null, session: null };
  }

  return {
    user: userRes.user,
    session: data.session
  };
}

/**
 * Fetches user profile record from `public.profiles`.
 * @param {string} userId
 */
export async function getUserProfile(userId) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, cpf_cnpj, phone')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }
  return data;
}

/**
 * Initializes the auth state change listener with a single-instance guard.
 * @param {(event: string, session: any | null) => void} callback
 */
export function setupAuthStateListener(callback) {
  if (authListenerSubscription) {
    authListenerSubscription.unsubscribe?.();
    authListenerSubscription = null;
  }

  const supabase = getSupabaseClient();
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });

  authListenerSubscription = subscription;
  return () => {
    if (authListenerSubscription) {
      authListenerSubscription.unsubscribe?.();
      authListenerSubscription = null;
    }
  };
}

/**
 * Attaches visibility change listener to validate session when tab is focused.
 * @param {() => void} onExpired
 */
export function setupVisibilityListener(onExpired) {
  if (visibilityListenerAttached || typeof document === 'undefined') return;
  visibilityListenerAttached = true;

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    const { auth } = getState();
    if (!auth.isAuthenticated || auth.isRecoveryMode || !auth.user) return;

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        throw error || new Error('Sessão expirada');
      }
    } catch (_) {
      console.warn('[Auth Service] Session expired upon tab reactivation.');
      await signOut('local');
      if (typeof onExpired === 'function') onExpired();
    }
  });
}
