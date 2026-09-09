import 'server-only';

/**
 * Cliente Supabase mínimo para a ingestão.
 *
 * Estrutural e propositalmente estreito: `from()` retorna `any` porque as
 * versões instaladas de `@supabase/ssr` (0.5.2) e `@supabase/supabase-js`
 * (2.112, novos generics PostgREST v12) divergem no nível de tipos, embora
 * sejam idênticas em runtime. Tanto o client de sessão quanto o admin
 * (service_role) satisfazem esta interface. Os services de domínio do repo
 * (`FinanceService` etc.) adotam a mesma abordagem (`client: any`).
 */
export interface IngestionDbClient {
  auth: {
    getUser(): Promise<{ data: { user: { id: string } | null } }>;
  };
  storage: {
    from(bucket: string): {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      upload(path: string, body: any, options?: any): Promise<{ error: { message: string } | null }>;
    };
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from(table: string): any;
}
