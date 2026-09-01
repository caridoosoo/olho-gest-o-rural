/**
 * OLHO Core Constants & Domain Metadata
 * Version: 2.0.0
 */

export const CATEGORIAS = [
  { id: '1', codigo: '1.0', nome: 'REBANHO', itens: ['Nutrição', 'Sal Mineral (Nutribem 60)', 'Sal Comum', 'Concentrados', 'Proteinados', 'Rações', 'Sal mineral caprinos'] },
  { id: '2', codigo: '2.0', nome: 'Produtos Veterinários', itens: ['Vacinas Interotoximia', 'Vacina Brucelose', 'Vacinas Aftosa', 'Vermífugo', 'Mosca de Chifre', 'Medicamentos bovinos', 'Multistar', 'Polistar', 'Antibiótico', 'Red Stop (Antidiarréico)', 'Ranger', 'Pencil Pronto 100ml', 'Ferrodex 50ml', 'Roborante', 'Ticsom', 'Dectomax', 'Anti-Inflamatório', 'Neguvon+Assuntol', 'Laço', 'Mata Bicheira', 'Seringa Descartável', 'Agulhas Hoppner', 'Brincos identificadores', 'Marcas', 'Mat. de Manejo/Tropa', 'Arreio pantaneiro', 'Sal mineral Matsuda 160', 'Sal branco'] },
  { id: '3', codigo: '3.0', nome: 'Fornecedores/Cotações', itens: ['Fornecedor 1', 'Fornecedor 2', 'Fornecedor 3', 'Fornecedor 4', 'Fornecedor 5'] },
  { id: '4', codigo: '4.0', nome: 'PASTAGENS', itens: ['Herbicida Picloran', 'Herbicida Fluoxipir', 'Herbicida Triclopir', 'Herbicida 2,4 D', 'Óleo mineral (Age fix)', 'MAP', 'Ureia'] },
  { id: '5', codigo: '5.0', nome: 'Controle de Pragas', itens: ['Combate Manual', 'Combate Biológico', 'Combate Químico', 'Outros Produtos'] },
  { id: '6', codigo: '6.0', nome: 'Laboratório', itens: ['Materiais', 'Outros Produtos'] },
  { id: '7', codigo: '7.0', nome: 'Suplementação Mineral', itens: ['Sal mineral bovino', 'Sal mineral caprino', 'Proteinado', 'Outros suplementos'] },
  { id: '8', codigo: '8.0', nome: 'Cercas', itens: ['Cerqueiro', 'Estacas', 'Arame', 'Ferrolho', 'Aceiro', 'Esticador', 'Motoqueiro', 'Barra de parafuso', 'Porcas', 'Dobradiças curral', 'Rolamento puchador', 'Porteiras', 'Óleo 2T', 'Brocas'] },
  { id: '9', codigo: '9.0', nome: 'Financiamento', itens: ['Parcelas', 'Juros', 'Amortização', 'Outros'] },
  { id: '10', codigo: '10.0', nome: 'TRANSPORTE', itens: ['Frete bovinos', 'Combustível veículo', 'Manutenção veículo', 'Outros transportes'] },
  { id: '11', codigo: '11.0', nome: 'MÁQUINAS', itens: ['Manutenção de Máquinas', 'Trator MF 292', 'Peças', 'Pulverizador', 'Michigan 55A', 'Bomba de transferência', 'Castanha aro roda', 'Paquímetro', 'Mangueira e conexões'] },
  { id: '12', codigo: '12.0', nome: 'COMBUSTÍVEIS E LUBRIFICANTES', itens: ['Óleo Diesel S10', 'Gasolina', 'Óleo Diesel S500', 'Óleo Queimado', 'Lubrificantes', 'Lubrificante Castrol', 'Lubr. Óleo 40', 'Lubr. Óleo 68'] },
  { id: '13', codigo: '13.0', nome: 'Adubação/Calagem/Gessagem', itens: ['Calcário', 'Gesso', 'Adubo NPK', 'Ureia', 'Outros adubos'] },
  { id: '14', codigo: '14.0', nome: 'SERVIÇOS DIVERSOS', itens: ['Serviços gerais', 'Mão de obra terceirizada', 'Outros'] },
  { id: '15', codigo: '15.0', nome: 'RECURSOS HUMANOS', itens: ['Salários', 'Encargos', 'Benefícios', 'Outros'] },
  { id: '16', codigo: '16.0', nome: 'MAPAS', itens: ['Levantamento topográfico', 'Imagens aéreas', 'Outros'] },
  { id: '17', codigo: '17.0', nome: 'Internet/Energia', itens: ['Energia elétrica', 'Internet', 'Telefonia'] },
  { id: '18', codigo: '18.0', nome: 'Preço de Animais', itens: ['Compra de bovinos', 'Venda de bovinos', 'Outros'] },
  { id: '19', codigo: '19.0', nome: 'PARCERIAS', itens: ['Parceiro 1', 'Parceiro 2', 'Outros'] },
  { id: '20', codigo: '20.0', nome: 'ASSESSORIAS E CONSULTORIAS', itens: ['Consultoria agronômica', 'Consultoria veterinária', 'Outros'] },
  { id: '21', codigo: '21.0', nome: 'IMPOSTOS E TAXAS', itens: ['ITR', 'SNCR', 'Taxas diversas'] },
  { id: '22', codigo: '22.0', nome: 'Dados Fazenda', itens: ['Informações gerais'] },
  { id: '23', codigo: '23.0', nome: 'Nascimento/Pesagem/Perdas', itens: ['Nascimentos', 'Pesagens', 'Mortalidade', 'Perdas'] },
  { id: '24', codigo: '24.0', nome: 'RATEIO ADMINISTRATIVO', itens: ['Administrativo geral'] },
  { id: '25', codigo: '25.0', nome: 'SUPRIMENTO DE CAIXA', itens: ['Suprimentos gerais'] },
  { id: '26', codigo: '26.0', nome: 'DESPESAS DIVERSAS', itens: ['Alimentação', 'Hospedagem', 'Materiais escritório', 'Outros'] },
  { id: '27', codigo: '27.0', nome: 'MOVIMENTAÇÃO DO REBANHO / Lucro', itens: ['Entradas', 'Saídas', 'Lucro bruto', 'Lucro líquido'] }
];

