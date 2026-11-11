-- =============================================================================
-- OLHO - Gestão Rural | Migration 000005: Documentos Fiscais (Deduplicação 44d),
-- Estoque "Sombra" Automático, Movimentação Rebanho (ADAPEC/SEFAZ) e Sync Offline
-- =============================================================================

-- 5.1 Documentos Fiscais (Entrada E-mail/SEFAZ + Saída NFP-e em <1 min)
CREATE TABLE public.documentos_fiscais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  inscricao_fiscal_id UUID REFERENCES public.inscricoes_fiscais(id) ON DELETE SET NULL,
  direcao public.direcao_documento_fiscal NOT NULL DEFAULT 'entrada',
  -- '55' NF-e/NFP-e, '65' NFC-e, '57' CT-e, 'NFSE' Serviço, 'CUPOM_IA' Foto/Recibo
  modelo VARCHAR(10) NOT NULL DEFAULT '55',
  -- Trava matemática de deduplicação: E-mail + SEFAZ DFe nunca duplicam a mesma nota!
  chave_acesso CHAR(44),
  hash_arquivo_sha256 CHAR(64),
  canal_captura public.canal_captura_fiscal NOT NULL,
  nsu_sefaz VARCHAR(20),
  numero_nota INTEGER,
  serie INTEGER,
  data_emissao TIMESTAMPTZ,
  natureza_operacao TEXT,
  cfop_principal VARCHAR(6),
  emitente_documento VARCHAR(14),
  emitente_nome TEXT,
  emitente_ie VARCHAR(20),
  emitente_uf CHAR(2),
  destinatario_documento VARCHAR(14),
  destinatario_nome TEXT,
  destinatario_ie VARCHAR(20),
  destinatario_uf CHAR(2),
  parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
  valor_produtos NUMERIC(14,2) DEFAULT 0,
  valor_frete NUMERIC(14,2) NOT NULL DEFAULT 0,
  valor_seguro NUMERIC(14,2) NOT NULL DEFAULT 0,
  valor_desconto NUMERIC(14,2) NOT NULL DEFAULT 0,
  valor_funrural_retido NUMERIC(14,2) NOT NULL DEFAULT 0,
  valor_total NUMERIC(14,2) NOT NULL CHECK (valor_total >= 0),
  status_sefaz public.status_sefaz_documento NOT NULL DEFAULT 'xml_completo',
  manifestacao_destinatario public.status_manifestacao_dfe NOT NULL DEFAULT 'sem_manifestacao',
  status_triagem public.status_triagem_documento NOT NULL DEFAULT 'aguardando_confirmacao',
  gateway_external_id TEXT,
  protocolo_autorizacao VARCHAR(30),
  xml_storage_path TEXT,
  pdf_storage_path TEXT,
  -- Resumo em linguagem simples para o Card de 1 Toque + duplicatas extraídas do XML
  resumo_amigavel_ia JSONB NOT NULL DEFAULT '{}'::jsonb,
  erro_processamento TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, chave_acesso)
);

-- Conecta lancamentos_financeiros -> documentos_fiscais
ALTER TABLE public.lancamentos_financeiros
  ADD CONSTRAINT fk_lancamentos_documento_fiscal
  FOREIGN KEY (documento_fiscal_id)
  REFERENCES public.documentos_fiscais(id)
  ON DELETE SET NULL;

