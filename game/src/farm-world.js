/**
 * Core deterministic FarmWorld simulation: plots, movement, tools, mill, contracts, save/load.
 */

import { ANVIL_BENCH_POS, DAY_END_MINUTES, DAY_START_MINUTES, FARMHOUSE_POS, MAIN_GRID, MAX_ENERGY, MINUTES_PER_REAL_SECOND, PLOT_STEP, SHIPPING_BIN_POS, START_GOLD, TERRACE_GRID, TOTAL_CALENDAR_DAYS, WATERMILL_POS, WORLD_BOUNDS } from './config.js';
import { createRng } from './random.js';
import { CROP_ORDER, computeCropStage, getCropSpec, isCropInSeason, isPlotReadyToHarvest } from './crops.js';
import { advanceAnimalsNewDay, ANIMAL_SPECS, createAnimal, createInitialAnimals, tendAnimal, tickAnimals } from './animals.js';
import { ARTISAN_RECIPES, buildSeasonCalendar, calculateLedgerGrade, CONTRACT_POOL, getDayForecast, getProducePrice, getSeedPrice, PRODUCE_CATALOG, UPGRADE_CATALOG } from './economy.js';

export const SPRINKLER_ANCHORS = [
  { x: MAIN_GRID.originX + PLOT_STEP * 1.5, z: MAIN_GRID.originZ + PLOT_STEP * 0.5, y: MAIN_GRID.elevation, gridId: 'main' },
  { x: MAIN_GRID.originX + PLOT_STEP * 3.5, z: MAIN_GRID.originZ + PLOT_STEP * 1.5, y: MAIN_GRID.elevation, gridId: 'main' },
  { x: MAIN_GRID.originX + PLOT_STEP * 1.5, z: MAIN_GRID.originZ + PLOT_STEP * 2.5, y: MAIN_GRID.elevation, gridId: 'main' },
  { x: TERRACE_GRID.originX + PLOT_STEP * 0.5, z: TERRACE_GRID.originZ + PLOT_STEP * 1.5, y: TERRACE_GRID.elevation, gridId: 'terrace' },
];

export const TOOLS = [
  { id: 'hoe', label: 'Hoe', key: '1' },
  { id: 'can', label: 'Water Can', key: '2' },
  { id: 'scythe', label: 'Scythe', key: '3' },
];

export function createFarmWorld(seed = 42) {
  const rng = createRng(seed);
  const state = {
    seed, rng, calendar: buildSeasonCalendar(rng),
    totalDay: 1, timeMinutes: DAY_START_MINUTES, gold: START_GOLD, totalEarnings: START_GOLD,
    energy: MAX_ENERGY, maxEnergy: MAX_ENERGY,
    cropsHarvested: 0, animalGoodsCollected: 0, artisanCrafted: 0, contractsFilled: 0, contractIndex: 0,
    hivesReady: 1, saveStatus: 'Saved', millJobs: [], starProduce: {}, harvestBreakdown: {}, terraceUnlocked: false,
    upgrades: { copper_hoe: false, brass_can: false, brass_sprinkler: false, silver_scythe: false, east_terrace: false, extra_hen: false, extra_sheep: false },
    plots: [...buildGridPlots(MAIN_GRID, true), ...buildGridPlots(TERRACE_GRID, false)],
    animals: createInitialAnimals(rng),
    inventory: {
      seeds: { turnip: 6, wheat: 4, tomato: 2, pumpkin: 0, melon: 0, berry: 0 },
      produce: { turnip: 0, wheat: 0, tomato: 0, pumpkin: 0, melon: 0, berry: 0, eggs: 0, wool: 0, flour: 0, cloth: 0, jam: 0, honey: 0 },
    },
    selectedSlot: 0,
    farmer: { x: -1.4, z: 4.9, yaw: Math.PI, targetX: null, targetZ: null, walkPhase: 0, actionType: null, actionTimer: 0, actionDuration: 0.34, actionTargetPlotId: null },
    hoveredPlotId: null, pendingAction: null, activeModal: null,
    statusBanner: 'Welcome to Sunvale! Till [1], sow [4-6], water [2], harvest [3].',
    bannerTimer: 6, daySleepFlash: 0, seasonCompleted: false, events: [], popups: [],
  };
  seedStarterField(state);
  return state;
}

