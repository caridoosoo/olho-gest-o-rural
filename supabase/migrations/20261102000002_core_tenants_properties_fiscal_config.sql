-- =============================================================================
-- OLHO - Gestão Rural | Migration 000002: Core Multi-Tenant, Fazendas,
-- Participantes LCDPR (Bloco 0045), Inscrições Estaduais, Certificados e Conectores
-- =============================================================================

-- 1.1 Tenants (Grupo Familiar / Conta Principal)
CREATE TABLE public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  plano TEXT NOT NULL DEFAULT 'essencial' CHECK (plano IN ('essencial', 'gestao', 'enterprise')),
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 Perfis de Usuários (espelhando auth.users do Supabase)
CREATE TABLE public.perfis_usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo TEXT NOT NULL,
  telefone_whatsapp VARCHAR(20) UNIQUE,
  escala_visual TEXT NOT NULL DEFAULT 'normal' CHECK (escala_visual IN ('normal', 'grande', 'extra_grande')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger automático para criar perfil quando um usuário se cadastra no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfis_usuarios (id, nome_completo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'nome_completo', split_part(COALESCE(NEW.email, 'Produtor'), '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 1.3 Membros do Tenant (RBAC simples + acesso dedicado do Contador)
CREATE TABLE public.membros_tenant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL REFERENCES public.perfis_usuarios(id) ON DELETE CASCADE,
  papel public.papel_membro_tenant NOT NULL DEFAULT 'proprietario',
  -- NULL = acesso a todas as propriedades do tenant; array preenchido restringe por fazenda
  propriedades_ids UUID[] DEFAULT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, usuario_id)
);

-- 1.4 Propriedades Rurais (Fazendas + Perfil Produtivo + Maturidade UI + Bloco 0040/0045 LCDPR)
CREATE TABLE public.propriedades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  municipio TEXT,
  uf CHAR(2) NOT NULL,
  area_total_ha NUMERIC(12,2) CHECK (area_total_ha IS NULL OR area_total_ha >= 0),
  perfil_produtivo public.perfil_produtivo_fazenda NOT NULL DEFAULT 'pecuaria',
  modo_interface public.modo_interface_fazenda NOT NULL DEFAULT 'essencial',
  modulos_ativos JSONB NOT NULL DEFAULT '{
    "suprimento_caixa": true,
    "estoque": false,
    "maquinas": false,
    "rebanho_detalhado": false,
    "lavoura_talhoes": false,
    "lcdpr_contador": true
  }'::jsonb,
  -- Controle da transição do Estoque "Sombra" para o módulo Galpão visível
  estoque_conferencia_inicial_pendente BOOLEAN NOT NULL DEFAULT true,
  -- Endereço exclusivo para recebimento automático de XML/PDF (ex: fazenda-vida-nova@notas.olho.agro)
  email_inbound_slug VARCHAR(80) NOT NULL UNIQUE,
  -- Dados fiscais do imóvel rural (Bloco 0040 / 0045 LCDPR - opcionais no onboarding inicial)
  cib_nirf VARCHAR(20),
  incra_ccir VARCHAR(20),
  caepf VARCHAR(20),
  tipo_exploracao public.tipo_exploracao_imovel NOT NULL DEFAULT 'individual',
  participacao_titular_pct NUMERIC(5,2) NOT NULL DEFAULT 100.00 CHECK (participacao_titular_pct > 0 AND participacao_titular_pct <= 100),
  -- Snapshot rápido JSONB + tabela relacional propriedade_participantes p/ Bloco 0045 do LCDPR
  participantes_exploracao JSONB NOT NULL DEFAULT '[]'::jsonb,
  modelo_demonstracao BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- 1.5 Participantes de Condomínio, Parceria ou Arrendamento (Bloco 0045 LCDPR Estrito)
CREATE TABLE public.propriedade_participantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  cpf_cnpj VARCHAR(14) NOT NULL,
  nome_razao_social TEXT NOT NULL,
  tipo_vinculo public.tipo_vinculo_participante_lcdpr NOT NULL,
  percentual NUMERIC(5,2) NOT NULL CHECK (percentual > 0 AND percentual <= 100),
  data_inicio DATE,
  data_fim DATE,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (propriedade_id, cpf_cnpj, tipo_vinculo)
);

-- 2.1 Inscrições Fiscais (Produtor Rural PF com CPF + IE ou PJ com CNPJ)
CREATE TABLE public.inscricoes_fiscais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  tipo_documento public.tipo_documento_identificacao NOT NULL DEFAULT 'CPF' CHECK (tipo_documento IN ('CPF', 'CNPJ')),
  documento VARCHAR(14) NOT NULL,
  inscricao_estadual VARCHAR(20),
  nome_razao_social TEXT NOT NULL,
  uf CHAR(2) NOT NULL,
  regime_funrural public.regime_funrural_tipo NOT NULL DEFAULT 'comercializacao',
  ambiente_sefaz public.ambiente_sefaz_tipo NOT NULL DEFAULT 'homologacao',
  serie_nfpe_padrao INTEGER NOT NULL DEFAULT 1,
  proximo_numero_nfpe INTEGER NOT NULL DEFAULT 1,
  gateway_provider TEXT NOT NULL DEFAULT 'mock' CHECK (gateway_provider IN ('mock', 'nuvem_fiscal', 'focus_nfe', 'tecnospeed')),
  gateway_external_id TEXT,
  principal BOOLEAN NOT NULL DEFAULT true,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2.2 Certificados Digitais A1 (.pfx guardado criptografado no Storage privado)
CREATE TABLE public.certificados_digitais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  inscricao_fiscal_id UUID REFERENCES public.inscricoes_fiscais(id) ON DELETE SET NULL,
  documento_titular VARCHAR(14) NOT NULL,
  arquivo_storage_path TEXT NOT NULL,
  senha_cifrada TEXT NOT NULL,
  emitido_para_cn TEXT,
  serial_number_hex TEXT,
  valido_de TIMESTAMPTZ,
  valido_ate TIMESTAMPTZ NOT NULL,
  status public.status_certificado_digital NOT NULL DEFAULT 'ativo',
  ultimo_erro TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2.3 Conectores de Ingestão Automática (SEFAZ Distribuição DFe por NSU e OAuth2/IMAP)
CREATE TABLE public.conectores_ingestao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  propriedade_id UUID NOT NULL REFERENCES public.propriedades(id) ON DELETE CASCADE,
  inscricao_fiscal_id UUID REFERENCES public.inscricoes_fiscais(id) ON DELETE CASCADE,
  canal public.canal_conector_ingestao NOT NULL,
  -- Ponteiro oficial SEFAZ Distribuição DFe (15 dígitos zero-padded)
  ultimo_nsu VARCHAR(20) NOT NULL DEFAULT '000000000000000',
  max_nsu VARCHAR(20) DEFAULT '000000000000000',
  -- Proteção contra cStat 656 (Consumo Indevido - quarentena obrigatória de 60 minutos da SEFAZ)
  proxima_consulta_permitida_em TIMESTAMPTZ,
  email_conectado TEXT,
  credenciais_cifradas TEXT,
  ultimo_cursor_email TEXT,
  status public.status_conector_ingestao NOT NULL DEFAULT 'ativo',
  ultimo_erro TEXT,
  ultima_execucao_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
