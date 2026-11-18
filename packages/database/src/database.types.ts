import type {
  AmbienteSefaz,
  CanalCapturaFiscal,
  CategoriaEraRebanho,
  DirecaoDocumentoFiscal,
  EscopoProdutivoCategoria,
  FormaPagamento,
  ModoInterfaceFazenda,
  NaturezaFinanceira,
  OrigemLancamento,
  PapelMembroTenant,
  PerfilProdutivoFazenda,
  RegimeFunrural,
  StatusAprovacaoLancamento,
  StatusManifestacaoDfe,
  StatusParcelaFinanceira,
  StatusSefazDocumento,
  StatusTriagemDocumento,
  TipoCentroOperacional,
  TipoContaCaixa,
  TipoDocumentoIdentificacao,
  TipoEventoRebanho,
  TipoExploracaoImovel,
  TipoVinculoParticipanteLcdpr,
} from '@olho/shared';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDef<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface ModulosAtivosFazenda {
  suprimento_caixa: boolean;
  estoque: boolean;
  maquinas: boolean;
  rebanho_detalhado: boolean;
  lavoura_talhoes: boolean;
  lcdpr_contador: boolean;
}

export interface ParticipanteExploracaoJson {
  cpf_cnpj: string;
  nome_razao_social: string;
  tipo_vinculo: TipoVinculoParticipanteLcdpr;
  percentual: number;
}