function buildGridPlots(grid, unlocked) {
  const list = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      list.push({
        id: `${grid.id}-${r}-${c}`, gridId: grid.id, row: r, col: c,
        x: grid.originX + c * PLOT_STEP, y: grid.elevation, z: grid.originZ + r * PLOT_STEP,
        unlocked, tilled: false, watered: false, cropId: null, daysGrown: 0, stage: 0, withered: false,
      });
    }
  }
  return list;
}

function seedStarterField(state) {
  for (const [id, cropId, daysGrown, watered] of [
    ['main-0-1', 'turnip', 1, true], ['main-0-2', 'turnip', 1, true],
    ['main-1-1', 'wheat', 1, true], ['main-1-2', 'wheat', 0, false],
    ['main-2-1', null, 0, false], ['main-2-2', null, 0, true],
  ]) {
    const plot = state.plots.find((p) => p.id === id);
    if (plot) Object.assign(plot, { tilled: true, watered, cropId, daysGrown, stage: cropId ? computeCropStage(cropId, daysGrown) : 0 });
  }
}

export function getCurrentDayInfo(state) { return getDayForecast(state.calendar, state.totalDay); }

export function getHotbarSlots(state) {
  const season = getCurrentDayInfo(state).season;
  const seasonSeeds = CROP_ORDER.filter((id) => isCropInSeason(id, season));
  const seedSlots = [...seasonSeeds, ...CROP_ORDER.filter((id) => !seasonSeeds.includes(id))].slice(0, 3);
  const seedSet = new Set(seedSlots);
  const order = ['flour', 'honey', 'jam', 'cloth', 'eggs', 'wool', 'berry', 'melon', 'pumpkin', 'tomato', 'wheat', 'turnip'];
  const prio = [...order.filter((id) => !seedSet.has(id)), ...order.filter((id) => seedSet.has(id))];
  const prod = prio.filter((id) => (state.inventory.produce[id] ?? 0) > 0).slice(0, 3);
  while (prod.length < 3) {
    const next = prio.find((id) => !prod.includes(id));
    if (!next) break;
    prod.push(next);
  }
  return [
    { kind: 'tool', id: 'hoe', label: state.upgrades.copper_hoe ? 'Copper Hoe' : 'Iron Hoe', key: '1', count: null },
    { kind: 'tool', id: 'can', label: state.upgrades.brass_can ? 'Brass Can' : 'Water Can', key: '2', count: null },
    { kind: 'tool', id: 'scythe', label: state.upgrades.silver_scythe ? 'Silver Scythe' : 'Scythe', key: '3', count: null },
    ...seedSlots.map((id, i) => ({ kind: 'seed', id, label: `${getCropSpec(id).name} Seed`, key: String(4 + i), count: state.inventory.seeds[id] ?? 0 })),
    ...prod.map((id, i) => ({ kind: 'produce', id, label: PRODUCE_CATALOG[id].name, key: String(7 + i), count: state.inventory.produce[id] ?? 0 })),
  ];
}

export function getActiveSlotItem(state) {
  const slots = getHotbarSlots(state);
  return slots[Math.max(0, Math.min(slots.length - 1, state.selectedSlot))] ?? slots[0];
}

export function stepFarmWorld(state, dt, moveInput) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - clampedDt);
  if (state.daySleepFlash > 0) state.daySleepFlash = Math.max(0, state.daySleepFlash - clampedDt * 1.8);
  stepPopups(state, clampedDt);
  tickAnimals(state.animals, clampedDt, state.rng);
  if (state.activeModal === 'ledger') return;
  state.timeMinutes = Math.min(DAY_END_MINUTES, state.timeMinutes + clampedDt * MINUTES_PER_REAL_SECOND);

  const f = state.farmer;
  if (f.actionTimer > 0) {
    f.actionTimer = Math.max(0, f.actionTimer - clampedDt);
    if (f.actionTimer === 0) f.actionType = null;
  }
  const speed = 4.6, ix = moveInput?.x ?? 0, iz = moveInput?.z ?? 0, ilen = Math.hypot(ix, iz);
  if (ilen > 0.05) {
    f.targetX = f.targetZ = state.pendingAction = null;
    moveFarmerStep(state, (ix / ilen) * speed * clampedDt, (iz / ilen) * speed * clampedDt);
  } else if (f.targetX !== null && f.targetZ !== null) {
    const dx = f.targetX - f.x, dz = f.targetZ - f.z, dist = Math.hypot(dx, dz);
    if (dist > (state.pendingAction ? 1.45 : 0.14)) {
      const step = Math.min(dist, speed * clampedDt);
      moveFarmerStep(state, (dx / dist) * step, (dz / dist) * step);
    } else {
      f.targetX = f.targetZ = null;
      if (state.pendingAction) {
        const pending = state.pendingAction;
        state.pendingAction = null;
        executePendingAction(state, pending);
      }
    }
  }
}

