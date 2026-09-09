/**
 * OLHO Gestão Rural — 27 Rural Accounting Categories & Keyword Mappings (CJS)
 * CJS de propósito: o package é "type": "commonjs" e o Next resolve
 * extensionless para .js antes de .ts — ESM aqui quebra o build.
 * Lógica idêntica ao espelho anterior; canônico vive em categories.ts.
 */

const CATEGORIAS_SISTEMA = [
  {
    id: '1',
    codigo: '1.0',
    nome: 'Rebanho',
    itens: [
      'Nutrição',
      'Sal Mineral (Nutribem 60)',
      'Sal Comum',
      'Concentrados',
      'Proteinados',
      'Rações',
      'Sal mineral caprinos',
    ],
  },
  {
    id: '2',
    codigo: '2.0',
    nome: 'Produtos veterinários',
    itens: [
      'Vacinas Interotoximia',
      'Vacina Brucelose',
      'Vacinas Aftosa',
      'Vermífugo',
      'Mosca de Chifre',
      'Medicamentos bovinos',
      'Multistar',
      'Polistar',
      'Antibiótico',
      'Red Stop (Antidiarréico)',
      'Ranger',
      'Pencil Pronto 100ml',
      'Ferrodex 50ml',
      'Roborante',
      'Ticsom',
      'Dectomax',
      'Anti-Inflamatório',
      'Neguvon+Assuntol',
      'Laço',
      'Mata Bicheira',
      'Seringa Descartável',
      'Agulhas Hoppner',
      'Brincos identificadores',
      'Marcas',
      'Mat. de Manejo/Tropa',
      'Arreio pantaneiro',
      'Sal mineral Matsuda 160',
      'Sal branco',
    ],
  },
  {
    id: '3',
    codigo: '3.0',
    nome: 'Fornecedores / cotações',
    itens: [
      'Fornecedor 1',
      'Fornecedor 2',
      'Fornecedor 3',
      'Fornecedor 4',
      'Fornecedor 5',
    ],
  },
  {
    id: '4',
    codigo: '4.0',
    nome: 'Pastagens',
    itens: [
      'Herbicida Picloran',
      'Herbicida Fluoxipir',
      'Herbicida Triclopir',
      'Herbicida 2,4 D',
      'Óleo mineral (Age fix)',
      'MAP',
      'Ureia',
    ],
  },
  {
    id: '5',
    codigo: '5.0',
    nome: 'Controle de pragas',
    itens: [
      'Combate Manual',
      'Combate Biológico',
      'Combate Químico',
      'Outros Produtos',
    ],
  },
  {
    id: '6',
    codigo: '6.0',
    nome: 'Laboratório',
    itens: ['Materiais', 'Outros Produtos'],
  },
  {
    id: '7',
    codigo: '7.0',
    nome: 'Suplementação mineral',
    itens: [
      'Sal mineral bovino',
      'Sal mineral caprino',
      'Proteinado',
      'Outros suplementos',
    ],
  },
  {
    id: '8',
    codigo: '8.0',
    nome: 'Cercas',
    itens: [
      'Cerqueiro',
      'Estacas',
      'Arame',
      'Ferrolho',
      'Aceiro',
      'Esticador',
      'Motoqueiro',
      'Barra de parafuso',
      'Porcas',
      'Dobradiças curral',
      'Rolamento puchador',
      'Porteiras',
      'Óleo 2T',
      'Brocas',
    ],
  },
  {
    id: '9',
    codigo: '9.0',
    nome: 'Financiamento',
    itens: ['Parcelas', 'Juros', 'Amortização', 'Outros'],
  },
  {
    id: '10',
    codigo: '10.0',
    nome: 'Transporte',
    itens: [
      'Frete bovinos',
      'Combustível veículo',
      'Manutenção veículo',
      'Outros transportes',
    ],
  },
  {
    id: '11',
    codigo: '11.0',
    nome: 'Máquinas',
    itens: [
      'Manutenção de Máquinas',
      'Trator MF 292',
      'Peças',
      'Pulverizador',
      'Michigan 55A',
      'Bomba de transferência',
      'Castanha aro roda',
      'Paquímetro',
      'Mangueira e conexões',
    ],
  },
  {
    id: '12',
    codigo: '12.0',
    nome: 'Combustíveis e lubrificantes',
    itens: [
      'Óleo Diesel S10',
      'Gasolina',
      'Óleo Diesel S500',
      'Óleo Queimado',
      'Lubrificantes',
      'Lubrificante Castrol',
      'Lubr. Óleo 40',
      'Lubr. Óleo 68',
    ],
  },
  {
    id: '13',
    codigo: '13.0',
    nome: 'Adubação / calagem / gessagem',
    itens: ['Calcário', 'Gesso', 'Adubo NPK', 'Ureia', 'Outros adubos'],
  },
  {
    id: '14',
    codigo: '14.0',
    nome: 'Serviços diversos',
    itens: ['Serviços gerais', 'Mão de obra terceirizada', 'Outros'],
  },
  {
    id: '15',
    codigo: '15.0',
    nome: 'Recursos humanos',
    itens: ['Salários', 'Encargos', 'Benefícios', 'Outros'],
  },
  {
    id: '16',
    codigo: '16.0',
    nome: 'Mapas',
    itens: ['Levantamento topográfico', 'Imagens aéreas', 'Outros'],
  },
  {
    id: '17',
    codigo: '17.0',
    nome: 'Internet e energia',
    itens: ['Energia elétrica', 'Internet', 'Telefonia'],
  },
  {
    id: '18',
    codigo: '18.0',
    nome: 'Preço de animais',
    itens: ['Compra de bovinos', 'Venda de bovinos', 'Outros'],
  },
  {
    id: '19',
    codigo: '19.0',
    nome: 'Parcerias',
    itens: ['Parceiro 1', 'Parceiro 2', 'Outros'],
  },
  {
    id: '20',
    codigo: '20.0',
    nome: 'Assessorias e consultorias',
    itens: ['Consultoria agronômica', 'Consultoria veterinária', 'Outros'],
  },
  {
    id: '21',
    codigo: '21.0',
    nome: 'Impostos e taxas',
    itens: ['ITR', 'SNCR', 'Taxas diversas'],
  },
  {
    id: '22',
    codigo: '22.0',
    nome: 'Dados da fazenda',
    itens: ['Informações gerais'],
  },
  {
    id: '23',
    codigo: '23.0',
    nome: 'Nascimento / pesagem / perdas',
    itens: ['Nascimentos', 'Pesagens', 'Mortalidade', 'Perdas'],
  },
  {
    id: '24',
    codigo: '24.0',
    nome: 'Rateio administrativo',
    itens: ['Administrativo geral'],
  },
  {
    id: '25',
    codigo: '25.0',
    nome: 'Suprimento de caixa',
    itens: ['Suprimentos gerais'],
  },
  {
    id: '26',
    codigo: '26.0',
    nome: 'Despesas diversas',
    itens: ['Alimentação', 'Hospedagem', 'Materiais escritório', 'Outros'],
  },
  {
    id: '27',
    codigo: '27.0',
    nome: 'Movimentação do rebanho / lucro',
    itens: ['Entradas', 'Saídas', 'Lucro bruto', 'Lucro líquido'],
  },
];

