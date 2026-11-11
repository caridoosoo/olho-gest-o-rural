import { createHash } from 'node:crypto';
import type { CategoriaEraRebanho } from '@olho/shared';
import type {
  EspelhoRebanhoItemDto,
  SemaforoDivergenciaRebanho,
} from '../repositories/olho.repository.js';

export const CATEGORIAS_ERA_ORDEM: readonly {
  era: CategoriaEraRebanho;
  nomeExibicao: string;
}[] = [
  { era: 'vaca', nomeExibicao: 'Vacas Matriz / Cria' },
  { era: 'bezerro', nomeExibicao: 'Bezerros Machos (0–12m)' },
  { era: 'bezerra', nomeExibicao: 'Bezerras Fêmeas (0–12m)' },
  { era: 'garrote', nomeExibicao: 'Garrotes (13–24m)' },
  { era: 'novilha', nomeExibicao: 'Novilhas (13–24m)' },
  { era: 'boi_magro', nomeExibicao: 'Bois Magros (Recria)' },
  { era: 'boi_gordo', nomeExibicao: 'Bois Gordos (Engorda/Abate)' },
  { era: 'touro', nomeExibicao: 'Touros Reprodutores' },
];

export function classificarSemaforoRebanho(divergencia: number): SemaforoDivergenciaRebanho {
  const abs = Math.abs(divergencia);
  if (abs === 0) return 'sincronizado';
  if (abs <= 5) return 'atencao';
  return 'divergente';
}

export function agregarEspelhoPorEra(
  movimentos: ReadonlyArray<{
    categoriaEra: CategoriaEraRebanho;
    direcaoMovimento: 1 | -1;
    quantidadeCabecas: number;
    afetaSaldoFisico: boolean;
    afetaSaldoAdapec: boolean;
  }>,
): {
  totalPastoReal: number;
  totalFichaAdapec: number;
  divergenciaTotal: number;
  semaforoGeral: SemaforoDivergenciaRebanho;
  categorias: EspelhoRebanhoItemDto[];
} {
  const mapFisico = new Map<CategoriaEraRebanho, number>();
  const mapAdapec = new Map<CategoriaEraRebanho, number>();

  for (const m of movimentos) {
    const delta = m.direcaoMovimento * m.quantidadeCabecas;
    if (m.afetaSaldoFisico) {
      mapFisico.set(m.categoriaEra, (mapFisico.get(m.categoriaEra) ?? 0) + delta);
    }
    if (m.afetaSaldoAdapec) {
      mapAdapec.set(m.categoriaEra, (mapAdapec.get(m.categoriaEra) ?? 0) + delta);
    }
  }

  let totalPastoReal = 0;
  let totalFichaAdapec = 0;
  let maxAbsPorEra = 0;

  const categorias: EspelhoRebanhoItemDto[] = CATEGORIAS_ERA_ORDEM.map(({ era, nomeExibicao }) => {
    const saldoPastoReal = Math.max(0, mapFisico.get(era) ?? 0);
    const saldoFichaAdapec = Math.max(0, mapAdapec.get(era) ?? 0);
    const divergenciaCabecas = saldoPastoReal - saldoFichaAdapec;
    totalPastoReal += saldoPastoReal;
    totalFichaAdapec += saldoFichaAdapec;
    maxAbsPorEra = Math.max(maxAbsPorEra, Math.abs(divergenciaCabecas));

    return {
      categoriaEra: era,
      nomeExibicao,
      saldoPastoReal,
      saldoFichaAdapec,
      divergenciaCabecas,
      semaforo: classificarSemaforoRebanho(divergenciaCabecas),
    };
  });

  const divergenciaTotal = totalPastoReal - totalFichaAdapec;
  const semaforoGeral = classificarSemaforoRebanho(
    Math.max(Math.abs(divergenciaTotal), maxAbsPorEra),
  );

  return {
    totalPastoReal,
    totalFichaAdapec,
    divergenciaTotal,
    semaforoGeral,
    categorias,
  };
}

/** Gera chave de acesso NFP-e de 44 dígitos determinística para ambiente local/homologação */
export function gerarChaveNfpe44Digitos(params: {
  uf: string;
  dataEmissao: string;
  numeroNota: number;
  serie: number;
  seedId: string;
}): string {
  const ufCod = params.uf.toUpperCase() === 'GO' ? '52' : params.uf.toUpperCase() === 'MT' ? '51' : '17';
  const aamm = `${params.dataEmissao.slice(2, 4)}${params.dataEmissao.slice(5, 7)}`;
  const hashDigits = createHash('sha256')
    .update(params.seedId)
    .digest('hex')
    .replace(/[a-f]/gi, (c) => String(Number.parseInt(c, 16) % 10));

  const doc14 = hashDigits.slice(0, 14).padEnd(14, '1');
  const modelo = '55';
  const serie3 = String(params.serie).padStart(3, '0').slice(-3);
  const num9 = String(params.numeroNota).padStart(9, '0').slice(-9);
  const tpEmis = '1';
  const cnf8 = hashDigits.slice(14, 22).padEnd(8, '7');
  const base43 = `${ufCod}${aamm}${doc14}${modelo}${serie3}${num9}${tpEmis}${cnf8}`;

  // Módulo 11 oficial SEFAZ
  let peso = 2;
  let soma = 0;
  for (let i = base43.length - 1; i >= 0; i--) {
    soma += Number(base43[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  const dv = resto === 0 || resto === 1 ? 0 : 11 - resto;
  return `${base43}${dv}`;
}
