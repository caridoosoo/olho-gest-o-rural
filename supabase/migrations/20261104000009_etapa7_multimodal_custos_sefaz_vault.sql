-- =============================================================================
-- Migration 0009: Etapa 7 — Copiloto Multimodal (WhatsApp Bot), Unit Economics
-- (Custo por Cabeça/Hectare/Máquina), Alerta do Galpão e Cofre SEFAZ A1 (.pfx)
-- =============================================================================

-- 1. Índice parcial para lookup O(1) do remetente no Webhook WhatsApp Bot
CREATE INDEX IF NOT EXISTS idx_perfis_usuarios_whatsapp_lookup
  ON public.perfis_usuarios (telefone_whatsapp)
  WHERE telefone_whatsapp IS NOT NULL;

-- 2. Índice composto parcial para agregação instantânea de Custos por Centro Operacional
-- (Pasto, Talhão e Raio-X de Máquinas: Diesel S10 vs. Peças/Oficina)
CREATE INDEX IF NOT EXISTS idx_lancamentos_custos_centro_categoria
  ON public.lancamentos_financeiros (tenant_id, propriedade_id, centro_operacional_id, categoria_id)
  INCLUDE (natureza, valor_total, compoe_lcdpr, data_competencia)
  WHERE deleted_at IS NULL;

-- 3. Índice parcial para leitura rápida dos alertas de Estoque Sombra / Galpão
CREATE INDEX IF NOT EXISTS idx_insumos_estoque_alerta_minimo
  ON public.insumos_estoque (tenant_id, propriedade_id)
  INCLUDE (nome, unidade_controle, saldo_atual, estoque_minimo, custo_medio_unitario)
  WHERE ativo = true;

-- 4. Índices de governança para o Cofre A1 (.pfx AES-256-GCM) e Worker SEFAZ DFe (cStat 656)
CREATE INDEX IF NOT EXISTS idx_certificados_digitais_tenant_status
  ON public.certificados_digitais (tenant_id, inscricao_fiscal_id, status)
  INCLUDE (documento_titular, emitido_para_cn, valido_ate);

CREATE INDEX IF NOT EXISTS idx_conectores_ingestao_sefaz_janela
  ON public.conectores_ingestao (tenant_id, propriedade_id, canal)
  INCLUDE (ultimo_nsu, max_nsu, proxima_consulta_permitida_em, status);