-- 5.2 Catálogo de Insumos & Galpão (Alimenta o Estoque "Sombra" mesmo no Modo Essencial)
CREATE TABLE public.insumos_estoque (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  categoria_id UUID REFERENCES public.categorias_financeiras(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  codigo_ncm_padrao VARCHAR(10),
  unidade_controle VARCHAR(20) NOT NULL DEFAULT 'un',
  saldo_atual NUMERIC(14,4) NOT NULL DEFAULT 0,
  estoque_minimo NUMERIC(14,4) DEFAULT 0,
  custo_medio_unitario NUMERIC(14,4) NOT NULL DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.3 Itens do Documento Fiscal (<det> do XML da NF-e)
CREATE TABLE public.documento_fiscal_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  documento_fiscal_id UUID NOT NULL REFERENCES public.documentos_fiscais(id) ON DELETE CASCADE,
  numero_item SMALLINT NOT NULL,
  codigo_produto_fornecedor VARCHAR(60),
  ean_gtin VARCHAR(20),
  descricao_original TEXT NOT NULL,
  ncm VARCHAR(10),
  cfop VARCHAR(6),
  unidade_comercial VARCHAR(20) NOT NULL,
  quantidade_comercial NUMERIC(14,4) NOT NULL CHECK (quantidade_comercial > 0),
  valor_unitario NUMERIC(14,6) NOT NULL CHECK (valor_unitario >= 0),
  valor_total NUMERIC(14,2) NOT NULL CHECK (valor_total >= 0),
  -- Sugestões automáticas do motor de classificação OLHO
  categoria_sugerida_id UUID REFERENCES public.categorias_financeiras(id) ON DELETE SET NULL,
  centro_operacional_sugerido_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  insumo_estoque_id UUID REFERENCES public.insumos_estoque(id) ON DELETE SET NULL,
  fator_conversao_estoque NUMERIC(14,6) NOT NULL DEFAULT 1,
  gera_entrada_estoque BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (documento_fiscal_id, numero_item)
);

-- 5.4 Movimentações de Estoque (Entrada silenciosa por NF-e + Baixa de Campo + Conferência Inicial)
CREATE TABLE public.movimentacoes_estoque (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  insumo_id UUID NOT NULL REFERENCES public.insumos_estoque(id) ON DELETE CASCADE,
  tipo public.tipo_movimentacao_estoque NOT NULL,
  -- +1 para entradas, -1 para consumo/saídas (ou ajuste assinado)
  quantidade NUMERIC(14,4) NOT NULL,
  custo_unitario NUMERIC(14,4) DEFAULT 0,
  documento_fiscal_item_id UUID REFERENCES public.documento_fiscal_itens(id) ON DELETE SET NULL,
  lancamento_financeiro_id UUID REFERENCES public.lancamentos_financeiros(id) ON DELETE SET NULL,
  -- Onde o insumo foi consumido (Pasto, Lote, Talhão, Trator MF 292...)
  centro_operacional_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  data_movimentacao DATE NOT NULL DEFAULT CURRENT_DATE,
  observacoes TEXT,
  client_mutation_id UUID UNIQUE,
  criado_por UUID REFERENCES public.perfis_usuarios(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.5 Memória Inteligente de Classificação de Notas (Aprende com 1 toque do produtor)
CREATE TABLE public.regras_aprendizado_nfe (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fornecedor_documento VARCHAR(14),
  codigo_produto_fornecedor VARCHAR(60),
  ncm_prefixo VARCHAR(8),
  termo_descricao TEXT,
  categoria_destino_id UUID NOT NULL REFERENCES public.categorias_financeiras(id) ON DELETE CASCADE,
  centro_operacional_padrao_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  insumo_destino_id UUID REFERENCES public.insumos_estoque(id) ON DELETE SET NULL,
  fator_conversao_estoque NUMERIC(14,6) NOT NULL DEFAULT 1,
  auto_confirmar BOOLEAN NOT NULL DEFAULT false,
  vezes_aplicada INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.6 Histórico Físico vs. Fiscal do Rebanho (Grupo 23 Planilha OLHO - ADAPEC/SEFAZ/INDEA/IAGRO)
CREATE TABLE public.movimentacoes_rebanho (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  centro_operacional_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  tipo_evento public.tipo_evento_rebanho NOT NULL,
  categoria_era public.categoria_era_rebanho NOT NULL,
  -- +1 soma cabeças na categoria, -1 subtrai cabeças na categoria
  direcao_movimento SMALLINT NOT NULL DEFAULT 1 CHECK (direcao_movimento IN (-1, 1)),
  quantidade_cabecas INTEGER NOT NULL CHECK (quantidade_cabecas > 0),
  peso_medio_kg NUMERIC(10,2) CHECK (peso_medio_kg IS NULL OR peso_medio_kg > 0),
  afeta_saldo_fisico BOOLEAN NOT NULL DEFAULT true,
  afeta_saldo_adapec BOOLEAN NOT NULL DEFAULT false,
  numero_gta VARCHAR(40),
  documento_fiscal_id UUID REFERENCES public.documentos_fiscais(id) ON DELETE SET NULL,
  lancamento_financeiro_id UUID REFERENCES public.lancamentos_financeiros(id) ON DELETE SET NULL,
  data_evento DATE NOT NULL DEFAULT CURRENT_DATE,
  observacoes TEXT,
  client_mutation_id UUID UNIQUE,
  criado_por UUID REFERENCES public.perfis_usuarios(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- View Espelho Rebanho: Curral Físico vs. Ficha Sanitária/Fiscal (ADAPEC/SEFAZ)
CREATE OR REPLACE VIEW public.vw_espelho_rebanho_adapec
WITH (security_invoker = true)
AS
SELECT
  mr.tenant_id,
  mr.propriedade_id,
  mr.categoria_era,
  COALESCE(SUM(CASE WHEN mr.afeta_saldo_fisico THEN mr.direcao_movimento * mr.quantidade_cabecas ELSE 0 END), 0) AS saldo_fisico_campo,
  COALESCE(SUM(CASE WHEN mr.afeta_saldo_adapec THEN mr.direcao_movimento * mr.quantidade_cabecas ELSE 0 END), 0) AS saldo_declarado_adapec,
  COALESCE(SUM(CASE WHEN mr.afeta_saldo_fisico THEN mr.direcao_movimento * mr.quantidade_cabecas ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN mr.afeta_saldo_adapec THEN mr.direcao_movimento * mr.quantidade_cabecas ELSE 0 END), 0) AS divergencia_fisico_vs_fiscal
FROM public.movimentacoes_rebanho mr
GROUP BY mr.tenant_id, mr.propriedade_id, mr.categoria_era;

-- 5.7 Auditoria Bruta de E-mails Recebidos (*@notas.olho.agro)
CREATE TABLE public.inbound_emails_raw (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID REFERENCES public.propriedades(id) ON DELETE SET NULL,
  provider TEXT NOT NULL,
  message_id TEXT NOT NULL UNIQUE,
  remetente TEXT NOT NULL,
  destinatario TEXT NOT NULL,
  assunto TEXT,
  anexos_meta JSONB NOT NULL DEFAULT '[]'::jsonb,
  status_processamento TEXT NOT NULL DEFAULT 'recebido' CHECK (status_processamento IN ('recebido', 'processado', 'sem_anexo_fiscal', 'destinatario_desconhecido', 'erro')),
  erro_detalhe TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.8 Log Idempotente de Mutações Offline-First (PWA & Futuro Mobile Expo)
CREATE TABLE public.mutacoes_offline_log (
  client_mutation_id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID REFERENCES public.propriedades(id) ON DELETE SET NULL,
  usuario_id UUID NOT NULL REFERENCES public.perfis_usuarios(id) ON DELETE CASCADE,
  operacao VARCHAR(60) NOT NULL,
  entidade_id UUID,
  resposta_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  processado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.9 Transactional Outbox (Ganchos p/ WhatsApp, Push, Webhooks e IoT)
CREATE TABLE public.eventos_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID REFERENCES public.propriedades(id) ON DELETE CASCADE,
  tipo_evento VARCHAR(80) NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'processando', 'concluido', 'falha')),
  tentativas SMALLINT NOT NULL DEFAULT 0,
  disponivel_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  processado_em TIMESTAMPTZ,
  ultimo_erro TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Buckets privados no Supabase Storage (quando o schema storage estiver disponível)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES
      ('documentos-fiscais', 'documentos-fiscais', false),
      ('comprovantes-financeiros', 'comprovantes-financeiros', false),
      ('certificados-a1', 'certificados-a1', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