function moveFarmerStep(state, dx, dz) {
  const f = state.farmer;
  f.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, f.x + dx));
  f.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, f.z + dz));
  const stepDist = Math.hypot(dx, dz);
  if (stepDist > 0.0005) {
    let diff = Math.atan2(dx, dz) - f.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    f.yaw += diff * 0.28;
    f.walkPhase += stepDist * 3.4;
  }
}

function executePendingAction(state, pending) {
  if (pending.type === 'plot') {
    const plot = state.plots.find((p) => p.id === pending.plotId);
    if (plot) applySelectedSlotToPlot(state, plot);
  } else if (pending.type === 'animal') {
    const animal = state.animals.find((a) => a.id === pending.animalId);
    if (animal) interactWithAnimal(state, animal);
  } else if (pending.type === 'landmark') interactWithLandmark(state, pending.landmark);
}

export function getTargetPlotInFront(state) {
  const f = state.farmer;
  return findNearestPlot(state, f.x + Math.sin(f.yaw) * 1.15, f.z + Math.cos(f.yaw) * 1.15, 1.55);
}

function findNearestItem(items, x, z, maxR) {
  let best = null, bestD = maxR;
  for (const it of items) {
    const d = Math.hypot(it.x - x, it.z - z);
    if (d < bestD) { bestD = d; best = it; }
  }
  return best;
}

export function findNearestPlot(state, x, z, maxRadius = 1.45) { return findNearestItem(state.plots, x, z, maxRadius); }

export function handleWorldInteraction(state, worldPos) {
  const animal = findNearestItem(state.animals, worldPos.x, worldPos.z, 1.05);
  if (animal) {
    if (Math.hypot(animal.x - state.farmer.x, animal.z - state.farmer.z) <= 2.2) return interactWithAnimal(state, animal);
    state.farmer.targetX = animal.x; state.farmer.targetZ = animal.z;
    state.pendingAction = { type: 'animal', animalId: animal.id };
    return;
  }
  const plot = findNearestPlot(state, worldPos.x, worldPos.z, 1.25);
  if (plot) {
    if (Math.hypot(plot.x - state.farmer.x, plot.z - state.farmer.z) <= 2.35) {
      faceToward(state.farmer, plot.x, plot.z);
      return applySelectedSlotToPlot(state, plot);
    }
    state.farmer.targetX = plot.x; state.farmer.targetZ = plot.z;
    state.pendingAction = { type: 'plot', plotId: plot.id };
    return;
  }
  const lm = findNearestLandmark(worldPos.x, worldPos.z);
  if (lm) {
    if (Math.hypot(lm.x - state.farmer.x, lm.z - state.farmer.z) <= 2.6) return interactWithLandmark(state, lm.id);
    state.farmer.targetX = lm.x; state.farmer.targetZ = lm.z;
    state.pendingAction = { type: 'landmark', landmark: lm.id };
    return;
  }
  state.pendingAction = null;
  state.farmer.targetX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, worldPos.x));
  state.farmer.targetZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, worldPos.z));
}

function findNearestLandmark(x, z) {
  return [
    { id: 'cottage', x: FARMHOUSE_POS.x + 0.6, z: FARMHOUSE_POS.z + 2.1, r: 2.2 },
    { id: 'bin', x: SHIPPING_BIN_POS.x, z: SHIPPING_BIN_POS.z, r: 1.5 },
    { id: 'anvil', x: ANVIL_BENCH_POS.x, z: ANVIL_BENCH_POS.z, r: 1.5 },
    { id: 'mill', x: WATERMILL_POS.x, z: WATERMILL_POS.z + 1.1, r: 2.0 },
    { id: 'apiary', x: 2.15, z: -4.9, r: 1.7 },
  ].find((c) => Math.hypot(c.x - x, c.z - z) <= c.r) ?? null;
}

