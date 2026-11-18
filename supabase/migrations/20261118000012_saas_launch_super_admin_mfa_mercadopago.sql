-- =============================================================================
-- Migration 0012: Lançamento SaaS — Super Admin (Conta Mestre), Auditoria Imutável
-- de Impersonation (LGPD), Assinaturas Mercado Pago (Trial 14 Dias) e RLS Guard
-- =============================================================================

CREATE OR REPLACE FUNCTION public.olho_master_admin_email()
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT lower(trim('caduribeiro2002@gmail.com'));
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.user_role_type AS ENUM ('user', 'super_admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.subscription_status_type AS ENUM (
      'trialing',
      'active',
      'past_due',
      'canceled',
      'expired'
    );
  END IF;
END $$;

ALTER TABLE public.perfis_usuarios
  ADD COLUMN IF NOT EXISTS role public.user_role_type NOT NULL DEFAULT 'user';

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS allow_support_access BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.propriedades
  ADD COLUMN IF NOT EXISTS allow_support_access BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.consentimentos_lgpd_titular
  ADD COLUMN IF NOT EXISTS allow_support_access BOOLEAN NOT NULL DEFAULT true;

-- 1. Guard de Super Admin (Exclusivo para o e-mail mestre)
CREATE OR REPLACE FUNCTION public.enforce_super_admin_email_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_email TEXT;
  v_master_email TEXT;
BEGIN
  IF NEW.role = 'super_admin' THEN
    v_master_email := COALESCE(
      NULLIF(lower(trim(current_setting('app.settings.super_admin_email', true))), ''),
      public.olho_master_admin_email()
    );

    SELECT lower(trim(u.email))
    INTO v_user_email
    FROM auth.users u
    WHERE u.id = NEW.id;

    IF v_user_email IS NULL OR v_user_email <> v_master_email THEN
      RAISE EXCEPTION 'SUPER_ADMIN_FORBIDDEN: Apenas o e-mail mestre autorizado (%) pode receber role = super_admin (tentativa para: %).',
        v_master_email, COALESCE(v_user_email, 'desconhecido')
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE'
     AND OLD.role IS DISTINCT FROM NEW.role
     AND auth.uid() IS NOT NULL
     AND current_setting('role', true) = 'authenticated' THEN
    RAISE EXCEPTION 'ROLE_MUTATION_FORBIDDEN: Alteração direta de role não permitida via sessão de usuário.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_super_admin_email ON public.perfis_usuarios;
CREATE TRIGGER trg_enforce_super_admin_email
  BEFORE INSERT OR UPDATE OF role ON public.perfis_usuarios
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_super_admin_email_guard();

-- 2. Sincronização LGPD allow_support_access entre tenants, propriedades e consentimentos_lgpd_titular
CREATE OR REPLACE FUNCTION public.sync_tenant_support_access_lgpd()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'propriedades' AND NEW.tenant_id IS NOT NULL THEN
    IF OLD.allow_support_access IS DISTINCT FROM NEW.allow_support_access THEN
      UPDATE public.tenants
      SET allow_support_access = NEW.allow_support_access,
          updated_at = now()
      WHERE id = NEW.tenant_id
        AND allow_support_access IS DISTINCT FROM NEW.allow_support_access;
    END IF;
  ELSIF TG_TABLE_NAME = 'consentimentos_lgpd_titular' AND NEW.tenant_id IS NOT NULL THEN
    UPDATE public.tenants
    SET allow_support_access = NEW.allow_support_access,
        updated_at = now()
    WHERE id = NEW.tenant_id
      AND allow_support_access IS DISTINCT FROM NEW.allow_support_access;

    UPDATE public.propriedades
    SET allow_support_access = NEW.allow_support_access,
        updated_at = now()
    WHERE tenant_id = NEW.tenant_id
      AND allow_support_access IS DISTINCT FROM NEW.allow_support_access;
  ELSIF TG_TABLE_NAME = 'tenants' THEN
    IF OLD.allow_support_access IS DISTINCT FROM NEW.allow_support_access THEN
      UPDATE public.propriedades
      SET allow_support_access = NEW.allow_support_access,
          updated_at = now()
      WHERE tenant_id = NEW.id
        AND allow_support_access IS DISTINCT FROM NEW.allow_support_access;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_support_access_from_prop ON public.propriedades;
CREATE TRIGGER trg_sync_support_access_from_prop
  AFTER UPDATE OF allow_support_access ON public.propriedades
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_tenant_support_access_lgpd();

DROP TRIGGER IF EXISTS trg_sync_support_access_from_lgpd ON public.consentimentos_lgpd_titular;
CREATE TRIGGER trg_sync_support_access_from_lgpd
  AFTER INSERT OR UPDATE OF allow_support_access ON public.consentimentos_lgpd_titular
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_tenant_support_access_lgpd();

