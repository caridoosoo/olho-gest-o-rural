-- =============================================================================
-- Migration 0010: Etapa 8 — Conciliação Bancária Rural em 1 Toque (BB, Sicredi,
-- Sicoob — OFX/CSV com deduplicação fit_id) & Contratos de Venda Futura / Barter
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.extratos_bancarios_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  conta_caixa_id UUID NOT NULL REFERENCES public.contas_caixa(id) ON DELETE CASCADE,
  banco_origem TEXT NOT NULL DEFAULT 'sicredi'
    CHECK (banco_origem IN ('banco_do_brasil', 'sicredi', 'sicoob', 'outro')),
  fit_id TEXT NOT NULL,
  data_transacao DATE NOT NULL,
  tipo_transacao TEXT NOT NULL CHECK (tipo_transacao IN ('credito', 'debito')),
  valor NUMERIC(14, 2) NOT NULL CHECK (valor > 0),
  memo TEXT NOT NULL,
  documento_referencia TEXT,
  status_conciliacao TEXT NOT NULL DEFAULT 'pendente'
    CHECK (status_conciliacao IN ('pendente', 'conciliado', 'ignorado')),
  parcela_vinculada_id UUID REFERENCES public.parcelas_financeiras(id) ON DELETE SET NULL,
  lancamento_gerado_id UUID REFERENCES public.lancamentos_financeiros(id) ON DELETE SET NULL,
  conciliado_em TIMESTAMPTZ,
  conciliado_por UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_extrato_fit_id_por_conta UNIQUE (tenant_id, conta_caixa_id, fit_id)
);

CREATE INDEX IF NOT EXISTS idx_extratos_itens_pendentes_conta
  ON public.extratos_bancarios_itens (tenant_id, propriedade_id, conta_caixa_id, data_transacao DESC)
  WHERE status_conciliacao = 'pendente';

CREATE TABLE IF NOT EXISTS public.contratos_producao_barter (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (
    tipo IN (
      'venda_futura_graos',
      'trava_arroba_boi',
      'barter_insumo_soja',
      'barter_insumo_milho',
      'outro'
    )
  ),
  numero_contrato TEXT NOT NULL,
  parceiro_nome TEXT NOT NULL,
  produto_agro TEXT NOT NULL,
  unidade_fisica TEXT NOT NULL DEFAULT 'sc',
  quantidade_comprometida NUMERIC(14, 4) NOT NULL CHECK (quantidade_comprometida > 0),
  preco_fixado_unitario NUMERIC(14, 4),
  valor_total_estimado NUMERIC(14, 2),
  data_vencimento_entrega DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ativo'
    CHECK (status IN ('ativo', 'liquidado', 'cancelado')),
  observacoes TEXT,
  criado_por UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contratos_barter_ativos_prop
  ON public.contratos_producao_barter (tenant_id, propriedade_id, data_vencimento_entrega ASC)
  WHERE status = 'ativo';

-- RLS Estrito por Propriedade e Papel (Contador = Somente Leitura)
ALTER TABLE public.extratos_bancarios_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contratos_producao_barter ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS extratos_itens_select_policy ON public.extratos_bancarios_itens;
CREATE POLICY extratos_itens_select_policy
  ON public.extratos_bancarios_itens
  FOR SELECT
  USING (public.can_read_property(tenant_id, propriedade_id));

DROP POLICY IF EXISTS extratos_itens_write_policy ON public.extratos_bancarios_itens;
CREATE POLICY extratos_itens_write_policy
  ON public.extratos_bancarios_itens
  FOR ALL
  USING (public.can_write_property(tenant_id, propriedade_id))
  WITH CHECK (public.can_write_property(tenant_id, propriedade_id));

DROP POLICY IF EXISTS contratos_barter_select_policy ON public.contratos_producao_barter;
CREATE POLICY contratos_barter_select_policy
  ON public.contratos_producao_barter
  FOR SELECT
  USING (public.can_read_property(tenant_id, propriedade_id));

DROP POLICY IF EXISTS contratos_barter_write_policy ON public.contratos_producao_barter;
CREATE POLICY contratos_barter_write_policy
  ON public.contratos_producao_barter
  FOR ALL
  USING (public.can_write_property(tenant_id, propriedade_id))
  WITH CHECK (public.can_write_property(tenant_id, propriedade_id));