function faceToward(farmer, tx, tz) {
  const dx = tx - farmer.x, dz = tz - farmer.z;
  if (Math.hypot(dx, dz) > 0.01) farmer.yaw = Math.atan2(dx, dz);
}

export function triggerSpaceAction(state) {
  const animal = findNearestItem(state.animals, state.farmer.x, state.farmer.z, 1.75);
  if (animal) return interactWithAnimal(state, animal);
  const lm = findNearestLandmark(state.farmer.x, state.farmer.z);
  if (lm && lm.id !== 'anvil') return interactWithLandmark(state, lm.id);
  const plot = getTargetPlotInFront(state) ?? findNearestPlot(state, state.farmer.x, state.farmer.z, 1.8);
  if (plot) applySelectedSlotToPlot(state, plot);
  else setStatus(state, 'Move near a plot, animal, or landmark to act.');
}

function interactWithLandmark(state, id) {
  if (id === 'cottage') return advanceDay(state);
  if (id === 'bin') {
    const sold = sellAllProduce(state);
    if (sold.totalGold > 0) {
      pushEvent(state, { kind: 'sell', x: SHIPPING_BIN_POS.x, y: 1.4, z: SHIPPING_BIN_POS.z });
      pushPopup(state, `+${sold.totalGold}g`, SHIPPING_BIN_POS.x, 1.8, SHIPPING_BIN_POS.z, '#f7c843');
      return setStatus(state, `Shipped ${sold.totalItems} goods for +${sold.totalGold}g!`);
    }
  } else if (id === 'mill' && collectMillJobs(state) > 0) return;
  else if (id === 'apiary' && collectApiaryHoney(state) > 0) return;
  state.activeModal = 'market';
}

export function interactWithAnimal(state, animal) {
  faceToward(state.farmer, animal.x, animal.z);
  state.farmer.actionType = 'feed'; state.farmer.actionTimer = 0.34;
  const { collected, fedNow } = tendAnimal(animal, state.inventory);
  if (collected) {
    state.animalGoodsCollected += collected.count;
    pushPopup(state, `+1 ${collected.name}`, animal.x, 1.5, animal.z, '#fff3b0');
  }
  if (fedNow) pushPopup(state, 'Fed!', animal.x, 1.1, animal.z, '#8ce874');
  pushEvent(state, { kind: 'feed', x: animal.x, y: 0.7, z: animal.z });
  const name = ANIMAL_SPECS[animal.type].name;
  setStatus(state, collected ? `Collected ${collected.name} and tended ${name}!` : fedNow ? `Tended ${name} — ready tomorrow.` : `${name} is happy and fed.`);
}

export function applySelectedSlotToPlot(state, plot) {
  if (!plot.unlocked) return setStatus(state, 'East Terrace locked! Buy East Terrace Deed (900g) in Market.');
  const slot = getActiveSlotItem(state);
  if (!slot) return;
  if (slot.kind === 'tool') useToolOnPlot(state, slot.id, plot);
  else if (slot.kind === 'seed') plantSeedOnPlot(state, slot.id, plot);
  else if (isPlotReadyToHarvest(plot)) useToolOnPlot(state, 'scythe', plot);
  else setStatus(state, 'Select a tool [1-3] or seed pouch [4-6] to work soil.');
}

function getToolSweepPlots(state, toolId, center) {
  const res = [center];
  const extra = (toolId === 'hoe' && state.upgrades.copper_hoe) ? 1 : ((toolId === 'can' && state.upgrades.brass_can) || (toolId === 'scythe' && state.upgrades.silver_scythe)) ? 2 : 0;
  for (let off = 1; off <= extra; off++) {
    const n = state.plots.find((p) => p.unlocked && p.gridId === center.gridId && p.row === center.row && p.col === center.col + off);
    if (n) res.push(n);
  }
  return res;
}

