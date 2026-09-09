import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/types/database.types';

/**
 * Synchronizes Supabase session tokens in cookies during Middleware execution
 * and enforces route protection rules across public, auth, and protected dashboard pages.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // If environment variables are not configured yet, continue without crashing middleware
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: any[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: Avoid using getSession() as it does not validate the JWT with Supabase Auth server.
  // getUser() sends a request to Supabase Auth server to guarantee the token is authentic and not revoked.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  const isProtectedPath =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/api/copilot') ||
    pathname.startsWith('/api/olho') ||
    pathname === '/inicio' ||
    pathname.startsWith('/inicio/') ||
    pathname === '/fazenda' ||
    pathname.startsWith('/fazenda/') ||
    pathname === '/movimentacoes' ||
    pathname.startsWith('/movimentacoes/') ||
    pathname === '/mais' ||
    pathname.startsWith('/mais/');
  const isAuthPath =
    pathname === '/login' ||
    pathname === '/cadastro' ||
    pathname === '/recuperar-senha';

  // 1. Unauthenticated users trying to access protected dashboard routes -> redirect to login with return target
  if (!user && isProtectedPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    const nextParam = pathname + (search || '');
    redirectUrl.searchParams.set('next', nextParam);
    return NextResponse.redirect(redirectUrl);
  }

  // 2. Authenticated users visiting login/signup/recovery -> redirect to dashboard
  if (user && isAuthPath) {
    const nextDestination = request.nextUrl.searchParams.get('next');
    const redirectUrl = request.nextUrl.clone();
    if (nextDestination && nextDestination.startsWith('/') && !nextDestination.startsWith('//')) {
      redirectUrl.pathname = nextDestination.split('?')[0];
      redirectUrl.search = nextDestination.includes('?') ? nextDestination.split('?')[1] : '';
    } else {
      redirectUrl.pathname = '/inicio';
      redirectUrl.search = '';
    }
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
