/**
 * Warm-parchment HUD, bespoke inline SVG hotbar icons, Market/Upgrades/Calendar
 * drawer, and Season Harvest Ledger plaque.
 */

import { CROP_ORDER, getCropSpec, isCropInSeason } from './crops.js';
import {
  getProducePrice,
  getSeedPrice,
  PRODUCE_CATALOG,
  UPGRADE_CATALOG,
} from './economy.js';
import { getCurrentDayInfo, getHotbarSlots, getLedgerSummary } from './farm-world.js';

export function createHudController(hudRoot, callbacks) {
  let lastHtmlSig = '';

  function formatTime(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.floor(minutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function render(state) {
    const dayInfo = getCurrentDayInfo(state);
    const hotbar = getHotbarSlots(state);
    const timeStr = formatTime(state.timeMinutes);
    const isMarketOpen = state.activeModal === 'market';
    const isCalendarOpen = state.activeModal === 'calendar';
    const isLedgerOpen = state.activeModal === 'ledger';

    const produceCount = Object.values(state.inventory.produce).reduce((a, b) => a + b, 0);
    const sig = JSON.stringify({
      d: state.totalDay,
      t: timeStr,
      g: state.gold,
      e: state.energy,
      s: state.selectedSlot,
      m: state.activeModal,
      st: state.bannerTimer > 0 ? state.statusBanner : '',
      hb: hotbar.map((h) => `${h.id}:${h.count}`),
      up: state.upgrades,
      inv: state.inventory,
      sfx: callbacks.isMuted(),
      pc: produceCount,
    });
    if (sig === lastHtmlSig) return;
    lastHtmlSig = sig;

    const fairDaysLeft = ((6 - dayInfo.dayInSeason) + 7) % 7;
    const fairCueText = dayInfo.isFair
      ? `FAIR DAY: ${getCropSpec(dayInfo.fairCropId).name} +45%`
      : fairDaysLeft === 1
        ? 'FAIR TOMORROW'
        : `FAIR IN ${fairDaysLeft}d`;

    const energyPct = Math.max(0, Math.min(100, Math.round((state.energy / state.maxEnergy) * 100)));

    hudRoot.innerHTML = `
      <div class="top-ribbon">
        <div class="parchment-bar hud-interactive">
          <span class="brand-chip">Sunvale Millstead</span>
          <span class="stat-pill">${dayInfo.season.toUpperCase()} &middot; DAY ${dayInfo.dayInSeason} &middot; ${timeStr} &middot; ${dayInfo.weather.toUpperCase()}</span>
          <span class="stat-pill gold">${state.gold.toLocaleString('en-US')}g</span>
          <div class="energy-meter">
            <span>EN ${state.energy}/${state.maxEnergy}</span>
            <div class="energy-track"><div class="energy-fill" style="width:${energyPct}%"></div></div>
          </div>
          <span class="fair-cue">${fairCueText}</span>
        </div>

        <div class="action-pills hud-interactive">
          <button class="pill-btn ${isMarketOpen ? 'active' : ''}" data-action="toggle-market">Market &amp; Upgrades [M]</button>
          <button class="pill-btn ${isCalendarOpen ? 'active' : ''}" data-action="toggle-calendar">Calendar [C]</button>
          <button class="pill-btn primary" data-action="end-day">End Day [E]</button>
          <button class="pill-btn ${isLedgerOpen ? 'active' : ''}" data-action="toggle-ledger">Ledger</button>
          <button class="pill-btn" data-action="toggle-sfx">${callbacks.isMuted() ? 'SFX: Off' : 'SFX: On'}</button>
        </div>
      </div>

      ${
        state.bannerTimer > 0 && state.statusBanner && !isLedgerOpen
          ? `<div class="status-toast">${escapeHtml(state.statusBanner)}</div>`
          : ''
      }

      ${!isLedgerOpen ? renderHotbarHtml(hotbar, state.selectedSlot, isMarketOpen || isCalendarOpen) : ''}
      ${isMarketOpen || isCalendarOpen ? renderSideDrawerHtml(state, dayInfo, isCalendarOpen) : ''}
      ${isLedgerOpen ? renderLedgerHtml(state) : ''}
    `;

    bindEvents();
  }

  function bindEvents() {
    hudRoot.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const action = el.getAttribute('data-action');
        if (action === 'toggle-market') callbacks.onToggleModal('market');
        else if (action === 'toggle-calendar') callbacks.onToggleModal('calendar');
        else if (action === 'toggle-ledger') callbacks.onToggleModal('ledger');
        else if (action === 'close-modal') callbacks.onToggleModal(null);
        else if (action === 'end-day') callbacks.onEndDay();
        else if (action === 'toggle-sfx') callbacks.onToggleSfx();
        else if (action === 'select-slot') callbacks.onSelectSlot(Number(el.getAttribute('data-slot')));
        else if (action === 'buy-seed') callbacks.onBuySeed(el.getAttribute('data-crop'), 1);
        else if (action === 'sell-one') callbacks.onSellProduce(el.getAttribute('data-prod'), 1);
        else if (action === 'sell-all') callbacks.onSellAll();
        else if (action === 'buy-upgrade') callbacks.onBuyUpgrade(el.getAttribute('data-upgrade'));
        else if (action === 'new-season') callbacks.onNewSeason();
      });
    });
  }

  return { render };
}