export function useToolOnPlot(state, toolId, plot) {
  const upgraded = (toolId === 'hoe' && state.upgrades.copper_hoe) || (toolId === 'can' && state.upgrades.brass_can) || (toolId === 'scythe' && state.upgrades.silver_scythe);
  const cost = upgraded ? 2 : 3;
  if (state.energy < cost) return setStatus(state, 'Low energy! Rest at Farmhouse or click [End Day].');

  state.farmer.actionType = toolId;
  state.farmer.actionTimer = state.farmer.actionDuration;
  state.farmer.actionTargetPlotId = plot.id;
  let acted = 0, goldEst = 0, count = 0;

  for (const t of getToolSweepPlots(state, toolId, plot)) {
    if (toolId === 'hoe' && (t.withered || !t.tilled)) {
      if (t.withered) Object.assign(t, { cropId: null, daysGrown: 0, stage: 0, withered: false });
      t.tilled = true; acted++;
      pushEvent(state, { kind: 'till', x: t.x, y: t.y + 0.15, z: t.z });
    } else if (toolId === 'can' && t.tilled && !t.watered) {
      t.watered = true; acted++;
      pushEvent(state, { kind: 'water', x: t.x, y: t.y + 0.25, z: t.z });
    } else if (toolId === 'scythe' && isPlotReadyToHarvest(t)) {
      const spec = getCropSpec(t.cropId), qty = spec.yieldCount;
      const poll = Math.hypot(t.x - 2.15, t.z + 4.9) <= 6.5;
      const star = t.watered || poll || state.upgrades.brass_sprinkler;
      state.inventory.produce[spec.id] = (state.inventory.produce[spec.id] ?? 0) + qty;
      state.cropsHarvested += qty;
      state.harvestBreakdown[spec.id] = (state.harvestBreakdown[spec.id] ?? 0) + qty;
      if (star) state.starProduce[spec.id] = (state.starProduce[spec.id] ?? 0) + qty;
      let val = getProducePrice(spec.id, getCurrentDayInfo(state), state.upgrades, star) * qty;
      if (poll) val = Math.round(val * 1.2);
      goldEst += val; count += qty; acted++;
      pushEvent(state, { kind: 'harvest', x: t.x, y: t.y + 0.5, z: t.z, color: spec.accentColor });
      pushPopup(state, `+${qty} ${star ? '★' : ''}${spec.name}`, t.x, t.y + 1.4, t.z, '#ffe57a');
      t.daysGrown = spec.regrowDays > 0 ? Math.max(1, spec.daysToGrow - spec.regrowDays) : 0;
      if (spec.regrowDays === 0) t.cropId = null;
      t.stage = t.cropId ? computeCropStage(spec.id, t.daysGrown) : 0;
    }
  }
  if (acted > 0) {
    state.energy = Math.max(0, state.energy - cost);
    if (toolId === 'scythe' && count > 0) setStatus(state, `Harvested ${count} produce (est. ${goldEst}g)!`);
  } else if (toolId === 'can') pushEvent(state, { kind: 'water', x: plot.x, y: plot.y + 0.25, z: plot.z });
}

export function plantSeedOnPlot(state, cropId, plot) {
  const spec = getCropSpec(cropId), cnt = state.inventory.seeds[cropId] ?? 0, season = getCurrentDayInfo(state).season;
  if (!spec) return;
  if (cnt <= 0) return setStatus(state, `Out of ${spec.seedName}! Buy in Market [M].`);
  if (!isCropInSeason(cropId, season)) return setStatus(state, `${spec.name} grows in ${spec.seasons.join('/')} (now ${season}).`);
  if (!plot.tilled) return setStatus(state, 'Till soil with Hoe [1] before sowing!');
  if (plot.cropId) return setStatus(state, 'Plot already has a growing crop.');
  state.farmer.actionType = 'seed'; state.farmer.actionTimer = 0.28;
  state.inventory.seeds[cropId] = cnt - 1;
  Object.assign(plot, { cropId, daysGrown: 0, stage: 0, withered: false });
  pushEvent(state, { kind: 'plant', x: plot.x, y: plot.y + 0.2, z: plot.z });
  setStatus(state, `Planted ${spec.name} (${spec.daysToGrow}d).`);
}

export function buySeeds(state, cropId, qty = 1) {
  const cost = getSeedPrice(cropId) * qty;
  if (cost <= 0 || state.gold < cost) { setStatus(state, 'Not enough gold.'); return false; }
  state.gold -= cost;
  state.inventory.seeds[cropId] = (state.inventory.seeds[cropId] ?? 0) + qty;
  pushEvent(state, { kind: 'buy', x: state.farmer.x, y: 1, z: state.farmer.z });
  setStatus(state, `Bought ${qty}x ${getCropSpec(cropId).seedName} for ${cost}g.`);
  return true;
}

