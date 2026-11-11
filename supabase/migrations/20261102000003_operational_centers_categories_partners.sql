-- =============================================================================
-- OLHO - Gestão Rural | Migration 000003: Centros Operacionais Híbridos,
-- Categorias "Pé no Barro" -> LCDPR e Parceiros de Negócio
-- =============================================================================

-- 3.1 Centros Operacionais (Abstração Polimórfica: Pasto, Lote, Talhão, Safra/ILP, Máquina, Veículo)
CREATE TABLE public.centros_operacionais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.centros_operacionais(id) ON DELETE SET NULL,
  tipo public.tipo_centro_operacional NOT NULL,
  nome TEXT NOT NULL,
  codigo VARCHAR(30),
  area_ha NUMERIC(12,2) CHECK (area_ha IS NULL OR area_ha >= 0),
  geometria_geojson JSONB,
  -- Metadados tipados no domínio (ex: horímetro/placa p/ máquinas, cultura/ciclo p/ lavoura, finalidade p/ lote)
  metadados JSONB NOT NULL DEFAULT '{}'::jsonb,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- 3.2 Categorias Financeiras (Linguagem Simples na Tela + Mapeamento Silencioso LCDPR)
CREATE TABLE public.categorias_financeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- tenant_id NULL = Categoria padrão universal do OLHO (seed.sql); preenchido = personalizada da conta
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.categorias_financeiras(id) ON DELETE SET NULL,
  codigo_referencia VARCHAR(12),
  nome_exibicao TEXT NOT NULL,
  descricao_ajuda TEXT,
  natureza public.natureza_financeira NOT NULL,
  escopo_produtivo public.escopo_produtivo_categoria NOT NULL DEFAULT 'todos',
  -- Preserva a lógica da Planilha OLHO: Quantidade x Valor Unitário = Total
  pede_quantidade_unidade BOOLEAN NOT NULL DEFAULT false,
  unidade_sugerida VARCHAR(20),
  sugere_entrada_estoque BOOLEAN NOT NULL DEFAULT false,
  -- Governança Contábil Invisível (LCDPR Receita Federal)
  compoe_lcdpr BOOLEAN NOT NULL DEFAULT true,
  -- 1 = Receita Atividade Rural; 2 = Despesas Custeio e Investimentos; 3 = Produtos Entregues/Adiantamento; NULL = Fora do LCDPR
  lcdpr_tipo_registro SMALLINT CHECK (lcdpr_tipo_registro IS NULL OR lcdpr_tipo_registro IN (1, 2, 3)),
  icone VARCHAR(40) NOT NULL DEFAULT 'wallet',
  cor_hex CHAR(7) NOT NULL DEFAULT '#1B5E20',
  ordem SMALLINT NOT NULL DEFAULT 100,
  sistema_bloqueado BOOLEAN NOT NULL DEFAULT false,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3.3 Parceiros (Fornecedores, Frigoríficos, Cerealistas, Diaristas, Prestadores)
CREATE TABLE public.parceiros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome_fantasia TEXT NOT NULL,
  razao_social TEXT,
  tipo_documento public.tipo_documento_identificacao NOT NULL DEFAULT 'SEM_DOC',
  documento VARCHAR(14),
  inscricao_estadual VARCHAR(20),
  municipio TEXT,
  uf CHAR(2),
  telefone_whatsapp VARCHAR(20),
  email TEXT,
  papeis TEXT[] NOT NULL DEFAULT ARRAY['fornecedor']::TEXT[],
  -- Memória de 1 Toque: lembra a categoria padrão deste fornecedor nas próximas notas!
  categoria_padrao_id UUID REFERENCES public.categorias_financeiras(id) ON DELETE SET NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