function renderHotbarHtml(hotbar, selectedSlot, drawerOpen) {
  const slotsHtml = hotbar
    .map((slot, index) => {
      const selectedClass = index === selectedSlot ? 'selected' : '';
      const kindClass = `kind-${slot.kind}`;
      const qtyHtml =
        slot.count === null
          ? ''
          : `<span class="slot-qty ${slot.count === 0 ? 'empty' : ''}">&times;${slot.count}</span>`;
      const tagHtml =
        slot.kind === 'seed'
          ? '<span class="slot-tag seed">SEED</span>'
          : slot.kind === 'produce'
            ? '<span class="slot-tag good">GOOD</span>'
            : '';
      return `
        <button class="hotbar-slot ${kindClass} ${selectedClass}" data-action="select-slot" data-slot="${index}" title="${escapeHtml(slot.label)} [${slot.key}]">
          <span class="slot-key">${slot.key}</span>
          ${qtyHtml}
          <span class="slot-icon">${renderSvgIcon(slot.kind, slot.id)}</span>
          <span class="slot-name">${escapeHtml(shortLabel(slot.label, slot.kind))}</span>
          ${tagHtml}
        </button>
      `;
    })
    .join('');

  return `<div class="hotbar-wrap ${drawerOpen ? 'with-drawer' : ''} hud-interactive">${slotsHtml}</div>`;
}

function renderSideDrawerHtml(state, dayInfo, focusCalendar) {
  const seasonDays = state.calendar.filter((d) => d.season === dayInfo.season);
  const calendarHtml = `
    <div class="section-card">
      <div class="section-heading">
        <span>${dayInfo.season} Season Calendar</span>
        <span>${state.totalDay}/21 Days</span>
      </div>
      <div class="calendar-strip">
        ${seasonDays
          .map((d) => {
            const cls = [
              'cal-cell',
              d.totalDay === state.totalDay ? 'today' : '',
              d.isFair ? 'fair' : '',
            ]
              .filter(Boolean)
              .join(' ');
            const weatherTag = d.isFair ? 'FAIR' : d.weather === 'Rainy' ? 'RAIN' : 'SUN';
            return `<div class="${cls}"><div class="cal-day">D${d.dayInSeason}</div><div class="cal-tag">${weatherTag}</div></div>`;
          })
          .join('')}
      </div>
    </div>
  `;

  const seedRowsHtml = CROP_ORDER.map((cropId) => {
    const spec = getCropSpec(cropId);
    const inSeason = isCropInSeason(cropId, dayInfo.season);
    const owned = state.inventory.seeds[cropId] ?? 0;
    const cost = getSeedPrice(cropId);
    const canBuy = inSeason && state.gold >= cost;
    return `
      <div class="market-row">
        <div class="row-info">
          <span class="row-title">${spec.name} Seeds (&times;${owned})</span>
          <span class="row-sub">${spec.daysToGrow}d &middot; Sells ${spec.sellPrice * spec.yieldCount}g &middot; ${inSeason ? 'In Season' : spec.seasons.join('/')}</span>
        </div>
        <button class="mini-btn" data-action="buy-seed" data-crop="${cropId}" ${canBuy ? '' : 'disabled'}>Buy ${cost}g</button>
      </div>
    `;
  }).join('');

  const produceEntries = Object.entries(state.inventory.produce).filter(([, qty]) => qty > 0);
  const produceRowsHtml =
    produceEntries.length === 0
      ? `<div class="row-sub">Harvest ripe crops or tend barn animals to fill your basket.</div>`
      : produceEntries
          .map(([prodId, qty]) => {
            const unit = getProducePrice(prodId, dayInfo, state.upgrades);
            return `
              <div class="market-row">
                <div class="row-info">
                  <span class="row-title">${PRODUCE_CATALOG[prodId].name} &times;${qty}</span>
                  <span class="row-sub">${unit}g each</span>
                </div>
                <button class="mini-btn accent" data-action="sell-one" data-prod="${prodId}">Sell +${unit}g</button>
              </div>
            `;
          })
          .join('');

  const upgradesHtml = UPGRADE_CATALOG.map((upg) => {
    const owned = Boolean(state.upgrades[upg.id]);
    const canAfford = state.gold >= upg.cost;
    return `
      <div class="market-row">
        <div class="row-info">
          <span class="row-title">${upg.name}</span>
          <span class="row-sub">${upg.summary}</span>
        </div>
        ${
          owned
            ? `<button class="mini-btn owned" disabled>OWNED</button>`
            : `<button class="mini-btn accent" data-action="buy-upgrade" data-upgrade="${upg.id}" ${canAfford ? '' : 'disabled'}>${upg.cost}g</button>`
        }
      </div>
    `;
  }).join('');

  return `
    <aside class="side-drawer hud-interactive">
      <div class="drawer-header">
        <span class="drawer-title">${focusCalendar ? 'Calendar &amp; Valley Almanac' : 'Market, Upgrades &amp; Almanac'}</span>
        <button class="drawer-close" data-action="close-modal">Close</button>
      </div>
      <div class="drawer-body">
        ${calendarHtml}
        <div class="section-card">
          <div class="section-heading">
            <span>Produce Basket</span>
            <button class="mini-btn accent" data-action="sell-all" ${produceEntries.length ? '' : 'disabled'}>Sell All</button>
          </div>
          ${produceRowsHtml}
        </div>
        <div class="section-card">
          <div class="section-heading"><span>Tools &amp; Valley Deeds</span><span>Gold: ${state.gold}g</span></div>
          ${upgradesHtml}
        </div>
        <div class="section-card">
          <div class="section-heading"><span>Seed Merchant (${dayInfo.season})</span></div>
          ${seedRowsHtml}
        </div>
      </div>
    </aside>
  `;
}

