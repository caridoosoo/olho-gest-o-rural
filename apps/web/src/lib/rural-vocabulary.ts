import type { PerfilProdutivoFazenda } from '@olho/shared';

export interface VocabularioFazenda {
  rotuloPerfil: string;
  perguntaDestinoOperacional: string;
  exemploDestinoOperacional: string;
  nomeCaixaMaoCampo: string;
  acaoSuprimentoCurta: string;
  exemploReceitaPrincipal: string;
  exemploGastoPrincipal: string;
  dicaSimuladorNfePadrao: 'vacina_manejo' | 'semente_lavoura' | 'herbicida_pasto';
}

const DICIONARIO_PERFIL: Record<PerfilProdutivoFazenda, VocabularioFazenda> = {
  pecuaria: {
    rotuloPerfil: 'Pecuária (Corte ou Leite)',
    perguntaDestinoOperacional: 'Para qual Pasto, Lote ou Máquina foi?',
    exemploDestinoOperacional: 'Ex.: Pasto Mombaça 01, Lote Engorda ou Trator MF 292',
    nomeCaixaMaoCampo: 'Dinheiro na Mão do Vaqueiro / Gerente',
    acaoSuprimentoCurta: 'Passar Dinheiro p/ Vaqueiro',
    exemploReceitaPrincipal: 'Ex.: Venda de 25 Bois Gordos p/ Frigorífico',
    exemploGastoPrincipal: 'Ex.: 20 sc de Sal Mineral Matsuda',
    dicaSimuladorNfePadrao: 'vacina_manejo',
  },
  lavoura: {
    rotuloPerfil: 'Lavoura & Grãos',
    perguntaDestinoOperacional: 'Para qual Talhão, Safra ou Máquina foi?',
    exemploDestinoOperacional: 'Ex.: Talhão Sede 01, Safra Soja 26/27 ou Colheitadeira',
    nomeCaixaMaoCampo: 'Dinheiro na Mão do Gerente / Operador',
    acaoSuprimentoCurta: 'Passar Dinheiro p/ Gerente',
    exemploReceitaPrincipal: 'Ex.: Entrega de 1.200 sc de Soja na Cerealista',
    exemploGastoPrincipal: 'Ex.: Semente Certificada ou Defensivo Safra',
    dicaSimuladorNfePadrao: 'semente_lavoura',
  },
  misto: {
    rotuloPerfil: 'Misto (Pecuária + Lavoura / ILP)',
    perguntaDestinoOperacional: 'Para qual Pasto, Talhão ou Máquina foi?',
    exemploDestinoOperacional: 'Ex.: Pasto 01, Talhão Soja ou Trator MF 292',
    nomeCaixaMaoCampo: 'Dinheiro na Mão do Gerente / Campo',
    acaoSuprimentoCurta: 'Passar Dinheiro p/ Campo',
    exemploReceitaPrincipal: 'Ex.: Venda de Boi Gordo ou Sacas da Colheita',
    exemploGastoPrincipal: 'Ex.: Sal Mineral, Sementes ou Óleo Diesel S10',
    dicaSimuladorNfePadrao: 'herbicida_pasto',
  },
};

export function obterVocabularioPorPerfil(
  perfil: PerfilProdutivoFazenda,
): VocabularioFazenda {
  return DICIONARIO_PERFIL[perfil];
}

