/**
 * Warm-parchment HUD, bespoke inline SVG hotbar icons, Village Contract pill,
 * Artisan Mill & Upgrades drawer, and Season Harvest Ledger plaque.
 */

import { CROP_ORDER, getCropSpec, isCropInSeason } from './crops.js';
import { ARTISAN_RECIPES, getProducePrice, getSeedPrice, PRODUCE_CATALOG, UPGRADE_CATALOG } from './economy.js';
import { getContractProgress, getCurrentDayInfo, getHotbarSlots, getLedgerSummary } from './farm-world.js';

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
    const contract = getContractProgress(state);

    const sig = JSON.stringify({
      d: state.totalDay, t: timeStr, g: state.gold, e: state.energy, s: state.selectedSlot,
      m: state.activeModal, st: state.bannerTimer > 0 ? state.statusBanner : '',
      hb: hotbar.map((h) => `${h.id}:${h.count}`), up: state.upgrades, inv: state.inventory,
      mj: state.millJobs, ci: state.contractIndex, cf: state.contractsFilled, ac: state.artisanCrafted,
      hr: state.hivesReady, sp: state.starProduce, sv: state.saveStatus, sfx: callbacks.isMuted(),
    });
    if (sig === lastHtmlSig) return;
    lastHtmlSig = sig;

    const fairDaysLeft = ((6 - dayInfo.dayInSeason) + 7) % 7;
    const fairCueText = dayInfo.isFair
      ? `FAIR DAY: ${getCropSpec(dayInfo.fairCropId).name} +45%`
      : fairDaysLeft === 1 ? 'FAIR TOMORROW' : `FAIR IN ${fairDaysLeft}d`;
    const energyPct = Math.max(0, Math.min(100, Math.round((state.energy / state.maxEnergy) * 100)));

    hudRoot.innerHTML = `
      <div class="top-ribbon">
        <div class="parchment-bar hud-interactive">
          <span class="brand-chip">Sunvale Millstead</span>
          <span class="stat-pill">${dayInfo.season.toUpperCase()} &middot; DAY ${dayInfo.dayInSeason} &middot; ${timeStr} &middot; ${dayInfo.weather.toUpperCase()}</span>
          <span class="stat-pill gold">${state.gold.toLocaleString('en-US')}g</span>
          <span class="save-pill">${escapeHtml(state.saveStatus || 'Saved')}</span>
          <div class="energy-meter">
            <span>EN ${state.energy}/${state.maxEnergy}</span>
            <div class="energy-track"><div class="energy-fill" style="width:${energyPct}%"></div></div>
          </div>
          <span class="fair-cue">${fairCueText}</span>
        </div>

        <div class="action-pills hud-interactive">
          <button class="pill-btn ${isMarketOpen ? 'active' : ''}" data-action="toggle-market">Market &amp; Mill [M]</button>
          <button class="pill-btn ${isCalendarOpen ? 'active' : ''}" data-action="toggle-calendar">Calendar [C]</button>
          <button class="pill-btn primary" data-action="end-day">End Day [E]</button>
          <button class="pill-btn ${isLedgerOpen ? 'active' : ''}" data-action="toggle-ledger">Ledger</button>
          <button class="pill-btn" data-action="toggle-sfx">${callbacks.isMuted() ? 'SFX: Off' : 'SFX: On'}</button>
        </div>
      </div>

      ${!isLedgerOpen ? renderContractCardHtml(contract) : ''}
      ${state.bannerTimer > 0 && state.statusBanner && !isLedgerOpen ? `<div class="status-toast">${escapeHtml(state.statusBanner)}</div>` : ''}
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
        else if (action === 'start-mill') callbacks.onStartMill(el.getAttribute('data-recipe'));
        else if (action === 'collect-mill') callbacks.onCollectMill();
        else if (action === 'collect-honey') callbacks.onCollectHoney();
        else if (action === 'deliver-contract') callbacks.onDeliverContract();
        else if (action === 'new-season') callbacks.onNewSeason();
      });
    });
  }

  return { render };
}

function renderContractCardHtml(contract) {
  const reqHtml = contract.reqs.map((r) => `<span class="req-item ${r.met ? 'met' : ''}">${r.met ? '&#10003; ' : ''}${r.have}/${r.need} ${escapeHtml(r.name)}</span>`).join('');
  return `<div class="contract-pill hud-interactive"><div class="contract-top"><span class="contract-title">${escapeHtml(contract.title)}</span><span class="contract-reward">+${contract.bonusGold}g</span>${contract.allMet ? `<button class="mini-btn accent" data-action="deliver-contract">Deliver</button>` : ''}</div><div class="contract-reqs">${reqHtml}</div></div>`;
}

function renderHotbarHtml(hotbar, selectedSlot, drawerOpen) {
  const slotsHtml = hotbar.map((slot, index) => {
    const qtyHtml = slot.count === null ? '' : `<span class="slot-qty ${slot.count === 0 ? 'empty' : ''}">&times;${slot.count}</span>`;
    const tagHtml = slot.kind === 'seed' ? '<span class="slot-tag seed">SEED</span>' : slot.kind === 'produce' ? '<span class="slot-tag good">GOOD</span>' : '';
    return `<button class="hotbar-slot kind-${slot.kind} ${index === selectedSlot ? 'selected' : ''}" data-action="select-slot" data-slot="${index}" title="${escapeHtml(slot.label)} [${slot.key}]"><span class="slot-key">${slot.key}</span>${qtyHtml}<span class="slot-icon">${renderSvgIcon(slot.kind, slot.id)}</span><span class="slot-name">${escapeHtml(shortLabel(slot.label, slot.kind))}</span>${tagHtml}</button>`;
  }).join('');
  return `<div class="hotbar-wrap ${drawerOpen ? 'with-drawer' : ''} hud-interactive">${slotsHtml}</div>`;
}

function renderSideDrawerHtml(state, dayInfo, focusCalendar) {
  const seasonDays = state.calendar.filter((d) => d.season === dayInfo.season);
  const calendarHtml = `<div class="section-card"><div class="section-heading"><span>${dayInfo.season} Calendar</span><span>${state.totalDay}/21 Days</span></div><div class="calendar-strip">${seasonDays.map((d) => `<div class="cal-cell ${d.totalDay === state.totalDay ? 'today' : ''} ${d.isFair ? 'fair' : ''}"><div class="cal-day">D${d.dayInSeason}</div><div class="cal-tag">${d.isFair ? 'FAIR' : d.weather === 'Rainy' ? 'RAIN' : 'SUN'}</div></div>`).join('')}</div></div>`;

  const readyCount = state.millJobs.filter((j) => j.ready).length;
  const millRows = ARTISAN_RECIPES.map((rec) => {
    const have = state.inventory.produce[rec.inputId] ?? 0;
    const inName = PRODUCE_CATALOG[rec.inputId].name.replace('Golden ', '').replace('Ivory ', '').replace('Frost-', '');
    return `<div class="market-row"><div class="row-info"><span class="row-title">${rec.name} (${rec.sellPrice}g)</span><span class="row-sub">${rec.inputQty}&times; ${inName} &rarr; ${rec.days}d (have ${have})</span></div><button class="mini-btn" data-action="start-mill" data-recipe="${rec.id}" ${have >= rec.inputQty && state.millJobs.length < 3 ? '' : 'disabled'}>Mill</button></div>`;
  }).join('');

  const activeJobsHtml = state.millJobs.length
    ? `<div class="mill-queue-bar">${state.millJobs.map((j) => `<span class="mill-chip ${j.ready ? 'ready' : ''}">${ARTISAN_RECIPES.find((r) => r.id === j.recipeId)?.name.split(' ')[1] ?? j.recipeId}: ${j.ready ? 'Ready' : `${j.daysLeft}d`}</span>`).join('')}</div>`
    : '';

  const upgradesHtml = UPGRADE_CATALOG.map((upg) => {
    const owned = Boolean(state.upgrades[upg.id]);
    return `<div class="market-row"><div class="row-info"><span class="row-title">${upg.name}</span><span class="row-sub">${upg.summary}</span></div>${owned ? `<button class="mini-btn owned" disabled>OWNED</button>` : `<button class="mini-btn accent" data-action="buy-upgrade" data-upgrade="${upg.id}" ${state.gold >= upg.cost ? '' : 'disabled'}>${upg.cost}g</button>`}</div>`;
  }).join('');

  const produceEntries = Object.entries(state.inventory.produce).filter(([, qty]) => qty > 0);
  const produceRowsHtml = produceEntries.length === 0
    ? `<div class="row-sub">Harvest crops or mill artisan goods to fill your basket.</div>`
    : produceEntries.map(([prodId, qty]) => {
      const isStar = (state.starProduce?.[prodId] ?? 0) > 0;
      const unit = getProducePrice(prodId, dayInfo, state.upgrades, isStar);
      return `<div class="market-row"><div class="row-info"><span class="row-title">${PRODUCE_CATALOG[prodId].name} &times;${qty}${isStar ? `<span class="star-tag">&#9733;+25%</span>` : ''}</span><span class="row-sub">${unit}g each</span></div><button class="mini-btn accent" data-action="sell-one" data-prod="${prodId}">Sell +${unit}g</button></div>`;
    }).join('');

  const seedRowsHtml = CROP_ORDER.map((cropId) => {
    const spec = getCropSpec(cropId), inSeason = isCropInSeason(cropId, dayInfo.season), owned = state.inventory.seeds[cropId] ?? 0, cost = getSeedPrice(cropId);
    return `<div class="market-row"><div class="row-info"><span class="row-title">${spec.name} Seeds (&times;${owned})</span><span class="row-sub">${spec.daysToGrow}d &middot; ${inSeason ? 'In Season' : spec.seasons.join('/')}</span></div><button class="mini-btn" data-action="buy-seed" data-crop="${cropId}" ${inSeason && state.gold >= cost ? '' : 'disabled'}>Buy ${cost}g</button></div>`;
  }).join('');

  const honeyBtn = (state.hivesReady ?? 0) > 0 ? `<button class="mini-btn accent" data-action="collect-honey">Honey (${state.hivesReady})</button>` : '';
  return `<aside class="side-drawer hud-interactive"><div class="drawer-header"><span class="drawer-title">${focusCalendar ? 'Calendar &amp; Almanac' : 'Market, Artisan Mill &amp; Upgrades'}</span><button class="drawer-close" data-action="close-modal">Close</button></div><div class="drawer-body">${calendarHtml}<div class="section-card"><div class="section-heading"><span>Artisan Mill &amp; Apiary (${state.millJobs.length}/3)</span><span>${honeyBtn}${readyCount > 0 ? ` <button class="mini-btn accent" data-action="collect-mill">Collect (${readyCount})</button>` : ''}</span></div>${activeJobsHtml}${millRows}</div><div class="section-card"><div class="section-heading"><span>Tools, Sprinklers &amp; Deeds</span><span>${state.gold}g</span></div>${upgradesHtml}</div><div class="section-card"><div class="section-heading"><span>Produce Basket</span><button class="mini-btn accent" data-action="sell-all" ${produceEntries.length ? '' : 'disabled'}>Sell All</button></div>${produceRowsHtml}</div><div class="section-card"><div class="section-heading"><span>Seed Merchant (${dayInfo.season})</span></div>${seedRowsHtml}</div></div></aside>`;
}

function renderLedgerHtml(state) {
  const s = getLedgerSummary(state);
  const chips = Object.entries(s.breakdown).filter(([, v]) => v > 0);
  const chipsHtml = chips.length ? chips.map(([id, c]) => `<span class="ledger-chip">${getCropSpec(id)?.name ?? id}: &times;${c}</span>`).join('') : '<span class="ledger-chip">Ready for Spring Planting</span>';
  const cards = [
    ['Crops Harvested', s.cropsHarvested], ['Eggs &amp; Wool', s.animalGoods], ['Artisan Crafted', s.artisanCrafted],
    ['Contracts Filled', s.contractsFilled], ['Upgrades Owned', `${s.upgradesOwned}/${s.upgradesTotal}`], ['Plots Farmed', s.terraceUnlocked ? '36 Plots' : '24 Plots'],
  ].map(([l, v]) => `<div class="ledger-stat"><div class="ledger-stat-label">${l}</div><div class="ledger-stat-val">${v}</div></div>`).join('');
  return `<div class="ledger-backdrop hud-interactive"><div class="ledger-card"><div class="ledger-kicker">Sunvale Millstead &middot; Season Harvest Ledger</div><h2 class="ledger-title">Total Earnings: ${s.totalEarnings.toLocaleString('en-US')}g</h2><div class="ledger-grade">${s.grade}</div><div class="ledger-grid ledger-grid-3">${cards}</div><div class="ledger-chips">${chipsHtml}</div><div class="ledger-actions"><button class="pill-btn primary" data-action="new-season">Play New Season</button><button class="pill-btn" data-action="close-modal">Return to Valley</button></div></div></div>`;
}

function renderSvgIcon(kind, id) {
  const svg = (b) => `<svg viewBox="0 0 36 36">${b}</svg>`;
  if (kind === 'tool' && id === 'hoe') return svg(`<line x1="7" y1="29" x2="25" y2="11" stroke="#85512a" stroke-width="4" stroke-linecap="round"/><path d="M20 7 L30 10 L26 17 Z" fill="#9fb2c2" stroke="#475563" stroke-width="1.5"/>`);
  if (kind === 'tool' && id === 'can') return svg(`<rect x="10" y="14" width="14" height="13" rx="3" fill="#e5ab3c" stroke="#7a4c12" stroke-width="1.6"/><path d="M10 17 C5 17 5 25 10 25" fill="none" stroke="#b3781a" stroke-width="2.6"/><line x1="24" y1="20" x2="31" y2="12" stroke="#d99a2e" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="11" r="2.3" fill="#64dcf7"/>`);
  if (kind === 'tool' && id === 'scythe') return svg(`<line x1="8" y1="30" x2="26" y2="10" stroke="#85512a" stroke-width="3.8" stroke-linecap="round"/><path d="M26 10 Q14 5 8 15 Q18 12 26 14 Z" fill="#d7e1ea" stroke="#475563" stroke-width="1.4"/>`);
  const colors = { turnip: ['#e85f7e', '#56a648'], wheat: ['#f2b830', '#b77f1d'], tomato: ['#df3f32', '#48933d'], pumpkin: ['#ef7b1d', '#4c8e40'], melon: ['#4bbd78', '#2a6f45'], berry: ['#2a66f2', '#2b7769'], eggs: ['#fff3c4', '#d4a145'], wool: ['#fff', '#c7baa2'], flour: ['#f6ebd2', '#b98945'], cloth: ['#4871b3', '#e8d7b2'], jam: ['#306ef0', '#b8f0ff'], honey: ['#f5b932', '#9e6212'] };
  const [fill, accent] = colors[id] ?? ['#e2b857', '#6c9d45'];
  if (kind === 'seed') return svg(`<rect x="6" y="5" width="24" height="27" rx="3.5" fill="#e6caa0" stroke="#7d5228" stroke-width="1.6"/><path d="M6 10 L30 10" stroke="#9e6d3b" stroke-width="1.4"/><circle cx="18" cy="20" r="6.5" fill="${fill}" stroke="#4a2b13" stroke-width="1.2"/><path d="M18 11 C15 14 15 16 18 16 C21 16 21 14 18 11 Z" fill="${accent}"/>`);
  if (id === 'eggs') return svg(`<ellipse cx="14" cy="20" rx="7" ry="9" fill="${fill}" stroke="${accent}" stroke-width="1.8"/><ellipse cx="23" cy="22" rx="6" ry="8" fill="#ffe6a3" stroke="${accent}" stroke-width="1.8"/>`);
  if (id === 'wool') return svg(`<circle cx="14" cy="19" r="7" fill="${fill}" stroke="${accent}" stroke-width="1.6"/><circle cx="22" cy="19" r="7" fill="${fill}" stroke="${accent}" stroke-width="1.6"/><circle cx="18" cy="14" r="6.5" fill="${fill}" stroke="${accent}" stroke-width="1.6"/>`);
  if (id === 'honey') return svg(`<rect x="10" y="12" width="16" height="17" rx="5" fill="${fill}" stroke="${accent}" stroke-width="1.6"/><rect x="12" y="8" width="12" height="4" rx="1.5" fill="#e6cf9b" stroke="${accent}" stroke-width="1.2"/><circle cx="18" cy="21" r="3.5" fill="#fff2b0"/>`);
  if (id === 'flour') return svg(`<rect x="9" y="12" width="18" height="18" rx="5" fill="${fill}" stroke="${accent}" stroke-width="1.8"/><path d="M13 12 L15 7 L21 7 L23 12" fill="#e6cfa3" stroke="${accent}" stroke-width="1.5"/><circle cx="18" cy="21" r="4" fill="#f2b830"/>`);
  if (id === 'cloth') return svg(`<rect x="7" y="12" width="22" height="14" rx="3" fill="${fill}" stroke="#2b4570" stroke-width="1.6"/><line x1="7" y1="19" x2="29" y2="19" stroke="${accent}" stroke-width="2.5"/>`);
  if (id === 'jam') return svg(`<rect x="10" y="12" width="16" height="17" rx="3" fill="${fill}" stroke="#1c3b82" stroke-width="1.6"/><rect x="12" y="8" width="12" height="4" rx="1" fill="#e3aa3f"/><circle cx="18" cy="20" r="3" fill="${accent}"/>`);
  if (id === 'berry') return svg(`<circle cx="18" cy="19" r="10" fill="${accent}"/><circle cx="14" cy="17" r="3.6" fill="${fill}"/><circle cx="22" cy="18" r="3.6" fill="${fill}"/><circle cx="18" cy="24" r="3.6" fill="${fill}"/><circle cx="18" cy="13" r="2.8" fill="#9de8ff"/>`);
  if (id === 'wheat') return svg(`<line x1="18" y1="30" x2="18" y2="10" stroke="${accent}" stroke-width="2.5"/><ellipse cx="15" cy="13" rx="3" ry="5" fill="${fill}"/><ellipse cx="21" cy="16" rx="3" ry="5" fill="${fill}"/><ellipse cx="18" cy="9" rx="3" ry="5" fill="${fill}"/>`);
  return svg(`<path d="M18 7 C14 11 14 14 18 14 C22 14 22 11 18 7 Z" fill="${accent}"/><circle cx="18" cy="22" r="9" fill="${fill}" stroke="#4e2e16" stroke-width="1.6"/>`);
}

function shortLabel(label, kind) {
  const clean = label
    .replace('Copper Hoe', 'Hoe+').replace('Brass Can', 'Can+').replace('Silver Scythe', 'Scythe+')
    .replace(/(Sun-|Golden |Ember |Honey |Star-|Frost-|Fresh |Ivory |Artisan |Fine |Crystal |Clover )/g, '');
  return kind === 'seed' ? clean.replace(' Seed', ' Sd') : clean;
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
