/**
 * OLHO Clima View Controller
 * Version: 2.0.0
 * Architecture: Agro-Meteorological Telemetry Dashboard & Spraying Risk Advisory
 */

import { getState } from '../../core/state.js';
import { fetchWeather } from '../../services/weather.service.js';
import { registerAction } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

export async function carregarClima() {
  if (typeof document === 'undefined') return;

  const cidade = document.getElementById('clima-cidade')?.value?.trim() || 'Gurupi';
  const estadoUf = document.getElementById('clima-estado')?.value || 'TO';
  const { tenant } = getState();
  const farm = tenant.currentFarm;

  const lat = farm?.latitude != null ? farm.latitude : undefined;
  const lng = farm?.longitude != null ? farm.longitude : undefined;

  try {
    const data = await fetchWeather({
      city: cidade,
      state: estadoUf,
      latitude: lat,
      longitude: lng
    });

    const tempEl = document.getElementById('clima-temp');
    const descEl = document.getElementById('clima-desc');
    const localEl = document.getElementById('clima-local');
    const iconEl = document.getElementById('clima-icon');
    const umidEl = document.getElementById('clima-umidade');
    const ventoEl = document.getElementById('clima-vento');
    const chuvaEl = document.getElementById('clima-chuva');

    if (tempEl) tempEl.textContent = `${data.temp}°C`;
    if (descEl) descEl.textContent = data.desc;
    if (localEl) localEl.textContent = `${data.cidade}, ${data.estado}`;
    if (iconEl) iconEl.textContent = data.icon;
    if (umidEl) umidEl.textContent = `${data.umidade}%`;
    if (ventoEl) ventoEl.textContent = `${data.vento} km/h`;
    if (chuvaEl) chuvaEl.textContent = `${data.chuva} mm`;

    // 1. Render 7-day forecast
    const prevEl = document.getElementById('previsao-7dias');
    if (prevEl) {
      prevEl.textContent = '';
      data.previsao.forEach(p => {
        const diaDiv = document.createElement('div');
        diaDiv.className = 'clima-dia';

        const nomeDiv = document.createElement('div');
        nomeDiv.className = 'clima-dia-nome';
        nomeDiv.textContent = p.diaSemana;

        const iconDiv = document.createElement('div');
        iconDiv.className = 'clima-dia-icon';
        iconDiv.textContent = p.icon;

        const tempDiv = document.createElement('div');
        tempDiv.className = 'clima-dia-temp';
        tempDiv.textContent = `${p.tempMax}°/${p.tempMin}°`;

        const precipDiv = document.createElement('div');
        precipDiv.style.fontSize = '.7rem';
        precipDiv.style.opacity = '.7';
        precipDiv.style.marginTop = '.2rem';
        precipDiv.textContent = `${p.chuvaMm}mm`;

        diaDiv.appendChild(nomeDiv);
        diaDiv.appendChild(iconDiv);
        diaDiv.appendChild(tempDiv);
        diaDiv.appendChild(precipDiv);
        prevEl.appendChild(diaDiv);
      });
    }

    // 2. Render Agro Alerts
    const aEl = document.getElementById('alertas-clima');
    if (aEl) {
      aEl.textContent = '';
      data.alertas.forEach(a => {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alerta alerta-${a.tipo === 'perigo' ? 'aviso' : a.tipo === 'sucesso' ? 'sucesso' : 'info'}`;
        alertDiv.textContent = a.txt;
        aEl.appendChild(alertDiv);
      });
    }
  } catch (err) {
    console.error('[Clima View] Load failed:', err);
    const descEl = document.getElementById('clima-desc');
    const tempEl = document.getElementById('clima-temp');
    if (descEl) descEl.textContent = 'Erro ao carregar clima';
    if (tempEl) tempEl.textContent = '--°C';
    mostrarToast('Não foi possível carregar o clima no momento.');
  }
}

export function initClimaView() {
  registerAction('atualizar-clima', () => carregarClima());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.carregarClima = carregarClima;
}