function renderLedgerHtml(state) {
  const summary = getLedgerSummary(state);
  const breakdownEntries = Object.entries(summary.breakdown).filter(([, v]) => v > 0);
  const chipsHtml =
    breakdownEntries.length > 0
      ? breakdownEntries
          .map(([id, count]) => `<span class="ledger-chip">${getCropSpec(id)?.name ?? id}: &times;${count}</span>`)
          .join('')
      : '<span class="ledger-chip">Ready for Spring Planting</span>';

  return `
    <div class="ledger-backdrop hud-interactive">
      <div class="ledger-card">
        <div class="ledger-kicker">Sunvale Millstead &middot; Season Harvest Ledger</div>
        <h2 class="ledger-title">Total Earnings: ${summary.totalEarnings.toLocaleString('en-US')}g</h2>
        <div class="ledger-grade">${summary.grade}</div>
        <div class="ledger-grid">
          <div class="ledger-stat">
            <div class="ledger-stat-label">Crops Harvested</div>
            <div class="ledger-stat-val">${summary.cropsHarvested}</div>
          </div>
          <div class="ledger-stat">
            <div class="ledger-stat-label">Eggs &amp; Wool</div>
            <div class="ledger-stat-val">${summary.animalGoods}</div>
          </div>
          <div class="ledger-stat">
            <div class="ledger-stat-label">Upgrades &amp; Deeds</div>
            <div class="ledger-stat-val">${summary.upgradesOwned}/${summary.upgradesTotal}</div>
          </div>
          <div class="ledger-stat">
            <div class="ledger-stat-label">Plots Farmed</div>
            <div class="ledger-stat-val">${summary.terraceUnlocked ? '36 Plots' : '24 Plots'}</div>
          </div>
        </div>
        <div class="ledger-chips">${chipsHtml}</div>
        <div class="ledger-actions">
          <button class="pill-btn primary" data-action="new-season">Play New Season</button>
          <button class="pill-btn" data-action="close-modal">Return to Valley</button>
        </div>
      </div>
    </div>
  `;
}