export function sellProduceItem(state, produceId, qty = 1) {
  const owned = state.inventory.produce[produceId] ?? 0, sq = Math.min(owned, qty);
  if (sq <= 0) return 0;
  const star = (state.starProduce[produceId] ?? 0) > 0;
  if (star) state.starProduce[produceId] = Math.max(0, state.starProduce[produceId] - sq);
  const earned = getProducePrice(produceId, getCurrentDayInfo(state), state.upgrades, star) * sq;
  state.inventory.produce[produceId] = owned - sq;
  state.gold += earned; state.totalEarnings += earned;
  pushEvent(state, { kind: 'sell', x: state.farmer.x, y: 1.2, z: state.farmer.z });
  pushPopup(state, `+${earned}g${star ? ' ★' : ''}`, state.farmer.x, 1.9, state.farmer.z, '#f7c843');
  return earned;
}

export function sellAllProduce(state) {
  let totalGold = 0, totalItems = 0;
  const day = getCurrentDayInfo(state);
  for (const [id, count] of Object.entries(state.inventory.produce)) {
    if (!count || count <= 0) continue;
    totalGold += getProducePrice(id, day, state.upgrades, (state.starProduce[id] ?? 0) > 0) * count;
    totalItems += count;
    state.inventory.produce[id] = state.starProduce[id] = 0;
  }
  if (totalGold > 0) { state.gold += totalGold; state.totalEarnings += totalGold; }
  return { totalGold, totalItems };
}

export function purchaseUpgrade(state, upgradeId) {
  const spec = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!spec) return false;
  if (state.upgrades[upgradeId]) { setStatus(state, `${spec.name} already owned.`); return false; }
  if (state.gold < spec.cost) { setStatus(state, `Need ${spec.cost}g for ${spec.name}.`); return false; }
  state.gold -= spec.cost;
  state.upgrades[upgradeId] = true;
  if (upgradeId === 'east_terrace') {
    state.terraceUnlocked = true;
    for (const p of state.plots) if (p.gridId === 'terrace') p.unlocked = true;
  } else if (upgradeId === 'extra_hen') {
    state.animals.push(createAnimal(`hen-${state.animals.length + 1}`, 'hen', -8.4, 2.2, 0.2, state.rng), createAnimal(`hen-${state.animals.length + 2}`, 'hen', -9.1, 3.3, -0.7, state.rng));
  } else if (upgradeId === 'extra_sheep') {
    state.animals.push(createAnimal(`sheep-${state.animals.length + 1}`, 'sheep', -9.4, 4.4, 0.9, state.rng));
  }
  pushEvent(state, { kind: 'upgrade', x: state.farmer.x, y: 1.2, z: state.farmer.z });
  pushPopup(state, `${spec.name}!`, state.farmer.x, 2.1, state.farmer.z, '#7ef5a6');
  setStatus(state, `Unlocked ${spec.name}!`);
  return true;
}

export function advanceDay(state) {
  if (state.totalDay >= TOTAL_CALENDAR_DAYS) {
    state.seasonCompleted = true; state.activeModal = 'ledger';
    return;
  }
  state.totalDay += 1; state.timeMinutes = DAY_START_MINUTES; state.energy = state.maxEnergy; state.daySleepFlash = 1;
  const day = getCurrentDayInfo(state), rain = day.weather === 'Rainy';
  for (const p of state.plots) {
    if (!p.unlocked) continue;
    if (p.cropId) {
      if (!isCropInSeason(p.cropId, day.season)) p.withered = true;
      else if (p.watered) { p.daysGrown += 1; p.stage = computeCropStage(p.cropId, p.daysGrown); }
    }
    p.watered = p.tilled && rain;
  }
  const animalGoods = advanceAnimalsNewDay(state.animals);
  state.hivesReady = Math.min(2, (state.hivesReady ?? 0) + 1);
  let millReadyNow = 0;
  for (const job of state.millJobs) {
    if (!job.ready) {
      job.daysLeft = Math.max(0, job.daysLeft - 1);
      if (job.daysLeft === 0) { job.ready = true; millReadyNow++; }
    }
  }
  let spr = 0;
  if (state.upgrades.brass_sprinkler) {
    for (const a of SPRINKLER_ANCHORS) {
      if (a.gridId === 'terrace' && !state.terraceUnlocked) continue;
      for (const p of state.plots) if (p.unlocked && p.tilled && !p.watered && Math.hypot(p.x - a.x, p.z - a.z) <= 2.15) { p.watered = true; spr++; }
      pushEvent(state, { kind: 'water', x: a.x, y: a.y + 0.35, z: a.z });
    }
  }
  pushEvent(state, { kind: 'newday', x: state.farmer.x, y: 1, z: state.farmer.z });
  const wNote = rain ? 'Rain watered all beds.' : spr > 0 ? `Sprinklers watered ${spr} plots.` : 'Sunlit skies await.';
  const fNote = day.isFair ? ` FAIR: ${getCropSpec(day.fairCropId).name} +45%!` : '';
  const aNote = animalGoods > 0 ? ` ${animalGoods} goods ready.` : '';
  const mNote = millReadyNow > 0 ? ` Mill finished ${millReadyNow}!` : '';
  setStatus(state, `${day.season} Day ${day.dayInSeason}: ${wNote}${aNote}${mNote}${fNote}`);
}

