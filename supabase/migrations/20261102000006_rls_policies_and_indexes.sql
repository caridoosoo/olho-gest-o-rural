-- =============================================================================
-- OLHO - Gestão Rural | Migration 000006: Índices de Performance,
-- Triggers updated_at e Políticas Row-Level Security (RLS Blindado Multi-Tenant)
-- =============================================================================

-- 1. ÍNDICES ESTRATÉGICOS DE ALTA PERFORMANCE
CREATE INDEX idx_membros_tenant_usuario ON public.membros_tenant (usuario_id, tenant_id) WHERE ativo = true;
CREATE INDEX idx_propriedades_tenant ON public.propriedades (tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_propriedades_email_slug ON public.propriedades (email_inbound_slug);
CREATE INDEX idx_prop_participantes_prop ON public.propriedade_participantes (propriedade_id);
CREATE INDEX idx_inscricoes_prop_doc ON public.inscricoes_fiscais (propriedade_id, documento);
CREATE INDEX idx_conectores_polling ON public.conectores_ingestao (canal, status, proxima_consulta_permitida_em);
CREATE INDEX idx_centros_prop_tipo ON public.centros_operacionais (propriedade_id, tipo) WHERE deleted_at IS NULL;
CREATE INDEX idx_categorias_tenant_nat ON public.categorias_financeiras (tenant_id, natureza, ordem) WHERE ativo = true;
CREATE INDEX idx_parceiros_tenant_doc ON public.parceiros (tenant_id, documento) WHERE documento IS NOT NULL;
CREATE INDEX idx_lancamentos_prop_comp ON public.lancamentos_financeiros (propriedade_id, data_competencia DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_lancamentos_triagem ON public.lancamentos_financeiros (propriedade_id, status_aprovacao) WHERE status_aprovacao = 'aguardando_confirmacao';
CREATE INDEX idx_parcelas_vencimento ON public.parcelas_financeiras (propriedade_id, status, data_vencimento);
CREATE INDEX idx_parcelas_pagamento_lcdpr ON public.parcelas_financeiras (propriedade_id, data_pagamento) WHERE status = 'pago';
CREATE INDEX idx_doc_fiscais_prop_triagem ON public.documentos_fiscais (propriedade_id, status_triagem, data_emissao DESC);
CREATE INDEX idx_doc_fiscais_hash ON public.documentos_fiscais (tenant_id, hash_arquivo_sha256) WHERE hash_arquivo_sha256 IS NOT NULL;
CREATE INDEX idx_insumos_prop ON public.insumos_estoque (propriedade_id);
CREATE INDEX idx_mov_estoque_insumo_data ON public.movimentacoes_estoque (insumo_id, data_movimentacao DESC);
CREATE INDEX idx_mov_rebanho_prop_era ON public.movimentacoes_rebanho (propriedade_id, categoria_era, data_evento DESC);
CREATE INDEX idx_outbox_pendentes ON public.eventos_outbox (status, disponivel_em) WHERE status = 'pendente';

-- 2. TRIGGERS AUTOMÁTICOS DE updated_at
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'tenants',
    'perfis_usuarios',
    'membros_tenant',
    'propriedades',
    'propriedade_participantes',
    'inscricoes_fiscais',
    'certificados_digitais',
    'conectores_ingestao',
    'centros_operacionais',
    'categorias_financeiras',
    'parceiros',
    'contas_caixa',
    'lancamentos_financeiros',
    'parcelas_financeiras',
    'documentos_fiscais',
    'insumos_estoque',
    'regras_aprendizado_nfe',
    'movimentacoes_rebanho'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 3. FUNÇÕES HELPER SECURITY DEFINER PARA RLS (Sem recursão, search_path fixo)
CREATE OR REPLACE FUNCTION public.olho_meus_tenant_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT mt.tenant_id
  FROM public.membros_tenant mt
  WHERE mt.usuario_id = auth.uid()
    AND mt.ativo = true;
$$;

CREATE OR REPLACE FUNCTION public.olho_tem_acesso_propriedade(p_tenant_id UUID, p_propriedade_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.membros_tenant mt
    WHERE mt.usuario_id = auth.uid()
      AND mt.tenant_id = p_tenant_id
      AND mt.ativo = true
      AND (
        mt.propriedades_ids IS NULL
        OR p_propriedade_id IS NULL
        OR p_propriedade_id = ANY(mt.propriedades_ids)
      )
  );
$$;

-- Escrita operacional permitida a todos exceto o papel 'contador' (que é leitura/auditoria fiscal)
CREATE OR REPLACE FUNCTION public.olho_pode_escrever_operacional(p_tenant_id UUID, p_propriedade_id UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.membros_tenant mt
    WHERE mt.usuario_id = auth.uid()
      AND mt.tenant_id = p_tenant_id
      AND mt.ativo = true
      AND mt.papel IN ('proprietario', 'gerente', 'operador_campo', 'financeiro')
      AND (
        mt.propriedades_ids IS NULL
        OR p_propriedade_id IS NULL
        OR p_propriedade_id = ANY(mt.propriedades_ids)
      )
  );
$$;

-- Administração do Tenant (Proprietário)
CREATE OR REPLACE FUNCTION public.olho_eh_proprietario_tenant(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.membros_tenant mt
    WHERE mt.usuario_id = auth.uid()
      AND mt.tenant_id = p_tenant_id
      AND mt.ativo = true
      AND mt.papel = 'proprietario'
  );
$$;

-- 4. ATIVAÇÃO DE ROW-LEVEL SECURITY EM TODAS AS TABELAS
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfis_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membros_tenant ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.propriedades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.propriedade_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inscricoes_fiscais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificados_digitais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conectores_ingestao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.centros_operacionais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias_financeiras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parceiros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contas_caixa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lancamentos_financeiros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcelas_financeiras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lancamento_rateios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentos_fiscais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insumos_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documento_fiscal_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regras_aprendizado_nfe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes_rebanho ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_emails_raw ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutacoes_offline_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos_outbox ENABLE ROW LEVEL SECURITY;

-- 5. POLÍTICAS RLS ESSENCIAIS
-- Perfis de Usuário
CREATE POLICY perfis_select_self_or_colleagues ON public.perfis_usuarios
  FOR SELECT USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.membros_tenant mt
      WHERE mt.usuario_id = perfis_usuarios.id
        AND mt.tenant_id IN (SELECT public.olho_meus_tenant_ids())
    )
  );
