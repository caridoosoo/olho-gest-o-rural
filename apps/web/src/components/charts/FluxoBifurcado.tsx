import React from 'react';
import { formatarMoedaBrl } from '../../lib/rural-vocabulary';
import { calcularFluxoBifurcado } from '../../lib/studio-content';

interface FluxoBifurcadoProps {
  entrou: number;
  saiu: number;
  receitaBruta?: number;
  impostosRetidos?: number;
  descricao: string;
  compacto?: boolean;
}

const LARGURA = 260;
const ALTURA = 164;
const X_INICIO = 4;
const X_MEIO_ORIGEM = 78;
const X_FIM = 254;
const ESPESSURA_ORIGEM = 38;
const Y_TOPO_ORIGEM = 72;

function curvaSankey(
  x0: number,
  y0Topo: number,
  h0: number,
  x1: number,
  y1Topo: number,
  h1: number,
): string {
  const cx1 = x0 + (x1 - x0) * 0.48;
  const cx2 = x0 + (x1 - x0) * 0.56;
  return [
    `M ${x0} ${y0Topo}`,
    `C ${cx1} ${y0Topo}, ${cx2} ${y1Topo}, ${x1} ${y1Topo}`,
    `L ${x1} ${y1Topo + h1}`,
    `C ${cx2} ${y1Topo + h1}, ${cx1} ${y0Topo + h0}, ${x0} ${y0Topo + h0}`,
    'Z',
  ].join(' ');
}

export function FluxoBifurcado({
  entrou,
  saiu,
  receitaBruta,
  impostosRetidos,
  descricao,
  compacto = false,
}: FluxoBifurcadoProps) {
  const f = calcularFluxoBifurcado(entrou, saiu);
  const entrouPositivo = Number.isFinite(entrou) && entrou > 0 ? entrou : 0;
  const saiuPositivo = Number.isFinite(saiu) && saiu > 0 ? saiu : 0;
  const somaReal = entrouPositivo + saiuPositivo;

  let hEntrou = 19;
  let hSaiu = 19;

  if (somaReal > 0) {
    if (entrouPositivo <= 0) {
      hEntrou = 3;
      hSaiu = 34;
    } else if (saiuPositivo <= 0) {
      hEntrou = 34;
      hSaiu = 3;
    } else {
      hEntrou = Math.max(
        6,
        Math.min(32, Math.round((entrouPositivo / somaReal) * ESPESSURA_ORIGEM)),
      );
      hSaiu = Math.max(6, ESPESSURA_ORIGEM - hEntrou);
    }
  }

  const destinoEntrouTopo = 18;
  const destinoSaiuTopo = 122;

  const brutoCalculado =
    receitaBruta !== undefined ? receitaBruta : Number((entrouPositivo * 1.015228).toFixed(2));
  const retidoCalculado =
    impostosRetidos !== undefined
      ? impostosRetidos
      : Math.max(0, Number((brutoCalculado - entrouPositivo).toFixed(2)));

  return (
    <div className={`st-sankey-wrap ${compacto ? 'is-compact' : ''}`}>
      <svg
        className="st-fluxo-svg"
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-label={descricao}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="olhoSankeyIn" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#4ADE80" />
          </linearGradient>
          <linearGradient id="olhoSankeyOut" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B86B55" />
            <stop offset="100%" stopColor="#CD6146" />
          </linearGradient>
        </defs>

        {/* Tronco inicial proporcional */}
        <rect
          x={X_INICIO}
          y={Y_TOPO_ORIGEM}
          width={X_MEIO_ORIGEM - X_INICIO + 2}
          height={Math.max(8, hEntrou + Math.round(hSaiu * 0.35))}
          rx="3"
          fill={entrouPositivo > 0 ? '#15803D' : '#94A398'}
        />

        {/* Ramo superior: Entrou Líquido no Banco */}
        <path
          d={curvaSankey(
            X_MEIO_ORIGEM,
            Y_TOPO_ORIGEM,
            hEntrou,
            X_FIM,
            destinoEntrouTopo,
            Math.max(4, hEntrou + 4),
          )}
          fill="url(#olhoSankeyIn)"
          opacity={entrouPositivo > 0 ? 1 : 0.35}
        />

        {/* Ramo inferior: Saiu p/ Custeio da Fazenda */}
        <path
          d={curvaSankey(
            X_MEIO_ORIGEM - 10,
            Y_TOPO_ORIGEM + hEntrou,
            hSaiu,
            X_FIM,
            destinoSaiuTopo,
            Math.max(4, hSaiu + 2),
          )}
          fill="url(#olhoSankeyOut)"
          opacity={saiuPositivo > 0 ? 1 : 0.35}
        />
      </svg>

      <div className="st-sankey-callouts">
        <div className="st-sankey-card st-sankey-card-in">
          <span className="st-sankey-label">
            Entrou líquido no banco ({f.percentualEntrou}%)
          </span>
          <strong className="tabular st-sankey-val-in">{formatarMoedaBrl(entrouPositivo)}</strong>
          <ul className="st-sankey-meta tabular">
            <li>Bruto {formatarMoedaBrl(brutoCalculado)}</li>
            <li>FUNRURAL retido {formatarMoedaBrl(retidoCalculado)}</li>
          </ul>
        </div>

        <div className="st-sankey-card st-sankey-card-out">
          <span className="st-sankey-label">
            Saiu p/ custeio ({f.percentualSaiu}%)
          </span>
          <strong className="tabular st-sankey-val-out">-{formatarMoedaBrl(saiuPositivo)}</strong>
        </div>
      </div>
    </div>
  );
}
