/**
 * OLHO Localização View Controller
 * Version: 2.0.0
 * Architecture: Geo-Referencing, Farm Boundaries & Coordinate Mapping
 */

import { getState } from '../../core/state.js';
import { updateFarmMetadata } from '../../services/tenant.service.js';
import { registerAction } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';
import { validarCoordenadasBR } from '../../utils/validators.js';
import { parseNumeroBR } from '../../utils/parsers.js';

export function preencherDadosFazenda() {
  if (typeof document === 'undefined') return;
  const { tenant } = getState();
  const f = tenant.currentFarm;
  if (!f) return;

  const ids = {
    'loc-nome': f.name || '',
    'loc-matricula': f.registration_number || '',
    'loc-area': f.area_hectares ?? '',
    'loc-pastagem': f.productive_area_hectares ?? '',
    'loc-lat': f.latitude ?? '',
    'loc-lng': f.longitude ?? '',
    'loc-municipio': f.municipality || '',
    'loc-estado': f.state_code || 'TO'
  };

  Object.entries(ids).forEach(([id, v]) => {
    const e = document.getElementById(id);
    if (e) e.value = v;
  });

  const latDisplay = document.getElementById('lat-display');
  const lngDisplay = document.getElementById('lng-display');
  const munDisplay = document.getElementById('mun-display');
  const estDisplay = document.getElementById('est-display');

  if (latDisplay) latDisplay.textContent = f.latitude != null ? String(f.latitude) : '-';
  if (lngDisplay) lngDisplay.textContent = f.longitude != null ? String(f.longitude) : '-';
  if (munDisplay) munDisplay.textContent = f.municipality || '-';
  if (estDisplay) estDisplay.textContent = f.state_code || '-';
}

export function usarGeolocalizacao() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    mostrarToast('⚠️ Geolocalização não suportada neste navegador.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    pos => {
      const latVal = pos.coords.latitude;
      const lngVal = pos.coords.longitude;
      const geoCheck = validarCoordenadasBR(latVal, lngVal);
      if (!geoCheck.valid) {
        mostrarToast(`⚠️ ${geoCheck.error}`);
        return;
      }

      const lat = geoCheck.lat.toFixed(6);
      const lng = geoCheck.lng.toFixed(6);

      const latInput = document.getElementById('loc-lat');
      const lngInput = document.getElementById('loc-lng');
      const latDisplay = document.getElementById('lat-display');
      const lngDisplay = document.getElementById('lng-display');

      if (latInput) latInput.value = lat;
      if (lngInput) lngInput.value = lng;
      if (latDisplay) latDisplay.textContent = lat;
      if (lngDisplay) lngDisplay.textContent = lng;

      const mapaArea = document.getElementById('mapa-area');
      if (mapaArea) {
        mapaArea.textContent = '';

        const iconDiv = document.createElement('div');
        iconDiv.style.fontSize = '2.5rem';
        iconDiv.textContent = '📍';

        const titleDiv = document.createElement('div');
        titleDiv.style.fontWeight = '600';
        titleDiv.style.color = 'var(--verde)';
        titleDiv.textContent = 'Localização Capturada!';

        const coordsDiv = document.createElement('div');
        coordsDiv.style.fontSize = '.85rem';
        coordsDiv.textContent = `Lat: ${lat} | Lng: ${lng}`;

        const mapLink = document.createElement('a');
        mapLink.href = `https://www.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`;
        mapLink.target = '_blank';
        mapLink.rel = 'noopener noreferrer';
        mapLink.className = 'btn btn-primario';
        mapLink.style.marginTop = '.5rem';
        mapLink.style.textDecoration = 'none';
        mapLink.textContent = '🗺 Ver no Google Maps';

        mapaArea.appendChild(iconDiv);
        mapaArea.appendChild(titleDiv);
        mapaArea.appendChild(coordsDiv);
        mapaArea.appendChild(mapLink);
      }

      mostrarToast('📍 Localização GPS capturada com sucesso!');
    },
    err => {
      console.error('[Localização View] GPS error:', err);
      mostrarToast('⚠️ Não foi possível obter a localização GPS.');
    }
  );
}

export async function salvarLocalizacao() {
  const { tenant } = getState();
  if (!tenant.activeFarmId) {
    mostrarToast('⚠️ Selecione uma fazenda ativa.');
    return;
  }

  const latRaw = document.getElementById('loc-lat')?.value?.trim();
  const lngRaw = document.getElementById('loc-lng')?.value?.trim();

  let latNum = null;
  let lngNum = null;

  if (latRaw || lngRaw) {
    const geoCheck = validarCoordenadasBR(latRaw, lngRaw);
    if (!geoCheck.valid) {
      mostrarToast(`⚠️ ${geoCheck.error}`);
      return;
    }
    latNum = geoCheck.lat;
    lngNum = geoCheck.lng;
  }

  const payload = {
    name: document.getElementById('loc-nome')?.value?.trim() || '',
    registration_number: document.getElementById('loc-matricula')?.value?.trim() || null,
    area_hectares: parseNumeroBR(document.getElementById('loc-area')?.value) || null,
    productive_area_hectares: parseNumeroBR(document.getElementById('loc-pastagem')?.value) || null,
    latitude: latNum,
    longitude: lngNum,
    municipality: document.getElementById('loc-municipio')?.value?.trim() || null,
    state_code: document.getElementById('loc-estado')?.value || null
  };

  try {
    await updateFarmMetadata(tenant.activeFarmId, payload);
    preencherDadosFazenda();
    mostrarToast('💾 Dados da propriedade atualizados com sucesso!');
  } catch (err) {
    console.error('[Localização View] Save failed:', err);
    mostrarToast(`⚠️ Não foi possível salvar: ${err.message}`);
  }
}

export function initLocalizacaoView() {
  registerAction('usar-geolocalizacao', () => usarGeolocalizacao());
  registerAction('salvar-localizacao', () => salvarLocalizacao());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.usarGeolocalizacao = usarGeolocalizacao;
  window.salvarLocalizacao = salvarLocalizacao;
  window.preencherDadosFazenda = preencherDadosFazenda;
}