const CATEGORY_KEYWORDS = {
  '1': [
    'nutrição',
    'sal mineral',
    'sal comum',
    'concentrado',
    'proteinado',
    'ração',
    'nutribem',
    'matsuda',
  ],
  '2': [
    'vacina',
    'vermífugo',
    'antibiótico',
    'antidiarréico',
    'mosca',
    'brinco',
    'arreio',
    'veterinário',
    'medicamento',
    'seringa',
    'agulha',
    'ferrodex',
    'dectomax',
    'multistar',
    'polistar',
    'ranger',
  ],
  '4': [
    'herbicida',
    'picloran',
    'fluoxipir',
    'triclopir',
    '2,4 d',
    'ureia',
    'map',
    'óleo mineral',
    'age fix',
    'pastagem',
  ],
  '5': [
    'praga',
    'cupim',
    'formiga',
    'controle',
    'biológico',
    'químico',
  ],
  '8': [
    'cerqueiro',
    'estaca',
    'arame',
    'ferrolho',
    'porteira',
    'dobradiça',
    'rolamento',
    'cerca',
    'batente',
    'lixa',
    'tinta',
    'trincha',
  ],
  '10': ['frete', 'transporte', 'caminhão', 'boiadeiro'],
  '11': [
    'trator',
    'máquina',
    'pulverizador',
    'michigan',
    'bomba',
    'paquímetro',
    'mangueira',
    'peça',
    'manutenção',
  ],
  '12': [
    'diesel',
    'gasolina',
    'combustível',
    'lubrificante',
    'castrol',
    'óleo 40',
    'óleo 68',
  ],
  '13': ['calcário', 'gesso', 'adubo', 'npk', 'calagem'],
  '15': ['salário', 'funcionário', 'empregado', 'encargo', 'trabalhador'],
  '17': ['energia', 'luz', 'internet', 'telefone'],
  '21': ['itr', 'imposto', 'taxa', 'sncr'],
};

/**
 * Heuristically suggests category ID based on invoice description or product text.
 */
function sugerirCategoriaPorTexto(texto) {
  if (!texto) return null;
  const normalizado = texto.toLowerCase();

  for (const [catId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (normalizado.includes(kw.toLowerCase())) {
        return catId;
      }
    }
  }

  return null;
}

module.exports = { CATEGORIAS_SISTEMA, CATEGORY_KEYWORDS, sugerirCategoriaPorTexto };