export function startMillJob(state, recipeId) {
  const rec = ARTISAN_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return false;
  if (state.millJobs.length >= 3) { setStatus(state, 'Mill queue full (3 max). Collect first!'); return false; }
  const have = state.inventory.produce[rec.inputId] ?? 0;
  if (have < rec.inputQty) { setStatus(state, `Need ${rec.inputQty}x ${PRODUCE_CATALOG[rec.inputId].name}.`); return false; }
  state.inventory.produce[rec.inputId] = have - rec.inputQty;
  state.millJobs.push({ recipeId, daysLeft: rec.days, ready: false });
  pushEvent(state, { kind: 'plant', x: WATERMILL_POS.x, y: 1.6, z: WATERMILL_POS.z });
  setStatus(state, `Milling ${rec.name} (${rec.days}d).`);
  return true;
}

export function collectMillJobs(state) {
  let collected = 0;
  for (let i = state.millJobs.length - 1; i >= 0; i--) {
    const job = state.millJobs[i];
    if (!job.ready) continue;
    const rec = ARTISAN_RECIPES.find((r) => r.id === job.recipeId);
    if (rec) {
      state.inventory.produce[rec.id] = (state.inventory.produce[rec.id] ?? 0) + 1;
      state.artisanCrafted += 1; collected++;
      pushPopup(state, `+1 ${rec.name}`, WATERMILL_POS.x + 0.3, 3.3, WATERMILL_POS.z + 0.3, '#ffe788');
    }
    state.millJobs.splice(i, 1);
  }
  if (collected > 0) {
    pushEvent(state, { kind: 'harvest', x: WATERMILL_POS.x + 0.3, y: 2.2, z: WATERMILL_POS.z + 0.5, color: '#ffe57a' });
    setStatus(state, `Collected ${collected} artisan good${collected > 1 ? 's' : ''} from Mill!`);
  }
  return collected;
}

export function getMillBadgeText(state) {
  const trim = (id) => (ARTISAN_RECIPES.find((r) => r.id === id)?.name ?? 'Goods').replace(/(Artisan |Fine |Crystal )/g, '');
  const ready = state.millJobs.find((j) => j.ready);
  if (ready) return `Mill: ${trim(ready.recipeId)} Ready!`;
  const active = state.millJobs[0];
  return active ? `Milling ${trim(active.recipeId)} ${active.daysLeft}d` : null;
}

export function getContractProgress(state) {
  const c = CONTRACT_POOL[state.contractIndex % CONTRACT_POOL.length];
  const reqs = c.reqs.map((req) => {
    const have = state.inventory.produce[req.id] ?? 0;
    const name = PRODUCE_CATALOG[req.id].name.replace(/(Artisan |Golden |Fresh |Star-|Honey |Crystal |Fine )/g, '');
    return { id: req.id, name, have, need: req.qty, met: have >= req.qty };
  });
  return { ...c, reqs, allMet: reqs.every((r) => r.met) };
}

export function deliverContract(state) {
  const p = getContractProgress(state);
  if (!p.allMet) { setStatus(state, `Need ${p.reqs.map((r) => `${r.need} ${r.name}`).join(' + ')}.`); return false; }
  for (const r of p.reqs) state.inventory.produce[r.id] = (state.inventory.produce[r.id] ?? 0) - r.qty;
  state.gold += p.bonusGold; state.totalEarnings += p.bonusGold; state.contractsFilled += 1;
  state.contractIndex = (state.contractIndex + 1) % CONTRACT_POOL.length;
  pushEvent(state, { kind: 'upgrade', x: state.farmer.x, y: 1.3, z: state.farmer.z });
  pushPopup(state, `Contract +${p.bonusGold}g!`, state.farmer.x, 2.2, state.farmer.z, '#ffe066');
  setStatus(state, `Delivered ${p.title} (+${p.bonusGold}g)!`);
  return true;
}

