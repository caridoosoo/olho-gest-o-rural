-- =============================================================================
-- OLHO - Gestão Rural | Migration 000004: Financeiro "Pé no Barro",
-- Suprimento de Caixa do Gerente, Retenção FUNRURAL/SENAR e Rateios
-- =============================================================================

-- 4.1 Contas e Caixas (Bancos + Suprimento de Caixa na Mão do Vaqueiro/Gerente)
CREATE TABLE public.contas_caixa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  -- NULL quando uma mesma conta bancária do produtor PF atende mais de uma fazenda (Bloco 0050 LCDPR)
  propriedade_id UUID REFERENCES public.propriedades(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  tipo public.tipo_conta_caixa NOT NULL DEFAULT 'banco',
  responsavel_usuario_id UUID REFERENCES public.perfis_usuarios(id) ON DELETE SET NULL,
  -- Dados opcionais p/ Bloco 0050 do LCDPR
  codigo_banco_febraban VARCHAR(5),
  nome_instituicao TEXT,
  agencia VARCHAR(10),
  conta_numero VARCHAR(20),
  pais_iso CHAR(3) NOT NULL DEFAULT 'BRA',
  saldo_inicial NUMERIC(14,2) NOT NULL DEFAULT 0,
  data_saldo_inicial DATE NOT NULL DEFAULT CURRENT_DATE,
  padrao BOOLEAN NOT NULL DEFAULT false,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4.2 Lançamentos Financeiros (Fato Gerador: Quantidade x Valor Unitário = Total)
CREATE TABLE public.lancamentos_financeiros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  natureza public.natureza_financeira NOT NULL,
  origem public.origem_lancamento NOT NULL DEFAULT 'manual',
  status_aprovacao public.status_aprovacao_lancamento NOT NULL DEFAULT 'confirmado',
  categoria_id UUID NOT NULL REFERENCES public.categorias_financeiras(id),
  parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
  centro_operacional_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  -- FK para documentos_fiscais adicionada na Migration 000005
  documento_fiscal_id UUID,
  descricao TEXT NOT NULL,
  data_competencia DATE NOT NULL DEFAULT CURRENT_DATE,
  -- Essência validada da Planilha OLHO
  quantidade NUMERIC(14,4) NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  unidade VARCHAR(20),
  valor_unitario NUMERIC(14,4) CHECK (valor_unitario IS NULL OR valor_unitario >= 0),
  valor_total NUMERIC(14,2) NOT NULL CHECK (valor_total >= 0),
  -- Governança Contábil Silenciosa (editável pelo contador sem corromper o caixa operacional)
  compoe_lcdpr BOOLEAN NOT NULL DEFAULT true,
  -- 1: Nota Fiscal, 2: Fatura, 3: Recibo, 4: Contrato, 5: Folha Pagamento, 6: Outros
  tipo_documento_lcdpr SMALLINT DEFAULT 6 CHECK (tipo_documento_lcdpr BETWEEN 1 AND 6),
  numero_documento_ref VARCHAR(60),
  anexo_storage_path TEXT,
  observacoes TEXT,
  -- Idempotência Offline-First
  client_mutation_id UUID UNIQUE,
  criado_por UUID REFERENCES public.perfis_usuarios(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- 4.3 Parcelas Financeiras (Regime de Caixa do LCDPR + Retenção FUNRURAL/SENAR na Fonte)
CREATE TABLE public.parcelas_financeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  lancamento_id UUID NOT NULL REFERENCES public.lancamentos_financeiros(id) ON DELETE CASCADE,
  numero_parcela SMALLINT NOT NULL DEFAULT 1 CHECK (numero_parcela >= 1),
  total_parcelas SMALLINT NOT NULL DEFAULT 1 CHECK (total_parcelas >= 1),
  data_vencimento DATE NOT NULL,
  -- Data efetiva da liquidação financeira (base estrita para o Livro Caixa / LCDPR!)
  data_pagamento DATE,
  valor_parcela NUMERIC(14,2) NOT NULL CHECK (valor_parcela >= 0),
  juros_multa NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (juros_multa >= 0),
  desconto NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (desconto >= 0),
  -- Ajuste Crítico do Agro: retenção de FUNRURAL / SENAR / Fundos Estaduais pelo frigorífico/cerealista
  valor_retencao_imposto NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (valor_retencao_imposto >= 0),
  detalhe_retencao_imposto JSONB NOT NULL DEFAULT '{}'::jsonb,
  valor_pago NUMERIC(14,2) CHECK (valor_pago IS NULL OR valor_pago >= 0),
  status public.status_parcela_financeira NOT NULL DEFAULT 'pendente',
  forma_pagamento public.forma_pagamento_tipo,
  conta_caixa_id UUID REFERENCES public.contas_caixa(id) ON DELETE SET NULL,
  -- Preenchido quando natureza = 'transferencia_interna' (ex: Banco -> Suprimento do Vaqueiro)
  conta_destino_suprimento_id UUID REFERENCES public.contas_caixa(id) ON DELETE SET NULL,
  linha_digitavel_ou_pix TEXT,
  client_mutation_id UUID UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4.4 Rateio Multi-Centro / Multi-Categoria (quando 1 NF-e atende vários pastos/máquinas)
CREATE TABLE public.lancamento_rateios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  lancamento_id UUID NOT NULL REFERENCES public.lancamentos_financeiros(id) ON DELETE CASCADE,
  categoria_id UUID NOT NULL REFERENCES public.categorias_financeiras(id),
  centro_operacional_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  percentual NUMERIC(6,3) CHECK (percentual IS NULL OR (percentual > 0 AND percentual <= 100)),
  valor NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- View executiva "Lucro no Bolso" (Regime de Caixa por Mês/Propriedade) respeitando RLS do chamador
CREATE OR REPLACE VIEW public.vw_resumo_caixa_mensal
WITH (security_invoker = true)
AS
SELECT
  pf.tenant_id,
  pf.propriedade_id,
  date_trunc('month', pf.data_pagamento)::date AS mes_referencia,
  COALESCE(SUM(CASE WHEN lf.natureza = 'receita' THEN pf.valor_parcela ELSE 0 END), 0) AS receita_bruta,
  COALESCE(SUM(CASE WHEN lf.natureza = 'receita' THEN pf.valor_retencao_imposto ELSE 0 END), 0) AS impostos_retidos_fonte,
  COALESCE(SUM(CASE WHEN lf.natureza = 'receita' THEN COALESCE(pf.valor_pago, 0) ELSE 0 END), 0) AS entradas_liquidas_caixa,
  COALESCE(SUM(CASE WHEN lf.natureza = 'despesa' AND lf.compoe_lcdpr = true THEN COALESCE(pf.valor_pago, 0) ELSE 0 END), 0) AS saidas_atividade_rural,
  COALESCE(SUM(CASE WHEN lf.natureza = 'despesa' AND lf.compoe_lcdpr = false THEN COALESCE(pf.valor_pago, 0) ELSE 0 END), 0) AS saidas_nao_dedutiveis_pessoais,
  COALESCE(SUM(CASE WHEN lf.natureza = 'receita' THEN COALESCE(pf.valor_pago, 0) ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN lf.natureza = 'despesa' AND lf.compoe_lcdpr = true THEN COALESCE(pf.valor_pago, 0) ELSE 0 END), 0) AS resultado_liquido_fazenda
FROM public.parcelas_financeiras pf
JOIN public.lancamentos_financeiros lf ON lf.id = pf.lancamento_id
WHERE pf.status = 'pago'
  AND pf.data_pagamento IS NOT NULL
  AND lf.status_aprovacao = 'confirmado'
  AND lf.deleted_at IS NULL
GROUP BY pf.tenant_id, pf.propriedade_id, date_trunc('month', pf.data_pagamento)::date;