export function formatarMoedaBrl(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatarDataCurtaBr(isoDateOrDateTime: string | null | undefined): string {
  if (!isoDateOrDateTime) return '—';
  const iso = isoDateOrDateTime.slice(0, 10);
  const parts = iso.split('-');
  if (parts.length !== 3) return isoDateOrDateTime;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function calcularTotalTempoReal(quantidadeStr: string, valorUnitarioStr: string): {
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
} {
  const q = Number(quantidadeStr.replace(',', '.'));
  const u = Number(valorUnitarioStr.replace(',', '.'));
  const quantidade = Number.isFinite(q) && q > 0 ? q : 0;
  const valorUnitario = Number.isFinite(u) && u >= 0 ? u : 0;
  const valorTotal = Math.round(quantidade * valorUnitario * 100) / 100;
  return { quantidade, valorUnitario, valorTotal };
}

export function calcularPreviaNfpeTempoReal(params: {
  tipoOperacao: 'venda_gado' | 'venda_graos' | 'remessa_conserto';
  quantidadeStr: string;
  valorUnitarioStr: string;
  aliquotaFunruralPct: number;
  descontarFunruralNaNota: boolean;
}): {
  quantidade: number;
  valorUnitario: number;
  valorBruto: number;
  valorFunruralRetido: number;
  valorLiquidoReceber: number;
  geraReceitaCaixa: boolean;
} {
  const { quantidade, valorUnitario, valorTotal: valorBruto } = calcularTotalTempoReal(
    params.quantidadeStr,
    params.valorUnitarioStr,
  );
  const geraReceitaCaixa = params.tipoOperacao !== 'remessa_conserto';
  const valorFunruralRetido =
    geraReceitaCaixa && params.descontarFunruralNaNota && params.aliquotaFunruralPct > 0
      ? Math.round(valorBruto * (params.aliquotaFunruralPct / 100) * 100) / 100
      : 0;
  const valorLiquidoReceber = Math.max(
    0,
    Math.round((valorBruto - valorFunruralRetido) * 100) / 100,
  );
  return {
    quantidade,
    valorUnitario,
    valorBruto,
    valorFunruralRetido,
    valorLiquidoReceber,
    geraReceitaCaixa,
  };
}

export function formatarChaveAcesso44(chave: string): string {
  const digitos = chave.replace(/\D/g, '');
  if (!digitos) return '—';
  return digitos.match(/.{1,4}/g)?.join(' ') ?? digitos;
}

export function descreverSemaforoRebanho(
  semaforo: 'sincronizado' | 'atencao' | 'divergente',
  divergenciaTotal: number,
): string {
  if (semaforo === 'sincronizado') {
    return 'Pasto Real e Ficha ADAPEC batem 100% — pronto para tirar GTA sem bloqueio.';
  }
  const abs = Math.abs(divergenciaTotal);
  const sentido =
    divergenciaTotal > 0
      ? `${abs} cabeça(s) a mais no pasto do que na Ficha ADAPEC`
      : divergenciaTotal < 0
        ? `${abs} cabeça(s) a menos no pasto do que na Ficha ADAPEC`
        : 'Diferença de era entre Pasto Real e Ficha ADAPEC';
  return semaforo === 'atencao'
    ? `Atenção leve: ${sentido}. Declare na próxima campanha.`
    : `Divergência ativa: ${sentido}. Sincronize a Ficha ADAPEC antes de pedir GTA.`;
}

export interface ExemploCopilotoCampo {
  id: string;
  rotuloBotao: string;
  modalidade: 'audio_transcricao' | 'foto_recibo' | 'whatsapp_texto';
  texto: string;
}

export function obterExemplosCopilotoCampo(
  perfil: PerfilProdutivoFazenda,
): ExemploCopilotoCampo[] {
  if (perfil === 'lavoura') {
    return [
      {
        id: 'voz_semente',
        rotuloBotao: 'Áudio: 15 sc Ureia Talhão Sede',
        modalidade: 'audio_transcricao',
        texto:
          'Comprei 15 sacos de ureia na Cooperativa Agro por 185 reais cada no Pix para o Talhão Sede 01',
      },
      {
        id: 'wpp_diarias',
        rotuloBotao: 'WhatsApp: 8 Diárias Roçada',
        modalidade: 'whatsapp_texto',
        texto: 'Paguei 8 diárias de roçada a 250 reais pro Sebastião no Pix',
      },
      {
        id: 'ocr_diesel',
        rotuloBotao: 'Recibo: 80L Diesel S10 Trator',
        modalidade: 'foto_recibo',
        texto:
          'CUPOM FISCAL AUTO POSTO ESTRADA - 80 LITROS OLEO DIESEL S10 X R$ 6,15 = R$ 492,00 - PIX - TRATOR MF 292',
      },
    ];
  }

  return [
    {
      id: 'voz_milho',
      rotuloBotao: 'Áudio: 20 sc Milho Pasto Mombaça',
      modalidade: 'audio_transcricao',
      texto:
        'Comprei 20 sacos de milho na Casa do Fazendeiro por 65 reais cada no Pix para o Pasto Mombaça 01',
    },
    {
      id: 'wpp_motosserra',
      rotuloBotao: 'WhatsApp: 10 Diárias Motosserra',
      modalidade: 'whatsapp_texto',
      texto: 'Paguei 10 diárias de motosserra a 430 reais pro Jandson no Pix',
    },
    {
      id: 'ocr_diesel',
      rotuloBotao: 'Foto Cupom: 80L Diesel Trator MF 292',
      modalidade: 'foto_recibo',
      texto:
        'CUPOM FISCAL AUTO POSTO ESTRADA - 80 LITROS OLEO DIESEL S10 X R$ 6,15 = R$ 492,00 - PIX - TRATOR MF 292',
    },
  ];
}

export function descreverJanelaSefazDfe(
  proximaConsultaPermitidaEm: string | null | undefined,
  agoraMs = Date.now(),
): {
  bloqueada: boolean;
  minutosRestantes: number;
  mensagem: string;
} {
  if (!proximaConsultaPermitidaEm) {
    return {
      bloqueada: false,
      minutosRestantes: 0,
      mensagem: 'Pronto para buscar novas NF-e na SEFAZ pelo último NSU.',
    };
  }

  const alvoMs = Date.parse(proximaConsultaPermitidaEm);
  if (Number.isNaN(alvoMs) || alvoMs <= agoraMs) {
    return {
      bloqueada: false,
      minutosRestantes: 0,
      mensagem: 'Janela de 60 minutos concluída — busca liberada na SEFAZ.',
    };
  }

  const minutosRestantes = Math.max(1, Math.ceil((alvoMs - agoraMs) / 60_000));
  return {
    bloqueada: true,
    minutosRestantes,
    mensagem: `Trava anti-bloqueio SEFAZ (cStat 656): aguarde ${minutosRestantes} min para próxima consulta.`,
  };
}

export function descreverAlertaGalpao(
  nivel: 'critico' | 'atencao' | 'ok',
  saldoAtual: number,
  estoqueMinimo: number,
  unidade: string,
): string {
  if (nivel === 'critico') {
    return `Repor urgente: restam ${saldoAtual} ${unidade} (mínimo ${estoqueMinimo} ${unidade}).`;
  }
  if (nivel === 'atencao') {
    return `Abaixo do mínimo: ${saldoAtual} ${unidade} no galpão (mínimo ${estoqueMinimo} ${unidade}).`;
  }
  return `Abastecido: ${saldoAtual} ${unidade} disponíveis no galpão.`;
}