export function collectApiaryHoney(state) {
  const qty = state.hivesReady ?? 0;
  if (qty <= 0) return 0;
  state.hivesReady = 0; state.inventory.produce.honey = (state.inventory.produce.honey ?? 0) + qty; state.artisanCrafted += qty;
  pushEvent(state, { kind: 'harvest', x: 2.15, y: 1, z: -4.9, color: '#ffd34d' });
  pushPopup(state, `+${qty} Clover Honey`, 2.15, 1.7, -4.9, '#ffe26a');
  setStatus(state, `Collected ${qty}x Clover Honey (260g)!`);
  return qty;
}

const SAVE_KEY = 'sunvale_millstead_v4';
export function saveGameState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      d: state.totalDay, t: state.timeMinutes, g: state.gold, te: state.totalEarnings, e: state.energy,
      ch: state.cropsHarvested, ag: state.animalGoodsCollected, ac: state.artisanCrafted, cf: state.contractsFilled,
      ci: state.contractIndex, hr: state.hivesReady, tu: state.terraceUnlocked, up: state.upgrades,
      inv: state.inventory, mj: state.millJobs, sp: state.starProduce, hb: state.harvestBreakdown,
      pl: state.plots.map((p) => [p.id, p.unlocked ? 1 : 0, p.tilled ? 1 : 0, p.watered ? 1 : 0, p.cropId, p.daysGrown, p.stage, p.withered ? 1 : 0]),
    }));
    state.saveStatus = 'Saved';
  } catch {}
}

export function loadSavedState(seed) {
  const state = createFarmWorld(seed);
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!s || typeof s.d !== 'number') return state;
    Object.assign(state, {
      totalDay: s.d, timeMinutes: s.t ?? state.timeMinutes, gold: s.g ?? state.gold, totalEarnings: s.te ?? state.totalEarnings,
      energy: s.e ?? state.energy, cropsHarvested: s.ch ?? 0, animalGoodsCollected: s.ag ?? 0, artisanCrafted: s.ac ?? 0,
      contractsFilled: s.cf ?? 0, contractIndex: s.ci ?? 0, hivesReady: s.hr ?? 0, terraceUnlocked: Boolean(s.tu),
      upgrades: { ...state.upgrades, ...s.up }, inventory: s.inv ?? state.inventory, millJobs: s.mj ?? [],
      starProduce: s.sp ?? {}, harvestBreakdown: s.hb ?? {}, saveStatus: 'Saved',
    });
    for (const [id, u, tl, w, c, dg, st, wi] of s.pl ?? []) {
      const p = state.plots.find((x) => x.id === id);
      if (p) Object.assign(p, { unlocked: Boolean(u), tilled: Boolean(tl), watered: Boolean(w), cropId: c, daysGrown: dg, stage: st, withered: Boolean(wi) });
    }
  } catch {}
  return state;
}

export function getLedgerSummary(state) {
  const upgradesCount = Object.values(state.upgrades).filter(Boolean).length;
  return {
    totalEarnings: state.totalEarnings, goldOnHand: state.gold, cropsHarvested: state.cropsHarvested,
    animalGoods: state.animalGoodsCollected, artisanCrafted: state.artisanCrafted, contractsFilled: state.contractsFilled,
    upgradesOwned: upgradesCount, upgradesTotal: UPGRADE_CATALOG.length, terraceUnlocked: state.terraceUnlocked,
    grade: calculateLedgerGrade(state.totalEarnings, state.terraceUnlocked, upgradesCount, state.contractsFilled),
    breakdown: state.harvestBreakdown,
  };
}

export function setStatus(state, msg) { state.statusBanner = msg; state.bannerTimer = 5.5; }
export function pushEvent(state, evt) { state.events.push(evt); }
export function pushPopup(state, text, x, y, z, color = '#ffe57a') { state.popups.push({ text, x, y, z, color, age: 0, duration: 1.55 }); }
function stepPopups(state, dt) {
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i]; p.age += dt; p.y += dt * 0.68;
    if (p.age >= p.duration) state.popups.splice(i, 1);
  }
}
