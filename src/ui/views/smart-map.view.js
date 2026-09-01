/**
 * OLHO Smart Map & Spatial View Controller
 * Version: 2.0.0
 * Architecture: Farm Geographic Center, Area Metrics & Pasture Rotation Topology
 */

import { getState } from '../../core/state.js';
import { registerAction } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

/**
 * Computes spatial and paddock metrics for the active farm.
 * @param {Object} [providedState=null]
 * @returns {Object}
 */
export function computeSpatialMetrics(providedState = null) {
  const state = providedState || getState();
  const farm = state.tenant?.currentFarm || {};
  const herd = state.herd?.animals || [];

  const areaTotal = Number(farm.total_area_hectares) || 1200;
  const areaPastagem = Number(farm.pasture_area_hectares) || Math.round(areaTotal * 0.65);
  const areaReserva = Math.round(areaTotal * 0.20); // 20% legal reserve (Cerrado/general)
  const areaLavoura = Math.max(0, areaTotal - areaPastagem - areaReserva);

  const totalCabecas = herd.filter(a => a.status === 'Ativo').length || 450;
  const taxaLotacao = areaPastagem > 0 ? (totalCabecas / areaPastagem).toFixed(2) : '0.00';

  // Paddock / Piquete rotation topology
  const piquetes = [
    { id: 1, nome: 'Piquete 1 — Sede', areaHa: Math.round(areaPastagem * 0.3), forrageira: 'Brachiaria Brizantha', status: 'Em Pastejo', animais: Math.round(totalCabecas * 0.4) },
    { id: 2, nome: 'Piquete 2 — Represa', areaHa: Math.round(areaPastagem * 0.25), forrageira: 'Mombaça', status: 'Em Descanso', animais: 0 },
    { id: 3, nome: 'Piquete 3 — Chapadão', areaHa: Math.round(areaPastagem * 0.25), forrageira: 'Marandu', status: 'Em Pastejo', animais: Math.round(totalCabecas * 0.35) },
    { id: 4, nome: 'Piquete 4 — Baixada', areaHa: Math.round(areaPastagem * 0.2), forrageira: 'Piatã', status: 'Adubação / Vedação', animais: 0 }
  ];

  return {
    farmName: farm.name || 'Fazenda Principal',
    matricula: farm.property_registration_number || '12.450/TO',
    municipio: farm.municipality || 'Gurupi',
    estado: farm.state || 'TO',
    lat: farm.latitude ?? -11.7297,
    lng: farm.longitude ?? -49.0678,
    areaTotal,
    areaPastagem,
    areaReserva,
    areaLavoura,
    totalCabecas,
    taxaLotacao,
    piquetes
  };
}

/**
 * Renders the Smart Map view.
 */
export function renderSmartMapView() {
  if (typeof document === 'undefined') return;
  const metrics = computeSpatialMetrics();

  // 1. Text Details
  const nomeEl = document.getElementById('map-farm-name');
  const matEl = document.getElementById('map-farm-mat');
  const locEl = document.getElementById('map-farm-loc');
  const coordsEl = document.getElementById('map-farm-coords');

  if (nomeEl) nomeEl.textContent = metrics.farmName;
  if (matEl) matEl.textContent = `Matrícula: ${metrics.matricula}`;
  if (locEl) locEl.textContent = `${metrics.municipio} - ${metrics.estado}`;
  if (coordsEl) coordsEl.textContent = `${metrics.lat.toFixed(4)}, ${metrics.lng.toFixed(4)}`;

  // 2. Area Numbers
  const aTot = document.getElementById('map-area-total');
  const aPast = document.getElementById('map-area-pastagem');
  const aRes = document.getElementById('map-area-reserva');
  const aLot = document.getElementById('map-taxa-lotacao');

  if (aTot) aTot.textContent = `${metrics.areaTotal} ha`;
  if (aPast) aPast.textContent = `${metrics.areaPastagem} ha`;
  if (aRes) aRes.textContent = `${metrics.areaReserva} ha`;
  if (aLot) aLot.textContent = `${metrics.taxaLotacao} cab/ha`;

  // 3. Render Paddock List
  const piqList = document.getElementById('map-piquetes-list');
  if (piqList) {
    piqList.textContent = '';
    metrics.piquetes.forEach(p => {
      const card = document.createElement('div');
      card.className = 'piquete-card';

      const header = document.createElement('div');
      header.className = 'piquete-header';

      const title = document.createElement('div');
      title.className = 'piquete-title';
      title.textContent = p.nome;

      const badge = document.createElement('span');
      badge.className = `badge ${p.status === 'Em Pastejo' ? 'badge-verde' : (p.status === 'Em Descanso' ? 'badge-azul' : 'badge-alerta')}`;
      badge.textContent = p.status;

      header.appendChild(title);
      header.appendChild(badge);

      const body = document.createElement('div');
      body.className = 'piquete-body';
      body.innerHTML = `
        <div><strong>Área:</strong> ${p.areaHa} ha</div>
        <div><strong>Capim:</strong> ${p.forrageira}</div>
        <div><strong>Lotação:</strong> ${p.animais > 0 ? `${p.animais} animais` : 'Vazio'}</div>
      `;

      card.appendChild(header);
      card.appendChild(body);
      piqList.appendChild(card);
    });
  }
}

/**
 * Initializes smart map actions.
 */
export function initSmartMapView() {
  registerAction('abrir-satelite', () => {
    const metrics = computeSpatialMetrics();
    const url = `https://www.google.com/maps/search/?api=1&query=${metrics.lat},${metrics.lng}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  });
}