DROP TRIGGER IF EXISTS trg_sync_support_access_from_tenant ON public.tenants;
CREATE TRIGGER trg_sync_support_access_from_tenant
  AFTER UPDATE OF allow_support_access ON public.tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_tenant_support_access_lgpd();

-- 3. Tabela admin_audit_logs (Auditoria Obrigatória e Imutável de Impersonation)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.perfis_usuarios(id) ON DELETE RESTRICT,
  target_user_id UUID REFERENCES public.perfis_usuarios(id) ON DELETE SET NULL,
  target_tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (char_length(trim(action)) >= 3),
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 5),
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_created
  ON public.admin_audit_logs (admin_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target_tenant_created
  ON public.admin_audit_logs (target_tenant_id, created_at DESC)
  WHERE target_tenant_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.prevent_admin_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'AUDIT_LOG_IMMUTABLE: Registros em public.admin_audit_logs são imutáveis.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_logs_no_update ON public.admin_audit_logs;
CREATE TRIGGER trg_admin_audit_logs_no_update
  BEFORE UPDATE ON public.admin_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_admin_audit_log_mutation();

-- 4. Tabela subscriptions e Trigger on_tenant_created (Trial de 14 Dias)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  mp_preapproval_id TEXT UNIQUE,
  mp_payer_id TEXT,
  plan_name TEXT NOT NULL DEFAULT 'essencial',
  status public.subscription_status_type NOT NULL DEFAULT 'trialing',
  trial_ends_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '14 days'),
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_subscriptions_tenant UNIQUE (tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant_status
  ON public.subscriptions (tenant_id, status, trial_ends_at, current_period_end);

CREATE INDEX IF NOT EXISTS idx_subscriptions_mp_preapproval
  ON public.subscriptions (mp_preapproval_id)
  WHERE mp_preapproval_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_tenant_subscription()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.subscriptions (
    tenant_id,
    plan_name,
    status,
    trial_ends_at,
    current_period_end
  ) VALUES (
    NEW.id,
    COALESCE(NEW.plano, 'essencial'),
    'trialing'::public.subscription_status_type,
    now() + interval '14 days',
    now() + interval '14 days'
  )
  ON CONFLICT (tenant_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_tenant_created ON public.tenants;
CREATE TRIGGER on_tenant_created
  AFTER INSERT ON public.tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_tenant_subscription();

-- 5. Funções Helper RLS (is_super_admin, can_super_admin_support_tenant, check_tenant_write_access)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfis_usuarios pu
    JOIN auth.users u ON u.id = pu.id
    WHERE pu.id = auth.uid()
      AND pu.role = 'super_admin'::public.user_role_type
      AND lower(trim(u.email)) = COALESCE(
        NULLIF(lower(trim(current_setting('app.settings.super_admin_email', true))), ''),
        public.olho_master_admin_email()
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_super_admin_support_tenant(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_super_admin()
    AND EXISTS (
      SELECT 1
      FROM public.tenants t
      WHERE t.id = p_tenant_id
        AND t.allow_support_access = true
    );
$$;

CREATE OR REPLACE FUNCTION public.check_tenant_write_access(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions s
    JOIN public.tenants t ON t.id = s.tenant_id
    WHERE s.tenant_id = p_tenant_id
      AND t.ativo = true
      AND (
        (
          s.status = 'trialing'::public.subscription_status_type
          AND s.trial_ends_at >= now()
        )
        OR (
          s.status = 'active'::public.subscription_status_type
          AND (s.current_period_end IS NULL OR s.current_period_end >= now())
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.rpc_registrar_acesso_suporte_admin(
  p_target_tenant_id UUID,
  p_target_user_id UUID DEFAULT NULL,
  p_action TEXT DEFAULT 'support_view',
  p_reason TEXT DEFAULT 'Suporte técnico solicitado pelo produtor rural',
  p_ip_address INET DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id UUID;
  v_allow BOOLEAN;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN_SUPER_ADMIN_ONLY: Apenas a Conta Mestre pode registrar ações de suporte/impersonation.'
      USING ERRCODE = '42501';
  END IF;

  IF p_target_tenant_id IS NOT NULL THEN
    SELECT allow_support_access INTO v_allow
    FROM public.tenants
    WHERE id = p_target_tenant_id;

    IF v_allow IS DISTINCT FROM true AND p_action <> 'admin_subscription_status_view' THEN
      RAISE EXCEPTION 'LGPD_SUPPORT_ACCESS_REVOKED: O produtor revogou o acesso remoto de suporte (allow_support_access = false).'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    target_user_id,
    target_tenant_id,
    action,
    reason,
    ip_address
  ) VALUES (
    auth.uid(),
    p_target_user_id,
    p_target_tenant_id,
    trim(p_action),
    trim(p_reason),
    p_ip_address
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