CREATE POLICY perfis_update_self ON public.perfis_usuarios
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Tenants & Membros
CREATE POLICY tenants_select ON public.tenants
  FOR SELECT USING (id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY tenants_update ON public.tenants
  FOR UPDATE USING (public.olho_eh_proprietario_tenant(id));

CREATE POLICY membros_select ON public.membros_tenant
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY membros_manage ON public.membros_tenant
  FOR ALL USING (public.olho_eh_proprietario_tenant(tenant_id));

-- Categorias Financeiras (universais tenant_id IS NULL visíveis a todos os autenticados)
CREATE POLICY categorias_select ON public.categorias_financeiras
  FOR SELECT USING (
    (auth.uid() IS NOT NULL AND tenant_id IS NULL)
    OR tenant_id IN (SELECT public.olho_meus_tenant_ids())
  );
CREATE POLICY categorias_write ON public.categorias_financeiras
  FOR ALL USING (tenant_id IS NOT NULL AND public.olho_pode_escrever_operacional(tenant_id))
  WITH CHECK (tenant_id IS NOT NULL AND public.olho_pode_escrever_operacional(tenant_id));

-- Tabelas por Tenant (Parceiros, Certificados, Regras, Mutações, Outbox, Emails)
CREATE POLICY parceiros_select ON public.parceiros
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY parceiros_write ON public.parceiros
  FOR ALL USING (public.olho_pode_escrever_operacional(tenant_id))
  WITH CHECK (public.olho_pode_escrever_operacional(tenant_id));

CREATE POLICY certificados_select ON public.certificados_digitais
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY certificados_write ON public.certificados_digitais
  FOR ALL USING (public.olho_eh_proprietario_tenant(tenant_id))
  WITH CHECK (public.olho_eh_proprietario_tenant(tenant_id));

CREATE POLICY regras_nfe_select ON public.regras_aprendizado_nfe
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY regras_nfe_write ON public.regras_aprendizado_nfe
  FOR ALL USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()))
  WITH CHECK (tenant_id IN (SELECT public.olho_meus_tenant_ids()));

CREATE POLICY mutacoes_select ON public.mutacoes_offline_log
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY mutacoes_insert ON public.mutacoes_offline_log
  FOR INSERT WITH CHECK (usuario_id = auth.uid() AND public.olho_pode_escrever_operacional(tenant_id, propriedade_id));

CREATE POLICY emails_raw_select ON public.inbound_emails_raw
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));

CREATE POLICY outbox_select ON public.eventos_outbox
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));

-- Tabelas Escopadas por Propriedade (Leitura p/ membros autorizados + contador; escrita operacional p/ equipe fazenda)
CREATE POLICY propriedades_select ON public.propriedades
  FOR SELECT USING (public.olho_tem_acesso_propriedade(tenant_id, id));
CREATE POLICY propriedades_write ON public.propriedades
  FOR ALL USING (public.olho_eh_proprietario_tenant(tenant_id))
  WITH CHECK (public.olho_eh_proprietario_tenant(tenant_id));

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'propriedade_participantes',
    'inscricoes_fiscais',
    'conectores_ingestao',
    'centros_operacionais',
    'contas_caixa',
    'lancamentos_financeiros',
    'parcelas_financeiras',
    'documentos_fiscais',
    'insumos_estoque',
    'movimentacoes_estoque',
    'movimentacoes_rebanho'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY %I_select ON public.%I FOR SELECT USING (public.olho_tem_acesso_propriedade(tenant_id, propriedade_id));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_write ON public.%I FOR ALL USING (public.olho_pode_escrever_operacional(tenant_id, propriedade_id)) WITH CHECK (public.olho_pode_escrever_operacional(tenant_id, propriedade_id));',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Tabelas filhas diretas (Rateios e Itens de Documento Fiscal)
CREATE POLICY rateios_select ON public.lancamento_rateios
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY rateios_write ON public.lancamento_rateios
  FOR ALL USING (public.olho_pode_escrever_operacional(tenant_id))
  WITH CHECK (public.olho_pode_escrever_operacional(tenant_id));

CREATE POLICY doc_itens_select ON public.documento_fiscal_itens
  FOR SELECT USING (tenant_id IN (SELECT public.olho_meus_tenant_ids()));
CREATE POLICY doc_itens_write ON public.documento_fiscal_itens
  FOR ALL USING (public.olho_pode_escrever_operacional(tenant_id))
  WITH CHECK (public.olho_pode_escrever_operacional(tenant_id));