export const KEYWORDS = {
  '1': ['nutrição', 'sal mineral', 'sal comum', 'concentrado', 'proteinado', 'ração', 'nutribem', 'matsuda'],
  '2': ['vacina', 'vermífugo', 'antibiótico', 'antidiarréico', 'mosca', 'brinco', 'arreio', 'veterinário', 'medicamento', 'seringa', 'agulha', 'ferrodex', 'dectomax', 'multistar', 'polistar', 'ranger'],
  '4': ['herbicida', 'picloran', 'fluoxipir', 'triclopir', '2,4 d', 'ureia', 'map', 'óleo mineral', 'age fix', 'pastagem'],
  '5': ['praga', 'cupim', 'formiga', 'controle', 'biológico', 'químico'],
  '8': ['cerqueiro', 'estaca', 'arame', 'ferrolho', 'porteira', 'dobradiça', 'rolamento', 'cerca', 'batente', 'lixa', 'tinta', 'trincha'],
  '10': ['frete', 'transporte', 'caminhão', 'boiadeiro'],
  '11': ['trator', 'máquina', 'pulverizador', 'michigan', 'bomba', 'paquímetro', 'mangueira', 'peça', 'manutenção'],
  '12': ['diesel', 'gasolina', 'combustível', 'lubrificante', 'castrol', 'óleo 40', 'óleo 68'],
  '13': ['calcário', 'gesso', 'adubo', 'npk', 'calagem'],
  '15': ['salário', 'funcionário', 'empregado', 'encargo', 'trabalhador'],
  '17': ['energia', 'luz', 'internet', 'telefone'],
  '21': ['itr', 'imposto', 'taxa', 'sncr']
};

