-- =============================================================================
-- OLHO - Gestão Rural | Migration 000001: Extensões, Funções Base e Enums
-- Compatível com Supabase Cloud e Supabase CLI Local (PostgreSQL 15+)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- Função padrão para atualização automática de updated_at
CREATE OR REPLACE FUNCTION public.trigger_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Enums de Identidade, Acesso e Perfil da Propriedade
CREATE TYPE public.papel_membro_tenant AS ENUM (
  'proprietario',
  'gerente',
  'operador_campo',
  'financeiro',
  'contador'
);

CREATE TYPE public.perfil_produtivo_fazenda AS ENUM (
  'pecuaria',
  'lavoura',
  'misto'
);

CREATE TYPE public.modo_interface_fazenda AS ENUM (
  'essencial',
  'completo'
);

CREATE TYPE public.tipo_exploracao_imovel AS ENUM (
  'individual',
  'condominio',
  'arrendamento',
  'parceria',
  'comodato'
);

-- Mapeamento direto para o Bloco 0045 do LCDPR (Receita Federal)
CREATE TYPE public.tipo_vinculo_participante_lcdpr AS ENUM (
  'condomino',            -- 1 - Condômino
  'arrendador',           -- 2 - Arrendador
  'parceiro_outorgante',  -- 3 - Parceiro Outorgante (cedente)
  'parceiro_outorgado',   -- 4 - Parceiro Outorgado
  'comodante'             -- 5 - Comodante
);

-- 2. Enums Fiscais, Certificados e Conectores
CREATE TYPE public.tipo_documento_identificacao AS ENUM (
  'CPF',
  'CNPJ',
  'ESTRANGEIRO',
  'SEM_DOC'
);

CREATE TYPE public.regime_funrural_tipo AS ENUM (
  'comercializacao',
  'folha_pagamento'
);

CREATE TYPE public.ambiente_sefaz_tipo AS ENUM (
  'homologacao',
  'producao'
);

CREATE TYPE public.status_certificado_digital AS ENUM (
  'ativo',
  'vencendo',
  'expirado',
  'erro_validacao'
);

CREATE TYPE public.canal_conector_ingestao AS ENUM (
  'sefaz_dfe',
  'gmail_oauth2',
  'outlook_oauth2',
  'imap_generico'
);

CREATE TYPE public.status_conector_ingestao AS ENUM (
  'ativo',
  'pausado',
  'requer_reautenticacao',
  'erro'
);

-- 3. Enums Operacionais Híbridos (Pecuária + Lavoura + ILP + Máquinas)
CREATE TYPE public.tipo_centro_operacional AS ENUM (
  'pasto',
  'lote_rebanho',
  'talhao_lavoura',
  'safra_cultura',
  'maquina_implemento',
  'veiculo',
  'benfeitoria',
  'administrativo'
);

-- 4. Enums Financeiros "Pé no Barro" & Suprimento de Caixa
CREATE TYPE public.natureza_financeira AS ENUM (
  'despesa',
  'receita',
  'transferencia_interna'
);

CREATE TYPE public.escopo_produtivo_categoria AS ENUM (
  'todos',
  'pecuaria',
  'lavoura'
);

CREATE TYPE public.tipo_conta_caixa AS ENUM (
  'banco',
  'suprimento_caixa',
  'dinheiro_especie'
);

CREATE TYPE public.origem_lancamento AS ENUM (
  'manual',
  'nfe_automatica',
  'email_ia',
  'whatsapp_bot',
  'nfpe_emitida'
);

CREATE TYPE public.status_aprovacao_lancamento AS ENUM (
  'aguardando_confirmacao',
  'confirmado',
  'ignorado'
);

CREATE TYPE public.status_parcela_financeira AS ENUM (
  'pendente',
  'pago',
  'cancelado'
);

CREATE TYPE public.forma_pagamento_tipo AS ENUM (
  'pix',
  'boleto',
  'dinheiro',
  'transferencia',
  'cartao',
  'cheque',
  'barter'
);

-- 5. Enums de Documentos Fiscais, Estoque Sombra e Rebanho (ADAPEC/SEFAZ)
CREATE TYPE public.direcao_documento_fiscal AS ENUM (
  'entrada',
  'saida'
);

CREATE TYPE public.canal_captura_fiscal AS ENUM (
  'inbound_email',
  'sefaz_dfe',
  'oauth_imap',
  'upload_manual',
  'whatsapp',
  'emissao_olho'
);

CREATE TYPE public.status_sefaz_documento AS ENUM (
  'resumo_dfe',
  'xml_completo',
  'em_processamento',
  'autorizada',
  'cancelada',
  'rejeitada',
  'denegada'
);

CREATE TYPE public.status_manifestacao_dfe AS ENUM (
  'sem_manifestacao',
  'ciencia',
  'confirmada',
  'desconhecida',
  'operacao_nao_realizada'
);

CREATE TYPE public.status_triagem_documento AS ENUM (
  'aguardando_xml_completo',
  'aguardando_confirmacao',
  'processada',
  'ignorada',
  'erro'
);

CREATE TYPE public.tipo_movimentacao_estoque AS ENUM (
  'entrada_nfe',
  'entrada_manual',
  'consumo_campo',
  'conferencia_inicial',
  'ajuste_inventario'
);

CREATE TYPE public.tipo_evento_rebanho AS ENUM (
  'nascimento',
  'morte_perda',
  'compra',
  'venda',
  'mudanca_era',
  'declaracao_adapec',
  'ajuste_contagem'
);

CREATE TYPE public.categoria_era_rebanho AS ENUM (
  'bezerro',
  'bezerra',
  'garrote',
  'novilha',
  'boi_magro',
  'boi_gordo',
  'vaca',
  'touro'
);
