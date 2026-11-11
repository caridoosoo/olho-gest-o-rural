-- =============================================================================
-- Migration 0011: Etapa 9 — Registro Auditável de Consentimento LGPD (ANPD)
-- e Índices Complementares de Chaves Estrangeiras
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.consentimentos_lgpd_titular (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  versao_politica TEXT NOT NULL DEFAULT '2026.11',
  termos_uso_aceitos BOOLEAN NOT NULL DEFAULT true,
  privacidade_lgpd_aceita BOOLEAN NOT NULL DEFAULT true,
  comunicacoes_operacionais_aceitas BOOLEAN NOT NULL DEFAULT false,
  ip_origem INET,
  user_agent TEXT,
  aceito_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consentimentos_lgpd_usuario
  ON public.consentimentos_lgpd_titular (usuario_id, aceito_em DESC);

CREATE INDEX IF NOT EXISTS idx_extratos_conciliado_por
  ON public.extratos_bancarios_itens (conciliado_por)
  WHERE conciliado_por IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contratos_criado_por
  ON public.contratos_producao_barter (criado_por)
  WHERE criado_por IS NOT NULL;

ALTER TABLE public.consentimentos_lgpd_titular ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS consentimentos_lgpd_select_own ON public.consentimentos_lgpd_titular;
CREATE POLICY consentimentos_lgpd_select_own
  ON public.consentimentos_lgpd_titular
  FOR SELECT
  USING (usuario_id = auth.uid());

DROP POLICY IF EXISTS consentimentos_lgpd_insert_own ON public.consentimentos_lgpd_titular;
CREATE POLICY consentimentos_lgpd_insert_own
  ON public.consentimentos_lgpd_titular
  FOR INSERT
  WITH CHECK (usuario_id = auth.uid());