export interface Database {
  public: {
    Tables: {
      tenants: TableDef<{
        id: string;
        nome: string;
        plano: 'essencial' | 'gestao' | 'enterprise';
        ativo: boolean;
        allow_support_access?: boolean;
        created_at: string;
        updated_at: string;
      }>;
      perfis_usuarios: TableDef<{
        id: string;
        nome_completo: string;
        telefone_whatsapp: string | null;
        escala_visual: 'normal' | 'grande' | 'extra_grande';
        role?: 'user' | 'super_admin';
        created_at: string;
        updated_at: string;
      }>;
      membros_tenant: TableDef<{
        id: string;
        tenant_id: string;
        usuario_id: string;
        papel: PapelMembroTenant;
        propriedades_ids: string[] | null;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      propriedades: TableDef<{
        id: string;
        tenant_id: string;
        nome: string;
        municipio: string | null;
        uf: string;
        area_total_ha: number | null;
        perfil_produtivo: PerfilProdutivoFazenda;
        modo_interface: ModoInterfaceFazenda;
        modulos_ativos: ModulosAtivosFazenda | Json;
        estoque_conferencia_inicial_pendente: boolean;
        email_inbound_slug: string;
        cib_nirf: string | null;
        incra_ccir: string | null;
        caepf: string | null;
        tipo_exploracao: TipoExploracaoImovel;
        participacao_titular_pct: number;
        participantes_exploracao: ParticipanteExploracaoJson[] | Json;
        modelo_demonstracao: boolean;
        allow_support_access?: boolean;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
      }>;
      propriedade_participantes: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        cpf_cnpj: string;
        nome_razao_social: string;
        tipo_vinculo: TipoVinculoParticipanteLcdpr;
        percentual: number;
        data_inicio: string | null;
        data_fim: string | null;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      inscricoes_fiscais: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        tipo_documento: 'CPF' | 'CNPJ';
        documento: string;
        inscricao_estadual: string | null;
        nome_razao_social: string;
        uf: string;
        regime_funrural: RegimeFunrural;
        ambiente_sefaz: AmbienteSefaz;
        serie_nfpe_padrao: number;
        proximo_numero_nfpe: number;
        gateway_provider: 'mock' | 'nuvem_fiscal' | 'focus_nfe' | 'tecnospeed';
        gateway_external_id: string | null;
        principal: boolean;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      certificados_digitais: TableDef<{
        id: string;
        tenant_id: string;
        inscricao_fiscal_id: string | null;
        documento_titular: string;
        arquivo_storage_path: string;
        senha_cifrada: string;
        emitido_para_cn: string | null;
        serial_number_hex: string | null;
        valido_de: string | null;
        valido_ate: string;
        status: 'ativo' | 'expirado' | 'revogado' | 'erro_senha';
        ultimo_erro: string | null;
        created_at: string;
        updated_at: string;
      }>;
      conectores_ingestao: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        inscricao_fiscal_id: string | null;
        canal: 'sefaz_dfe' | 'gmail_oauth' | 'outlook_oauth' | 'imap';
        ultimo_nsu: string;
        max_nsu: string | null;
        proxima_consulta_permitida_em: string | null;
        email_conectado: string | null;
        credenciais_cifradas: string | null;
        ultimo_cursor_email: string | null;
        status: 'ativo' | 'pausado' | 'aguardando_janela_sefaz' | 'erro_autenticacao';
        ultimo_erro: string | null;
        ultima_execucao_em: string | null;
        created_at: string;
        updated_at: string;
      }>;
      centros_operacionais: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        parent_id: string | null;
        tipo: TipoCentroOperacional;
        nome: string;
        codigo: string | null;
        area_ha: number | null;
        geometria_geojson: Json | null;
        metadados: Json;
        ativo: boolean;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
      }>;
      categorias_financeiras: TableDef<{
        id: string;
        tenant_id: string | null;
        parent_id: string | null;
        codigo_referencia: string | null;
        nome_exibicao: string;
        descricao_ajuda: string | null;
        natureza: NaturezaFinanceira;
        escopo_produtivo: EscopoProdutivoCategoria;
        pede_quantidade_unidade: boolean;
        unidade_sugerida: string | null;
        sugere_entrada_estoque: boolean;
        compoe_lcdpr: boolean;
        lcdpr_tipo_registro: 1 | 2 | 3 | null;
        icone: string;
        cor_hex: string;
        ordem: number;
        sistema_bloqueado: boolean;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      parceiros: TableDef<{
        id: string;
        tenant_id: string;
        nome_fantasia: string;
        razao_social: string | null;
        tipo_documento: TipoDocumentoIdentificacao;
        documento: string | null;
        inscricao_estadual: string | null;
        municipio: string | null;
        uf: string | null;
        telefone_whatsapp: string | null;
        email: string | null;
        papeis: string[];
        categoria_padrao_id: string | null;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      contas_caixa: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string | null;
        nome: string;
        tipo: TipoContaCaixa;
        responsavel_usuario_id: string | null;
        codigo_banco_febraban: string | null;
        nome_instituicao: string | null;
        agencia: string | null;
        conta_numero: string | null;
        pais_iso: string;
        saldo_inicial: number;
        data_saldo_inicial: string;
        padrao: boolean;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      lancamentos_financeiros: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        natureza: NaturezaFinanceira;
        origem: OrigemLancamento;
        status_aprovacao: StatusAprovacaoLancamento;
        categoria_id: string;
        parceiro_id: string | null;
        centro_operacional_id: string | null;
        documento_fiscal_id: string | null;
        descricao: string;
        data_competencia: string;
        quantidade: number;
        unidade: string | null;
        valor_unitario: number | null;
        valor_total: number;
        compoe_lcdpr: boolean;
        tipo_documento_lcdpr: number | null;
        numero_documento_ref: string | null;
        anexo_storage_path: string | null;
        observacoes: string | null;
        client_mutation_id: string | null;
        criado_por: string | null;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
      }>;
      parcelas_financeiras: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        lancamento_id: string;
        numero_parcela: number;
        total_parcelas: number;
        data_vencimento: string;
        data_pagamento: string | null;
        valor_parcela: number;
        juros_multa: number;
        desconto: number;
        valor_retencao_imposto: number;
        detalhe_retencao_imposto: Json;
        valor_pago: number | null;
        status: StatusParcelaFinanceira;
        forma_pagamento: FormaPagamento | null;
        conta_caixa_id: string | null;
        conta_destino_suprimento_id: string | null;
        linha_digitavel_ou_pix: string | null;
        client_mutation_id: string | null;
        created_at: string;
        updated_at: string;
      }>;
      lancamento_rateios: TableDef<{
        id: string;
        tenant_id: string;
        lancamento_id: string;
        categoria_id: string;
        centro_operacional_id: string | null;
        percentual: number | null;
        valor: number;
        created_at: string;
      }>;
      documentos_fiscais: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        inscricao_fiscal_id: string | null;
        direcao: DirecaoDocumentoFiscal;
        modelo: string;
        chave_acesso: string | null;
        hash_arquivo_sha256: string | null;
        canal_captura: CanalCapturaFiscal;
        nsu_sefaz: string | null;
        numero_nota: number | null;
        serie: number | null;
        data_emissao: string | null;
        natureza_operacao: string | null;
        cfop_principal: string | null;
        emitente_documento: string | null;
        emitente_nome: string | null;
        emitente_ie: string | null;
        emitente_uf: string | null;
        destinatario_documento: string | null;
        destinatario_nome: string | null;
        destinatario_ie: string | null;
        destinatario_uf: string | null;
        parceiro_id: string | null;
        valor_produtos: number | null;
        valor_frete: number;
        valor_seguro: number;
        valor_desconto: number;
        valor_funrural_retido: number;
        valor_total: number;
        status_sefaz: StatusSefazDocumento;
        manifestacao_destinatario: StatusManifestacaoDfe;
        status_triagem: StatusTriagemDocumento;
        gateway_external_id: string | null;
        protocolo_autorizacao: string | null;
        xml_storage_path: string | null;
        pdf_storage_path: string | null;
        resumo_amigavel_ia: Json;
        erro_processamento: string | null;
        created_at: string;
        updated_at: string;
      }>;
      insumos_estoque: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        categoria_id: string | null;
        nome: string;
        codigo_ncm_padrao: string | null;
        unidade_controle: string;
        saldo_atual: number;
        estoque_minimo: number | null;
        custo_medio_unitario: number;
        ativo: boolean;
        created_at: string;
        updated_at: string;
      }>;
      documento_fiscal_itens: TableDef<{
        id: string;
        tenant_id: string;
        documento_fiscal_id: string;
        numero_item: number;
        codigo_produto_fornecedor: string | null;
        ean_gtin: string | null;
        descricao_original: string;
        ncm: string | null;
        cfop: string | null;
        unidade_comercial: string;
        quantidade_comercial: number;
        valor_unitario: number;
        valor_total: number;
        categoria_sugerida_id: string | null;
        centro_operacional_sugerido_id: string | null;
        insumo_estoque_id: string | null;
        fator_conversao_estoque: number;
        gera_entrada_estoque: boolean;
        created_at: string;
      }>;
      movimentacoes_estoque: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        insumo_id: string;
        tipo:
          | 'entrada_nfe'
          | 'entrada_manual'
          | 'consumo_operacional'
          | 'ajuste_conferencia'
          | 'perda';
        quantidade: number;
        custo_unitario: number | null;
        documento_fiscal_item_id: string | null;
        lancamento_financeiro_id: string | null;
        centro_operacional_id: string | null;
        data_movimentacao: string;
        observacoes: string | null;
        client_mutation_id: string | null;
        criado_por: string | null;
        created_at: string;
      }>;
      regras_aprendizado_nfe: TableDef<{
        id: string;
        tenant_id: string;
        fornecedor_documento: string | null;
        codigo_produto_fornecedor: string | null;
        ncm_prefixo: string | null;
        termo_descricao: string | null;
        categoria_destino_id: string;
        centro_operacional_padrao_id: string | null;
        insumo_destino_id: string | null;
        fator_conversao_estoque: number;
        auto_confirmar: boolean;
        vezes_aplicada: number;
        created_at: string;
        updated_at: string;
      }>;
      movimentacoes_rebanho: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        centro_operacional_id: string | null;
        tipo_evento: TipoEventoRebanho;
        categoria_era: CategoriaEraRebanho;
        direcao_movimento: 1 | -1;
        quantidade_cabecas: number;
        peso_medio_kg: number | null;
        afeta_saldo_fisico: boolean;
        afeta_saldo_adapec: boolean;
        numero_gta: string | null;
        documento_fiscal_id: string | null;
        lancamento_financeiro_id: string | null;
        data_evento: string;
        observacoes: string | null;
        client_mutation_id: string | null;
        criado_por: string | null;
        created_at: string;
        updated_at: string;
      }>;
      inbound_emails_raw: TableDef<{
        id: string;
        tenant_id: string | null;
        propriedade_id: string | null;
        provider: string;
        message_id: string;
        remetente: string;
        destinatario: string;
        assunto: string | null;
        anexos_meta: Json;
        status_processamento:
          | 'recebido'
          | 'processado'
          | 'sem_anexo_fiscal'
          | 'destinatario_desconhecido'
          | 'erro';
        erro_detalhe: string | null;
        created_at: string;
      }>;
      mutacoes_offline_log: TableDef<{
        client_mutation_id: string;
        tenant_id: string;
        propriedade_id: string | null;
        usuario_id: string;
        operacao: string;
        entidade_id: string | null;
        resposta_snapshot: Json;
        processado_em: string;
      }>;
      eventos_outbox: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string | null;
        tipo_evento: string;
        payload: Json;
        status: 'pendente' | 'processando' | 'concluido' | 'falha';
        tentativas: number;
        disponivel_em: string;
        processado_em: string | null;
        ultimo_erro: string | null;
        created_at: string;
      }>;
      extratos_bancarios_itens: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        conta_caixa_id: string;
        banco_origem: 'banco_do_brasil' | 'sicredi' | 'sicoob' | 'outro';
        fit_id: string;
        data_transacao: string;
        tipo_transacao: 'credito' | 'debito';
        valor: number;
        memo: string;
        documento_referencia: string | null;
        status_conciliacao: 'pendente' | 'conciliado' | 'ignorado';
        parcela_vinculada_id: string | null;
        lancamento_gerado_id: string | null;
        conciliado_em: string | null;
        conciliado_por: string | null;
        created_at: string;
      }>;
      contratos_producao_barter: TableDef<{
        id: string;
        tenant_id: string;
        propriedade_id: string;
        tipo:
          | 'venda_futura_graos'
          | 'trava_arroba_boi'
          | 'barter_insumo_soja'
          | 'barter_insumo_milho'
          | 'outro';
        numero_contrato: string;
        parceiro_nome: string;
        produto_agro: string;
        unidade_fisica: string;
        quantidade_comprometida: number;
        preco_fixado_unitario: number | null;
        valor_total_estimado: number | null;
        data_vencimento_entrega: string;
        status: 'ativo' | 'liquidado' | 'cancelado';
        observacoes: string | null;
        criado_por: string | null;
        created_at: string;
        updated_at: string;
      }>;
      consentimentos_lgpd_titular: TableDef<{
        id: string;
        tenant_id: string | null;
        usuario_id: string;
        versao_politica: string;
        termos_uso_aceitos: boolean;
        privacidade_lgpd_aceita: boolean;
        comunicacoes_operacionais_aceitas: boolean;
        allow_support_access: boolean;
        ip_origem: string | null;
        user_agent: string | null;
        aceito_em: string;
      }>;
      admin_audit_logs: TableDef<{
        id: string;
        admin_id: string;
        target_user_id: string | null;
        target_tenant_id: string | null;
        action: string;
        reason: string;
        ip_address: string | null;
        created_at: string;
      }>;
      subscriptions: TableDef<{
        id: string;
        tenant_id: string;
        mp_preapproval_id: string | null;
        mp_payer_id: string | null;
        plan_name: string;
        status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired';
        trial_ends_at: string;
        current_period_end: string | null;
        created_at: string;
        updated_at: string;
      }>;
    };
    Views: {
      vw_resumo_caixa_mensal: {
        Row: {
          tenant_id: string;
          propriedade_id: string;
          mes_referencia: string;
          receita_bruta: number;
          impostos_retidos_fonte: number;
          entradas_liquidas_caixa: number;
          saidas_atividade_rural: number;
          saidas_nao_dedutiveis_pessoais: number;
          resultado_liquido_fazenda: number;
        };
        Relationships: [];
      };
      vw_espelho_rebanho_adapec: {
        Row: {
          tenant_id: string;
          propriedade_id: string;
          categoria_era: CategoriaEraRebanho;
          saldo_fisico_campo: number;
          saldo_declarado_adapec: number;
          divergencia_fisico_vs_fiscal: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      rpc_confirmar_nota_1_toque: {
        Args: {
          p_documento_fiscal_id: string;
          p_categoria_id?: string | null;
          p_centro_operacional_id?: string | null;
          p_conta_caixa_id?: string | null;
          p_marcar_primeira_paga?: boolean;
          p_data_pagamento_primeira?: string | null;
          p_forma_pagamento?: FormaPagamento;
          p_client_mutation_id?: string | null;
        };
        Returns: Json;
      };
      rpc_limpar_dados_demonstracao: {
        Args: {
          p_propriedade_id: string;
        };
        Returns: Json;
      };
      rpc_registrar_acesso_suporte_admin: {
        Args: {
          p_target_tenant_id: string;
          p_target_user_id?: string | null;
          p_action?: string;
          p_reason?: string;
          p_ip_address?: string | null;
        };
        Returns: string;
      };
      is_super_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      can_super_admin_support_tenant: {
        Args: {
          p_tenant_id: string;
        };
        Returns: boolean;
      };
      check_tenant_write_access: {
        Args: {
          p_tenant_id: string;
        };
        Returns: boolean;
      };
      rpc_onboarding_criar_conta_fazenda: {
        Args: {
          p_nome_tenant: string;
          p_nome_propriedade: string;
          p_uf?: string;
          p_municipio?: string | null;
          p_perfil_produtivo?: PerfilProdutivoFazenda;
          p_modo_interface?: ModoInterfaceFazenda;
          p_email_inbound_slug?: string | null;
          p_criar_fazenda_modelo?: boolean;
          p_cpf_cnpj_titular?: string | null;
          p_allow_support_access?: boolean;
          p_tipo_exploracao?: TipoExploracaoImovel;
          p_participacao_titular_pct?: number;
          p_participantes_exploracao?: Json;
        };
        Returns: Json;
      };
      rpc_admin_listar_contas_mestre: {
        Args: Record<string, never>;
        Returns: Json;
      };
      rpc_admin_listar_audit_logs: {
        Args: Record<string, never>;
        Returns: Json;
      };
      rpc_billing_registrar_preapproval: {
        Args: {
          p_tenant_id: string;
          p_plan_name: string;
          p_mp_preapproval_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      user_role_type: 'user' | 'super_admin';
      subscription_status_type: 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired';
      papel_membro_tenant: PapelMembroTenant;
      perfil_produtivo_fazenda: PerfilProdutivoFazenda;
      modo_interface_fazenda: ModoInterfaceFazenda;
      tipo_exploracao_imovel: TipoExploracaoImovel;
      tipo_vinculo_participante_lcdpr: TipoVinculoParticipanteLcdpr;
      tipo_documento_identificacao: TipoDocumentoIdentificacao;
      regime_funrural_tipo: RegimeFunrural;
      ambiente_sefaz_tipo: AmbienteSefaz;
      tipo_centro_operacional: TipoCentroOperacional;
      natureza_financeira: NaturezaFinanceira;
      escopo_produtivo_categoria: EscopoProdutivoCategoria;
      tipo_conta_caixa: TipoContaCaixa;
      origem_lancamento: OrigemLancamento;
      status_aprovacao_lancamento: StatusAprovacaoLancamento;
      status_parcela_financeira: StatusParcelaFinanceira;
      forma_pagamento_tipo: FormaPagamento;
      direcao_documento_fiscal: DirecaoDocumentoFiscal;
      canal_captura_fiscal: CanalCapturaFiscal;
      status_sefaz_documento: StatusSefazDocumento;
      status_manifestacao_dfe: StatusManifestacaoDfe;
      status_triagem_documento: StatusTriagemDocumento;
      tipo_evento_rebanho: TipoEventoRebanho;
      categoria_era_rebanho: CategoriaEraRebanho;
    };
    CompositeTypes: Record<string, never>;
  };
}