function renderSvgIcon(kind, id) {
  if (kind === 'tool' && id === 'hoe') {
    return `<svg viewBox="0 0 36 36"><line x1="7" y1="29" x2="25" y2="11" stroke="#85512a" stroke-width="4" stroke-linecap="round"/><path d="M20 7 L30 10 L26 17 Z" fill="#9fb2c2" stroke="#475563" stroke-width="1.5"/></svg>`;
  }
  if (kind === 'tool' && id === 'can') {
    return `<svg viewBox="0 0 36 36"><rect x="10" y="14" width="14" height="13" rx="3" fill="#e5ab3c" stroke="#7a4c12" stroke-width="1.6"/><path d="M10 17 C5 17 5 25 10 25" fill="none" stroke="#b3781a" stroke-width="2.6"/><line x1="24" y1="20" x2="31" y2="12" stroke="#d99a2e" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="11" r="2.3" fill="#64dcf7"/></svg>`;
  }
  if (kind === 'tool' && id === 'scythe') {
    return `<svg viewBox="0 0 36 36"><line x1="8" y1="30" x2="26" y2="10" stroke="#85512a" stroke-width="3.8" stroke-linecap="round"/><path d="M26 10 Q14 5 8 15 Q18 12 26 14 Z" fill="#d7e1ea" stroke="#475563" stroke-width="1.4"/></svg>`;
  }
  const iconColors = {
    turnip: ['#e85f7e', '#56a648'],
    wheat: ['#f2b830', '#b77f1d'],
    tomato: ['#df3f32', '#48933d'],
    pumpkin: ['#ef7b1d', '#4c8e40'],
    melon: ['#4bbd78', '#2a6f45'],
    berry: ['#2a66f2', '#2b7769'],
    eggs: ['#fff3c4', '#d4a145'],
    wool: ['#ffffff', '#c7baa2'],
  };
  const [fill, accent] = iconColors[id] ?? ['#e2b857', '#6c9d45'];

  // Distinct kraft paper seed-packet frame for Seed slots
  if (kind === 'seed') {
    return `<svg viewBox="0 0 36 36"><rect x="6" y="5" width="24" height="27" rx="3.5" fill="#e6caa0" stroke="#7d5228" stroke-width="1.6"/><path d="M6 10 L30 10" stroke="#9e6d3b" stroke-width="1.4"/><circle cx="18" cy="20" r="6.5" fill="${fill}" stroke="#4a2b13" stroke-width="1.2"/><path d="M18 11 C15 14 15 16 18 16 C21 16 21 14 18 11 Z" fill="${accent}"/></svg>`;
  }

  if (id === 'eggs') {
    return `<svg viewBox="0 0 36 36"><ellipse cx="14" cy="20" rx="7" ry="9" fill="${fill}" stroke="${accent}" stroke-width="1.8"/><ellipse cx="23" cy="22" rx="6" ry="8" fill="#ffe6a3" stroke="${accent}" stroke-width="1.8"/></svg>`;
  }
  if (id === 'wool') {
    return `<svg viewBox="0 0 36 36"><circle cx="14" cy="19" r="7" fill="${fill}" stroke="${accent}" stroke-width="1.6"/><circle cx="22" cy="19" r="7" fill="${fill}" stroke="${accent}" stroke-width="1.6"/><circle cx="18" cy="14" r="6.5" fill="${fill}" stroke="${accent}" stroke-width="1.6"/></svg>`;
  }
  if (id === 'berry') {
    return `<svg viewBox="0 0 36 36"><circle cx="18" cy="19" r="10" fill="${accent}"/><circle cx="14" cy="17" r="3.6" fill="${fill}"/><circle cx="22" cy="18" r="3.6" fill="${fill}"/><circle cx="18" cy="24" r="3.6" fill="${fill}"/><circle cx="18" cy="13" r="2.8" fill="#9de8ff"/></svg>`;
  }
  if (id === 'wheat') {
    return `<svg viewBox="0 0 36 36"><line x1="18" y1="30" x2="18" y2="10" stroke="${accent}" stroke-width="2.5"/><ellipse cx="15" cy="13" rx="3" ry="5" fill="${fill}"/><ellipse cx="21" cy="16" rx="3" ry="5" fill="${fill}"/><ellipse cx="18" cy="9" rx="3" ry="5" fill="${fill}"/></svg>`;
  }
  return `<svg viewBox="0 0 36 36"><path d="M18 7 C14 11 14 14 18 14 C22 14 22 11 18 7 Z" fill="${accent}"/><circle cx="18" cy="22" r="9" fill="${fill}" stroke="#4e2e16" stroke-width="1.6"/></svg>`;
}

function shortLabel(label, kind) {
  const clean = label
    .replace('Copper Hoe', 'Hoe+')
    .replace('Brass Can', 'Can+')
    .replace('Silver Scythe', 'Scythe+')
    .replace('Sun-', '')
    .replace('Golden ', '')
    .replace('Ember ', '')
    .replace('Honey ', '')
    .replace('Star-', '')
    .replace('Frost-', '')
    .replace('Fresh ', '')
    .replace('Ivory ', '');
  if (kind === 'seed') return clean.replace(' Seed', ' Sd');
  return clean;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
