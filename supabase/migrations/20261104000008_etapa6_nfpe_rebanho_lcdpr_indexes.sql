-- =============================================================================
-- Migration 0008: Etapa 6 — Índices Compostos de Alta Performance p/ LCDPR Q100/Q200,
-- Emissão de NFP-e de Saída e Espelho de Rebanho (Supabase Postgres Best Practices)
-- =============================================================================

-- 1. Índice parcial composto para geração instantânea dos Blocos Q100 e Q200 do LCDPR
-- Filtra diretamente parcelas liquidadas ('pago') por tenant + propriedade + data_pagamento
CREATE INDEX IF NOT EXISTS idx_parcelas_lcdpr_pagas_ano
  ON public.parcelas_financeiras (tenant_id, propriedade_id, data_pagamento)
  INCLUDE (lancamento_id, valor_parcela, valor_pago, valor_retencao_imposto, conta_caixa_id)
  WHERE status = 'pago';

-- 2. Índice composto para consulta rápida de NFP-e emitidas pela fazenda (direcao = 'saida')
CREATE INDEX IF NOT EXISTS idx_documentos_fiscais_saida_emissao
  ON public.documentos_fiscais (tenant_id, propriedade_id, data_emissao DESC)
  WHERE direcao = 'saida';

-- 3. Índice de agregação por era para o Espelho de Rebanho (Pasto Real vs. ADAPEC/SEFAZ)
CREATE INDEX IF NOT EXISTS idx_movimentacoes_rebanho_espelho_era
  ON public.movimentacoes_rebanho (tenant_id, propriedade_id, categoria_era, data_evento DESC)
  INCLUDE (direcao_movimento, quantidade_cabecas, afeta_saldo_fisico, afeta_saldo_adapec);
