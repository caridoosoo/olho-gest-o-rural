-- =============================================================================
-- OLHO - Gestão Rural | Migration 000007: Funções RPC Transacionais (ACID)
-- 1) Confirmação de Nota Fiscal em 1 Toque (Financeiro + Parcelas + Estoque Sombra)
-- 2) Limpeza Segura 1-Clique da Fazenda Modelo (Sandbox de Demonstração)
-- =============================================================================

-- 1. Confirmação Atômica em 1 Toque de Documento Fiscal Recebido
CREATE OR REPLACE FUNCTION public.rpc_confirmar_nota_1_toque(
  p_documento_fiscal_id UUID,
  p_categoria_id UUID DEFAULT NULL,
  p_centro_operacional_id UUID DEFAULT NULL,
  p_conta_caixa_id UUID DEFAULT NULL,
  p_marcar_primeira_paga BOOLEAN DEFAULT false,
  p_data_pagamento_primeira DATE DEFAULT NULL,
  p_forma_pagamento public.forma_pagamento_tipo DEFAULT 'boleto',
  p_client_mutation_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_doc public.documentos_fiscais%ROWTYPE;
  v_categoria_final UUID;
  v_parceiro_id UUID;
  v_lancamento_id UUID;
  v_duplicatas JSONB;
  v_dup JSONB;
  v_idx INTEGER := 0;
  v_total_parcelas INTEGER;
  v_item RECORD;
  v_insumo_id UUID;
  v_novo_saldo NUMERIC(14,4);
  v_novo_custo_medio NUMERIC(14,4);
  v_itens_estoque_processados INTEGER := 0;
BEGIN
  SELECT *
  INTO v_doc
  FROM public.documentos_fiscais
  WHERE id = p_documento_fiscal_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN_OR_NOT_FOUND: Documento fiscal não encontrado ou sem permissão.';
  END IF;

  IF NOT public.olho_pode_escrever_operacional(v_doc.tenant_id, v_doc.propriedade_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_PROPERTY_ACCESS: Usuário não possui permissão de escrita nesta propriedade.';
  END IF;

  IF v_doc.status_triagem = 'processada' THEN
    SELECT id INTO v_lancamento_id
    FROM public.lancamentos_financeiros
    WHERE documento_fiscal_id = v_doc.id
      AND deleted_at IS NULL
    LIMIT 1;

    RETURN jsonb_build_object(
      'jaProcessada', true,
      'documentoFiscalId', v_doc.id,
      'lancamentoId', v_lancamento_id
    );
  END IF;

  v_categoria_final := COALESCE(
    p_categoria_id,
    NULLIF(v_doc.resumo_amigavel_ia ->> 'categoriaPrincipalSugeridaId', '')::UUID,
    '00000000-0000-4000-8000-000000000116'::UUID
  );

  -- 1.1 Upsert do Fornecedor em parceiros + memória de categoria padrão
  IF v_doc.emitente_documento IS NOT NULL THEN
    SELECT id INTO v_parceiro_id
    FROM public.parceiros
    WHERE tenant_id = v_doc.tenant_id
      AND documento = v_doc.emitente_documento
    LIMIT 1;

    IF v_parceiro_id IS NULL THEN
      INSERT INTO public.parceiros (
        tenant_id,
        nome_fantasia,
        razao_social,
        tipo_documento,
        documento,
        inscricao_estadual,
        uf,
        papeis,
        categoria_padrao_id
      ) VALUES (
        v_doc.tenant_id,
        COALESCE(v_doc.emitente_nome, 'Fornecedor NF-e'),
        v_doc.emitente_nome,
        CASE WHEN length(v_doc.emitente_documento) = 11 THEN 'CPF'::public.tipo_documento_identificacao ELSE 'CNPJ'::public.tipo_documento_identificacao END,
        v_doc.emitente_documento,
        v_doc.emitente_ie,
        v_doc.emitente_uf,
        ARRAY['fornecedor']::TEXT[],
        v_categoria_final
      )
      RETURNING id INTO v_parceiro_id;
    ELSE
      UPDATE public.parceiros
      SET categoria_padrao_id = v_categoria_final
      WHERE id = v_parceiro_id;
    END IF;
  END IF;

  -- 1.2 Criação do Lançamento Financeiro
  INSERT INTO public.lancamentos_financeiros (
    tenant_id,
    propriedade_id,
    natureza,
    origem,
    status_aprovacao,
    categoria_id,
    parceiro_id,
    centro_operacional_id,
    documento_fiscal_id,
    descricao,
    data_competencia,
    quantidade,
    unidade,
    valor_unitario,
    valor_total,
    compoe_lcdpr,
    tipo_documento_lcdpr,
    numero_documento_ref,
    client_mutation_id,
    criado_por
  ) VALUES (
    v_doc.tenant_id,
    v_doc.propriedade_id,
    'despesa',
    'nfe_automatica',
    'confirmado',
    v_categoria_final,
    v_parceiro_id,
    p_centro_operacional_id,
    v_doc.id,
    COALESCE(v_doc.resumo_amigavel_ia ->> 'tituloCurto', 'Compra NF-e ' || COALESCE(v_doc.numero_nota::TEXT, '')),
    COALESCE(v_doc.data_emissao::DATE, CURRENT_DATE),
    1,
    'un',
    v_doc.valor_total,
    v_doc.valor_total,
    true,
    1,
    COALESCE(v_doc.numero_nota::TEXT, v_doc.chave_acesso),
    p_client_mutation_id,
    auth.uid()
  )
  RETURNING id INTO v_lancamento_id;

  -- 1.3 Geração das Parcelas Financeiras (<dup> ou parcela única)
  v_duplicatas := COALESCE(v_doc.resumo_amigavel_ia -> 'duplicatas', '[]'::JSONB);
  v_total_parcelas := GREATEST(jsonb_array_length(v_duplicatas), 1);

  IF jsonb_array_length(v_duplicatas) > 0 THEN
    FOR v_dup IN SELECT * FROM jsonb_array_elements(v_duplicatas)
    LOOP
      v_idx := v_idx + 1;
      INSERT INTO public.parcelas_financeiras (
        tenant_id,
        propriedade_id,
        lancamento_id,
        numero_parcela,
        total_parcelas,
        data_vencimento,
        data_pagamento,
        valor_parcela,
        valor_pago,
        status,
        forma_pagamento,
        conta_caixa_id
      ) VALUES (
        v_doc.tenant_id,
        v_doc.propriedade_id,
        v_lancamento_id,
        v_idx,
        v_total_parcelas,
        COALESCE((v_dup ->> 'dataVencimento')::DATE, CURRENT_DATE),
        CASE WHEN v_idx = 1 AND p_marcar_primeira_paga THEN COALESCE(p_data_pagamento_primeira, CURRENT_DATE) ELSE NULL END,
        COALESCE((v_dup ->> 'valorParcela')::NUMERIC, v_doc.valor_total),
        CASE WHEN v_idx = 1 AND p_marcar_primeira_paga THEN COALESCE((v_dup ->> 'valorParcela')::NUMERIC, v_doc.valor_total) ELSE NULL END,
        CASE WHEN v_idx = 1 AND p_marcar_primeira_paga THEN 'pago'::public.status_parcela_financeira ELSE 'pendente'::public.status_parcela_financeira END,
        p_forma_pagamento,
        p_conta_caixa_id
      );
    END LOOP;
  ELSE
    INSERT INTO public.parcelas_financeiras (
      tenant_id,
      propriedade_id,
      lancamento_id,
      numero_parcela,
      total_parcelas,
      data_vencimento,
      data_pagamento,
      valor_parcela,
      valor_pago,
      status,
      forma_pagamento,
      conta_caixa_id
    ) VALUES (
      v_doc.tenant_id,
      v_doc.propriedade_id,
      v_lancamento_id,
      1,
      1,
      COALESCE(v_doc.data_emissao::DATE, CURRENT_DATE),
      CASE WHEN p_marcar_primeira_paga THEN COALESCE(p_data_pagamento_primeira, CURRENT_DATE) ELSE NULL END,
      v_doc.valor_total,
      CASE WHEN p_marcar_primeira_paga THEN v_doc.valor_total ELSE NULL END,
      CASE WHEN p_marcar_primeira_paga THEN 'pago'::public.status_parcela_financeira ELSE 'pendente'::public.status_parcela_financeira END,
      p_forma_pagamento,
      p_conta_caixa_id
    );
  END IF;

  -- 1.4 Alimentação Automática do Estoque "Sombra" (mesmo no Modo Essencial)
  FOR v_item IN
    SELECT *
    FROM public.documento_fiscal_itens
    WHERE documento_fiscal_id = v_doc.id
      AND gera_entrada_estoque = true
    ORDER BY numero_item
  LOOP
    SELECT id, saldo_atual, custo_medio_unitario
    INTO v_insumo_id, v_novo_saldo, v_novo_custo_medio
    FROM public.insumos_estoque
    WHERE propriedade_id = v_doc.propriedade_id
      AND upper(nome) = upper(v_item.descricao_original)
    LIMIT 1
    FOR UPDATE;

    IF v_insumo_id IS NULL THEN
      INSERT INTO public.insumos_estoque (
        tenant_id,
        propriedade_id,
        categoria_id,
        nome,
        codigo_ncm_padrao,
        unidade_controle,
        saldo_atual,
        custo_medio_unitario
      ) VALUES (
        v_doc.tenant_id,
        v_doc.propriedade_id,
        COALESCE(v_item.categoria_sugerida_id, v_categoria_final),
        v_item.descricao_original,
        v_item.ncm,
        v_item.unidade_comercial,
        v_item.quantidade_comercial * v_item.fator_conversao_estoque,
        v_item.valor_unitario
      )
      RETURNING id INTO v_insumo_id;
    ELSE
      UPDATE public.insumos_estoque
      SET
        custo_medio_unitario = CASE
          WHEN ( GREATEST(v_novo_saldo, 0) + (v_item.quantidade_comercial * v_item.fator_conversao_estoque) ) > 0
          THEN ROUND(
            (
              (GREATEST(v_novo_saldo, 0) * v_novo_custo_medio) +
              (v_item.quantidade_comercial * v_item.valor_unitario)
            ) / (GREATEST(v_novo_saldo, 0) + (v_item.quantidade_comercial * v_item.fator_conversao_estoque)),
            4
          )
          ELSE v_item.valor_unitario
        END,
        saldo_atual = v_novo_saldo + (v_item.quantidade_comercial * v_item.fator_conversao_estoque)
      WHERE id = v_insumo_id;
    END IF;

    UPDATE public.documento_fiscal_itens
    SET insumo_estoque_id = v_insumo_id
    WHERE id = v_item.id;

    INSERT INTO public.movimentacoes_estoque (
      tenant_id,
      propriedade_id,
      insumo_id,
      tipo,
      quantidade,
      custo_unitario,
      documento_fiscal_item_id,
      lancamento_financeiro_id,
      centro_operacional_id,
      data_movimentacao,
      observacoes,
      criado_por
    ) VALUES (
      v_doc.tenant_id,
      v_doc.propriedade_id,
      v_insumo_id,
      'entrada_nfe',
      v_item.quantidade_comercial * v_item.fator_conversao_estoque,
      v_item.valor_unitario,
      v_item.id,
      v_lancamento_id,
      p_centro_operacional_id,
      COALESCE(v_doc.data_emissao::DATE, CURRENT_DATE),
      'Entrada automática Estoque Sombra via confirmação em 1 toque',
      auth.uid()
    );

    v_itens_estoque_processados := v_itens_estoque_processados + 1;
  END LOOP;

  -- 1.5 Regra de aprendizado do fornecedor
  IF v_doc.emitente_documento IS NOT NULL THEN
    INSERT INTO public.regras_aprendizado_nfe (
      tenant_id,
      fornecedor_documento,
      categoria_destino_id,
      centro_operacional_padrao_id
    ) VALUES (
      v_doc.tenant_id,
      v_doc.emitente_documento,
      v_categoria_final,
      p_centro_operacional_id
    );
  END IF;

  -- 1.6 Atualiza status do documento fiscal e registra evento Outbox
  UPDATE public.documentos_fiscais
  SET
    parceiro_id = COALESCE(v_parceiro_id, parceiro_id),
    status_triagem = 'processada'
  WHERE id = v_doc.id;

  INSERT INTO public.eventos_outbox (
    tenant_id,
    propriedade_id,
    tipo_evento,
    payload
  ) VALUES (
    v_doc.tenant_id,
    v_doc.propriedade_id,
    'nota_fiscal.confirmada_1_toque',
    jsonb_build_object(
      'documentoFiscalId', v_doc.id,
      'lancamentoId', v_lancamento_id,
      'itensEstoqueSombra', v_itens_estoque_processados
    )
  );

  RETURN jsonb_build_object(
    'jaProcessada', false,
    'documentoFiscalId', v_doc.id,
    'lancamentoId', v_lancamento_id,
    'parcelasCriadas', v_total_parcelas,
    'itensEstoqueSombra', v_itens_estoque_processados
  );
END;
$$;

-- 2. Limpeza Atômica em 1 Clique dos Dados de Demonstração ("Fazenda Modelo")
CREATE OR REPLACE FUNCTION public.rpc_limpar_dados_demonstracao(
  p_propriedade_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_prop public.propriedades%ROWTYPE;
  v_notas_removidas INTEGER;
  v_lancamentos_removidos INTEGER;
  v_insumos_removidos INTEGER;
  v_centros_removidos INTEGER;
BEGIN
  SELECT *
  INTO v_prop
  FROM public.propriedades
  WHERE id = p_propriedade_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN_OR_NOT_FOUND: Propriedade não encontrada ou sem permissão.';
  END IF;

  IF NOT public.olho_eh_proprietario_tenant(v_prop.tenant_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_OWNER_ONLY: Somente o proprietário da conta pode limpar a Fazenda Modelo.';
  END IF;

  IF v_prop.modelo_demonstracao IS NOT TRUE THEN
    RAISE EXCEPTION 'NOT_DEMO_PROPERTY: Operação bloqueada — esta propriedade já está em modo real de produção.';
  END IF;

  DELETE FROM public.movimentacoes_estoque WHERE propriedade_id = p_propriedade_id;
  DELETE FROM public.insumos_estoque WHERE propriedade_id = p_propriedade_id;
  GET DIAGNOSTICS v_insumos_removidos = ROW_COUNT;

  DELETE FROM public.parcelas_financeiras WHERE propriedade_id = p_propriedade_id;
  DELETE FROM public.lancamentos_financeiros WHERE propriedade_id = p_propriedade_id;
  GET DIAGNOSTICS v_lancamentos_removidos = ROW_COUNT;

  DELETE FROM public.documentos_fiscais WHERE propriedade_id = p_propriedade_id;
  GET DIAGNOSTICS v_notas_removidas = ROW_COUNT;

  DELETE FROM public.movimentacoes_rebanho WHERE propriedade_id = p_propriedade_id;
  DELETE FROM public.centros_operacionais WHERE propriedade_id = p_propriedade_id;
  GET DIAGNOSTICS v_centros_removidos = ROW_COUNT;

  UPDATE public.contas_caixa
  SET saldo_inicial = 0
  WHERE propriedade_id = p_propriedade_id;

  UPDATE public.propriedades
  SET
    modelo_demonstracao = false,
    estoque_conferencia_inicial_pendente = true
  WHERE id = p_propriedade_id;

  RETURN jsonb_build_object(
    'propriedadeId', p_propriedade_id,
    'modeloDemonstracaoAtivo', false,
    'notasRemovidas', v_notas_removidas,
    'lancamentosRemovidos', v_lancamentos_removidos,
    'insumosRemovidos', v_insumos_removidos,
    'centrosRemovidos', v_centros_removidos
  );
END;
$$;
