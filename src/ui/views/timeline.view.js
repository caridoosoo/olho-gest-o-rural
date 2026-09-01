/**
 * OLHO Operational Timeline View Controller
 * Version: 2.0.0
 * Architecture: Interactive Chronological Feed View with Live Filtering
 */

import { generateTimelineEvents, filterTimelineEvents } from '../components/timeline.js';
import { registerAction, registerChange, registerInput } from '../../core/events.js';
import { formatarData } from '../../utils/formatters.js';

let activeTimelineFilter = 'todos';
let activeTimelineSearch = '';

/**
 * Renders the Operational Timeline view.
 */
export function renderTimelineView() {
  if (typeof document === 'undefined') return;
  const listEl = document.getElementById('timeline-events-list');
  const countEl = document.getElementById('timeline-events-count');
  if (!listEl) return;

  const allEvents = generateTimelineEvents();
  const filtered = filterTimelineEvents(allEvents, activeTimelineFilter, activeTimelineSearch);

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'evento' : 'eventos'}`;
  }

  listEl.textContent = '';

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-timeline';
    empty.innerHTML = `
      <div class="empty-icon"></div>
      <div class="empty-title">Nenhum evento encontrado</div>
      <div class="empty-sub">Tente ajustar os filtros de busca ou registrar novas movimentações.</div>
    `;
    listEl.appendChild(empty);
    return;
  }

  filtered.forEach(ev => {
    const item = document.createElement('div');
    item.className = 'timeline-event-item';

    const iconCol = document.createElement('div');
    iconCol.className = 'timeline-icon-col';
    const iconBubble = document.createElement('div');
    iconBubble.className = `timeline-icon-bubble domain-${ev.type}`;
    iconBubble.textContent = ev.icon;
    iconCol.appendChild(iconBubble);

    const contentCol = document.createElement('div');
    contentCol.className = 'timeline-content-col';

    const header = document.createElement('div');
    header.className = 'timeline-item-header';

    const title = document.createElement('div');
    title.className = 'timeline-item-title';
    title.textContent = ev.title;

    const dateBadge = document.createElement('span');
    dateBadge.className = 'timeline-date-badge';
    dateBadge.textContent = formatarData(ev.date);

    header.appendChild(title);
    header.appendChild(dateBadge);

    const desc = document.createElement('div');
    desc.className = 'timeline-item-desc';
    desc.textContent = ev.description;

    const footer = document.createElement('div');
    footer.className = 'timeline-item-footer';

    const tag = document.createElement('span');
    tag.className = `badge ${ev.badgeClass || 'badge-verde'}`;
    tag.textContent = ev.badge;

    const domainTag = document.createElement('span');
    domainTag.className = 'timeline-domain-label';
    domainTag.textContent = ev.domain;

    footer.appendChild(tag);
    footer.appendChild(domainTag);

    contentCol.appendChild(header);
    contentCol.appendChild(desc);
    contentCol.appendChild(footer);

    item.appendChild(iconCol);
    item.appendChild(contentCol);
    listEl.appendChild(item);
  });
}

/**
 * Initializes timeline view action and filter listeners.
 */
export function initTimelineView() {
  registerChange('timeline-filter', (e, selectEl) => {
    activeTimelineFilter = selectEl.value;
    renderTimelineView();
  });

  registerInput('timeline-search', (e, inputEl) => {
    activeTimelineSearch = inputEl.value;
    renderTimelineView();
  });

  registerAction('filter-timeline-tab', (e, target) => {
    activeTimelineFilter = target.dataset.timelineTab || 'todos';
    document.querySelectorAll('.tab-timeline').forEach(btn => {
      btn.classList.toggle('ativo', btn.dataset.timelineTab === activeTimelineFilter);
    });
    renderTimelineView();
  });
}