export const TELA_META = {
  dashboard: { titulo: 'Dashboard', sub: 'Visão geral do negócio' },
  'lancar-nf': { titulo: 'Lançar Nota Fiscal', sub: 'Automatize o lançamento e classificação' },
  graficos: { titulo: 'Gráficos', sub: 'Acompanhe o desempenho em tempo real' },
  categorias: { titulo: 'Categorias', sub: 'Estrutura completa das despesas' },
  'itens-manuais': { titulo: 'Itens Manuais', sub: 'Personalize seus itens e serviços' },
  relatorios: { titulo: 'Relatórios', sub: 'Análises consolidadas por período' },
  clima: { titulo: 'Clima & Previsão', sub: 'Planeje atividades conforme o tempo' },
  localizacao: { titulo: 'Localização', sub: 'Georreferenciamento da propriedade' },
  'smart-map': { titulo: 'Mapa Inteligente', sub: 'Topologia espacial e rotação de pastagens' },
  timeline: { titulo: 'Linha do Tempo', sub: 'Histórico cronológico de operações' },
  copilot: { titulo: 'Copilot Agro', sub: 'Inteligência e suporte à tomada de decisão' },
  documentos: { titulo: 'Documentos', sub: 'Gestão de prazos e renovações' },
  rebanho: { titulo: 'Rebanho', sub: 'Controle completo dos animais' },
  perfil: { titulo: 'Meu Perfil', sub: 'Atualize seus dados' }
};

export const EVENT_CHANNELS = {
  // Auth Events
  AUTH_STATE_CHANGED: 'auth:state_changed',
  AUTH_SESSION_EXPIRED: 'auth:session_expired',
  AUTH_UNAUTHORIZED: 'auth:unauthorized',

  // Tenant & Farm Events
  FARM_CHANGED: 'tenant:farm_changed',
  FARM_DATA_LOADED: 'tenant:data_loaded',
  FARM_DATA_ERROR: 'tenant:data_error',

  // Domain Mutation Events
  ENTRY_CREATED: 'finance:entry_created',
  ENTRY_DELETED: 'finance:entry_deleted',
  CUSTOM_ITEM_SAVED: 'finance:custom_item_saved',
  CUSTOM_ITEM_DELETED: 'finance:custom_item_del',
  ANIMAL_MUTATED: 'herd:animal_mutated',
  DOCUMENT_MUTATED: 'docs:doc_mutated',

  // System & Telemetry Events
  CONNECTIVITY_CHANGED: 'system:connectivity',
  WEATHER_UPDATED: 'weather:updated',
  TOAST_NOTIFY: 'ui:toast_notify',
  NAVIGATE_VIEW: 'router:navigate'
};

export const SYSTEM_ROLES = {
  OWNER: 'owner',
  MANAGER: 'manager',
  VIEWER: 'viewer'
};

export const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const UNIDADES_MEDIDA = ['kg', 'L', 'unid', 'sc', 'cx', 'm', 'h', 'dose'];

export const ANIMAL_CATEGORIAS = ['Vaca', 'Touro', 'Bezerra', 'Bezerro', 'Novilha', 'Garrote', 'Boi'];
export const ANIMAL_STATUS = ['Ativo', 'Vendido', 'Morto'];

export const DOCUMENTOS_TIPOS = [
  'CCIR — Certificado de Cadastro de Imóvel Rural',
  'ITR — Imposto Territorial Rural',
  'SNCR — Sistema Nacional de Cadastro Rural',
  'GTA — Guia de Trânsito Animal',
  'CAR — Cadastro Ambiental Rural',
  'ART — Anotação de Responsabilidade Técnica',
  'Licença Ambiental',
  'Contrato de Parceria',
  'Matrícula do Imóvel',
  'Outro'
];
