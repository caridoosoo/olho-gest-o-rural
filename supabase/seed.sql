-- =============================================================================
-- OLHO - Gestão Rural | seed.sql: Catálogo Universal de Categorias "Pé no Barro"
-- Extraído e evoluído da Planilha Conceitual OLHO + Mapeamento Silencioso LCDPR
-- =============================================================================

INSERT INTO public.categorias_financeiras (
  id,
  tenant_id,
  codigo_referencia,
  nome_exibicao,
  descricao_ajuda,
  natureza,
  escopo_produtivo,
  pede_quantidade_unidade,
  unidade_sugerida,
  sugere_entrada_estoque,
  compoe_lcdpr,
  lcdpr_tipo_registro,
  icone,
  cor_hex,
  ordem,
  sistema_bloqueado
) VALUES
  -- ==================== SAÍDAS / DESPESAS DO CAMPO ====================
  ('00000000-0000-4000-8000-000000000101', NULL, '01', 'Sal, Ração e Nutrição do Rebanho', 'Sal mineral, sal branco, proteinado, concentrado, silagem e ração.', 'despesa', 'pecuaria', true, 'sc', true, true, 2, 'beef', '#1B5E20', 10, true),
  ('00000000-0000-4000-8000-000000000102', NULL, '02', 'Vacinas, Remédios e Manejo', 'Aftosa, brucelose, vermífugo, mata-bicheira, seringas, brincos e arreios/tropa.', 'despesa', 'pecuaria', true, 'un', true, true, 2, 'syringe', '#0D9488', 20, true),
  ('00000000-0000-4000-8000-000000000103', NULL, '03', 'Inseminação e Reprodução', 'Sêmen, nitrogênio, pipetas, luvas e serviço de inseminador.', 'despesa', 'pecuaria', true, 'dose', true, true, 2, 'dna', '#0284C7', 30, true),
  ('00000000-0000-4000-8000-000000000104', NULL, '04', 'Pastagens, Reforma e Limpeza', 'Herbicida de pasto (2,4-D, Picloram), semente de capim, calcário, adubo e roço.', 'despesa', 'pecuaria', true, 'kg', true, true, 2, 'sprout', '#15803D', 40, true),
  ('00000000-0000-4000-8000-000000000105', NULL, '05', 'Sementes, Adubos e Defensivos (Lavoura)', 'Sementes de soja/milho, MAP, ureia, cloreto, fungicidas, inseticidas e dessecação.', 'despesa', 'lavoura', true, 'kg', true, true, 2, 'wheat', '#16A34A', 45, true),
  ('00000000-0000-4000-8000-000000000106', NULL, '08', 'Cercas, Curral e Construções', 'Estacas, arame, porteiras, ferrolhos, bebedouros, cochos, telhas e cerqueiro.', 'despesa', 'todos', true, 'un', true, true, 2, 'fence', '#B45309', 50, true),
  ('00000000-0000-4000-8000-000000000107', NULL, '11', 'Peças e Conserto de Máquinas/Tratores', 'Manutenção de tratores, pulverizador, motosserra, implementos e borracharia.', 'despesa', 'todos', true, 'un', false, true, 2, 'tractor', '#D97706', 60, true),
  ('00000000-0000-4000-8000-000000000108', NULL, '10', 'Veículos, Caminhões e Fretes', 'Manutenção de caminhonete/caminhão, frete de gado, grãos ou insumos.', 'despesa', 'todos', false, 'viagem', false, true, 2, 'truck', '#EA580C', 70, true),
  ('00000000-0000-4000-8000-000000000109', NULL, '12', 'Diesel, Gasolina e Lubrificantes', 'Óleo Diesel S10/S500, gasolina, óleo hidráulico, óleo de motor, filtros e graxa.', 'despesa', 'todos', true, 'L', true, true, 2, 'fuel', '#DC2626', 80, true),
  ('00000000-0000-4000-8000-000000000110', NULL, '15', 'Peões, Vaqueiros, Salários e Diárias', 'Folha mensal, diárias avulsas, motosserrista, FGTS/INSS, alimentação na fazenda.', 'despesa', 'todos', true, 'diária', false, true, 2, 'users', '#4F46E5', 90, true),
  ('00000000-0000-4000-8000-000000000111', NULL, '17', 'Energia, Internet e Escritório', 'Conta de luz rural, internet satélite, telefone e materiais de apoio.', 'despesa', 'todos', false, NULL, false, true, 2, 'zap', '#6366F1', 100, true),
  ('00000000-0000-4000-8000-000000000112', NULL, '18', 'Aluguel de Pasto, Arrendamento e Parcerias', 'Pagamento de pasto alugado, arrendamento de terra ou repasse de parceria.', 'despesa', 'todos', false, 'ha', false, true, 2, 'Handshake', '#7C3AED', 110, true),
  ('00000000-0000-4000-8000-000000000113', NULL, '20', 'Agrônomo, Veterinário, Contador e Análise', 'Assessorias técnicas, mapeamento, análises de solo/laboratório e contabilidade.', 'despesa', 'todos', false, NULL, false, true, 2, 'clipboard-check', '#0891B2', 120, true),
  ('00000000-0000-4000-8000-000000000114', NULL, '21', 'Impostos, Taxas e Guia Sanitária (ADAPEC/ITR)', 'FUNRURAL, GTA/ADAPEC, ITR, CCIR, cartório e taxas bancárias da atividade.', 'despesa', 'todos', false, NULL, false, true, 2, 'landmark', '#475569', 130, true),
  ('00000000-0000-4000-8000-000000000115', NULL, '28', 'Compra de Animais (Reposição Rebanho)', 'Aquisição de bezerros, garrotes, novilhas, vacas ou reprodutores.', 'despesa', 'pecuaria', true, 'cabeça', false, true, 2, 'plus-circle', '#0F766E', 140, true),
  ('00000000-0000-4000-8000-000000000116', NULL, '14', 'Ferramentas e Despesas Gerais do Galpão', 'Lona, corda, cadeado, ferramentas manuais e miudezas da fazenda.', 'despesa', 'todos', true, 'un', false, true, 2, 'wrench', '#64748B', 150, true),
  -- Fora do LCDPR (Protege o produtor contra autuação fiscal!)
  ('00000000-0000-4000-8000-000000000198', NULL, '09', 'Pagamento Principal de Financiamento Rural', 'Quitação do principal de empréstimo bancário (os insumos já foram deduzidos na compra).', 'despesa', 'todos', false, NULL, false, false, NULL, 'building-2', '#334155', 190, true),
  ('00000000-0000-4000-8000-000000000199', NULL, '26', 'Retirada / Gasto Pessoal do Dono (Fora do LCDPR)', 'Despesas particulares da família/diretoria que NÃO entram como despesa da fazenda na Receita.', 'despesa', 'todos', false, NULL, false, false, NULL, 'user-minus', '#94A3B8', 195, true),

  -- ==================== ENTRADAS / RECEITAS DO CAMPO ====================
  ('00000000-0000-4000-8000-000000000201', NULL, '27', 'Venda de Gado / Animais', 'Venda de bois, vacas, bezerros, garrotes ou novilhas para frigorífico ou outro produtor.', 'receita', 'pecuaria', true, 'cabeça', false, true, 1, 'trending-up', '#15803D', 10, true),
  ('00000000-0000-4000-8000-000000000202', NULL, '27L', 'Venda de Leite / Derivados', 'Recebimento mensal do laticínio ou venda direta.', 'receita', 'pecuaria', true, 'L', false, true, 1, 'milk', '#16A34A', 15, true),
  ('00000000-0000-4000-8000-000000000203', NULL, '27G', 'Venda de Grãos e Colheita (Soja/Milho/Outros)', 'Liquidação de vendas em cerealistas, cooperativas ou tradings.', 'receita', 'lavoura', true, 'sc', false, true, 1, 'coins', '#15803D', 20, true),
  ('00000000-0000-4000-8000-000000000204', NULL, '27A', 'Adiantamento por Entrega Futura', 'Receita antecipada por contrato de entrega futura da produção rural.', 'receita', 'todos', false, NULL, false, true, 3, 'calendar-clock', '#059669', 30, true),
  ('00000000-0000-4000-8000-000000000299', NULL, '09E', 'Entrada de Financiamento / Aporte do Sócio', 'Crédito de custeio liberado pelo banco ou dinheiro colocado pelo dono (não tributável como receita).', 'receita', 'todos', false, NULL, false, false, NULL, 'arrow-down-to-line', '#64748B', 90, true),

  -- ==================== TRANSFERÊNCIA INTERNA / SUPRIMENTO ====================
  ('00000000-0000-4000-8000-000000000301', NULL, '25', 'Suprimento de Caixa p/ Gerente ou Vaqueiro', 'Transferência da conta da fazenda para a mão/cartão do gerente pagar despesas miúdas.', 'transferencia_interna', 'todos', false, NULL, false, false, NULL, 'arrow-left-right', '#0284C7', 10, true)
ON CONFLICT (id) DO UPDATE SET
  nome_exibicao = EXCLUDED.nome_exibicao,
  descricao_ajuda = EXCLUDED.descricao_ajuda,
  compoe_lcdpr = EXCLUDED.compoe_lcdpr,
  lcdpr_tipo_registro = EXCLUDED.lcdpr_tipo_registro;
