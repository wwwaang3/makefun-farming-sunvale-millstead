/**
 * Core deterministic FarmWorld simulation: plots, farmer movement, tool actions,
 * seed planting, harvesting, animal tending, market trading, and day cycle.
 */

import {
  ANVIL_BENCH_POS,
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  FARMHOUSE_POS,
  MAIN_GRID,
  MAX_ENERGY,
  MINUTES_PER_REAL_SECOND,
  PLOT_STEP,
  SHIPPING_BIN_POS,
  START_GOLD,
  TERRACE_GRID,
  TOTAL_CALENDAR_DAYS,
  WATERMILL_POS,
  WORLD_BOUNDS,
} from './config.js';
import { createRng } from './random.js';
import { CROP_ORDER, computeCropStage, getCropSpec, isCropInSeason, isPlotReadyToHarvest } from './crops.js';
import { advanceAnimalsNewDay, ANIMAL_SPECS, createAnimal, createInitialAnimals, tendAnimal, tickAnimals } from './animals.js';
import {
  ARTISAN_RECIPES,
  buildSeasonCalendar,
  calculateLedgerGrade,
  CONTRACT_POOL,
  getDayForecast,
  getProducePrice,
  getSeedPrice,
  PRODUCE_CATALOG,
  UPGRADE_CATALOG,
} from './economy.js';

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
  const calendar = buildSeasonCalendar(rng);

  const plots = [
    ...buildGridPlots(MAIN_GRID, true),
    ...buildGridPlots(TERRACE_GRID, false),
  ];

  const state = {
    seed,
    rng,
    calendar,
    totalDay: 1,
    timeMinutes: DAY_START_MINUTES,
    gold: START_GOLD,
    totalEarnings: START_GOLD,
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    cropsHarvested: 0,
    animalGoodsCollected: 0,
    artisanCrafted: 0,
    contractsFilled: 0,
    contractIndex: 0,
    millJobs: [],
    harvestBreakdown: {},
    terraceUnlocked: false,
    upgrades: {
      copper_hoe: false,
      brass_can: false,
      brass_sprinkler: false,
      silver_scythe: false,
      east_terrace: false,
      extra_hen: false,
      extra_sheep: false,
    },
    plots,
    animals: createInitialAnimals(rng),
    inventory: {
      seeds: { turnip: 6, wheat: 4, tomato: 2, pumpkin: 0, melon: 0, berry: 0 },
      produce: { turnip: 0, wheat: 0, tomato: 0, pumpkin: 0, melon: 0, berry: 0, eggs: 0, wool: 0, flour: 0, cloth: 0, jam: 0 },
    },
    selectedSlot: 0,
    farmer: {
      x: -1.4,
      z: 4.9,
      yaw: Math.PI,
      targetX: null,
      targetZ: null,
      walkPhase: 0,
      actionType: null,
      actionTimer: 0,
      actionDuration: 0.34,
      actionTargetPlotId: null,
    },
    hoveredPlotId: null,
    pendingAction: null,
    activeModal: null, // null | 'market' | 'calendar' | 'ledger'
    statusBanner: 'Welcome to Sunvale Millstead! Till soil [1], plant seeds [4-6], water [2], harvest [3].',
    bannerTimer: 6.0,
    daySleepFlash: 0,
    seasonCompleted: false,
    events: [],
    popups: [],
  };

  seedStarterField(state);
  return state;
}

function buildGridPlots(grid, unlocked) {
  const list = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const id = `${grid.id}-${r}-${c}`;
      const x = grid.originX + c * PLOT_STEP;
      const z = grid.originZ + r * PLOT_STEP;
      list.push({
        id,
        gridId: grid.id,
        row: r,
        col: c,
        x,
        y: grid.elevation,
        z,
        unlocked,
        tilled: false,
        watered: false,
        cropId: null,
        daysGrown: 0,
        stage: 0,
        withered: false,
      });
    }
  }
  return list;
}

function seedStarterField(state) {
  const byId = (id) => state.plots.find((p) => p.id === id);
  const preset = [
    { id: 'main-0-1', cropId: 'turnip', daysGrown: 1, watered: true },
    { id: 'main-0-2', cropId: 'turnip', daysGrown: 1, watered: true },
    { id: 'main-1-1', cropId: 'wheat', daysGrown: 1, watered: true },
    { id: 'main-1-2', cropId: 'wheat', daysGrown: 0, watered: false },
    { id: 'main-2-1', cropId: null, daysGrown: 0, watered: false },
    { id: 'main-2-2', cropId: null, daysGrown: 0, watered: true },
  ];
  for (const item of preset) {
    const plot = byId(item.id);
    if (!plot) continue;
    plot.tilled = true;
    plot.watered = item.watered;
    plot.cropId = item.cropId;
    plot.daysGrown = item.daysGrown;
    plot.stage = item.cropId ? computeCropStage(item.cropId, item.daysGrown) : 0;
  }
}

export function getCurrentDayInfo(state) {
  return getDayForecast(state.calendar, state.totalDay);
}

export function getHotbarSlots(state) {
  const dayInfo = getCurrentDayInfo(state);
  const seasonSeeds = CROP_ORDER.filter((id) => isCropInSeason(id, dayInfo.season));
  const extraSeeds = CROP_ORDER.filter((id) => !seasonSeeds.includes(id));
  const seedSlots = [...seasonSeeds, ...extraSeeds].slice(0, 3);
  const seedSet = new Set(seedSlots);

  // Prioritize animal goods and crops NOT already shown as seeds in slots 4-6
  const produceOrder = ['flour', 'jam', 'cloth', 'eggs', 'wool', 'berry', 'melon', 'pumpkin', 'tomato', 'wheat', 'turnip'];
  const distinctFirst = produceOrder.filter((id) => !seedSet.has(id));
  const remaining = produceOrder.filter((id) => seedSet.has(id));
  const prioritized = [...distinctFirst, ...remaining];

  const activeProduce = prioritized
    .filter((id) => (state.inventory.produce[id] ?? 0) > 0)
    .slice(0, 3);
  while (activeProduce.length < 3) {
    const fallback = prioritized.find((id) => !activeProduce.includes(id));
    if (!fallback) break;
    activeProduce.push(fallback);
  }

  return [
    { kind: 'tool', id: 'hoe', label: state.upgrades.copper_hoe ? 'Copper Hoe' : 'Iron Hoe', key: '1', count: null },
    { kind: 'tool', id: 'can', label: state.upgrades.brass_can ? 'Brass Can' : 'Water Can', key: '2', count: null },
    { kind: 'tool', id: 'scythe', label: state.upgrades.silver_scythe ? 'Silver Scythe' : 'Scythe', key: '3', count: null },
    ...seedSlots.map((cropId, idx) => ({
      kind: 'seed',
      id: cropId,
      label: `${getCropSpec(cropId).name} Seed`,
      key: String(4 + idx),
      count: state.inventory.seeds[cropId] ?? 0,
    })),
    ...activeProduce.map((prodId, idx) => ({
      kind: 'produce',
      id: prodId,
      label: PRODUCE_CATALOG[prodId].name,
      key: String(7 + idx),
      count: state.inventory.produce[prodId] ?? 0,
    })),
  ];
}

export function getActiveSlotItem(state) {
  const slots = getHotbarSlots(state);
  return slots[Math.max(0, Math.min(slots.length - 1, state.selectedSlot))] ?? slots[0];
}

export function stepFarmWorld(state, dt, moveInput) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - clampedDt);
  }
  if (state.daySleepFlash > 0) {
    state.daySleepFlash = Math.max(0, state.daySleepFlash - clampedDt * 1.8);
  }

  stepPopups(state, clampedDt);
  tickAnimals(state.animals, clampedDt, state.rng);

  if (state.activeModal === 'ledger') {
    return;
  }

  state.timeMinutes = Math.min(DAY_END_MINUTES, state.timeMinutes + clampedDt * MINUTES_PER_REAL_SECOND);

  const farmer = state.farmer;
  if (farmer.actionTimer > 0) {
    farmer.actionTimer = Math.max(0, farmer.actionTimer - clampedDt);
    if (farmer.actionTimer === 0) {
      farmer.actionType = null;
    }
  }

  const speed = 4.6;
  let vx = moveInput?.x ?? 0;
  let vz = moveInput?.z ?? 0;

  if (Math.hypot(vx, vz) > 0.05) {
    farmer.targetX = null;
    farmer.targetZ = null;
    state.pendingAction = null;
    const len = Math.hypot(vx, vz);
    vx = (vx / len) * speed;
    vz = (vz / len) * speed;
    moveFarmerStep(state, vx * clampedDt, vz * clampedDt);
  } else if (farmer.targetX !== null && farmer.targetZ !== null) {
    const dx = farmer.targetX - farmer.x;
    const dz = farmer.targetZ - farmer.z;
    const dist = Math.hypot(dx, dz);
    const stopRadius = state.pendingAction ? 1.45 : 0.14;
    if (dist > stopRadius) {
      const step = Math.min(dist, speed * clampedDt);
      moveFarmerStep(state, (dx / dist) * step, (dz / dist) * step);
    } else {
      farmer.targetX = null;
      farmer.targetZ = null;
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
  const nextX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, f.x + dx));
  const nextZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, f.z + dz));
  f.x = nextX;
  f.z = nextZ;
  if (Math.hypot(dx, dz) > 0.0005) {
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - f.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    f.yaw += diff * 0.28;
    f.walkPhase += Math.hypot(dx, dz) * 3.4;
  }
}

function executePendingAction(state, pending) {
  if (pending.type === 'plot') {
    const plot = state.plots.find((p) => p.id === pending.plotId);
    if (plot) applySelectedSlotToPlot(state, plot);
  } else if (pending.type === 'animal') {
    const animal = state.animals.find((a) => a.id === pending.animalId);
    if (animal) interactWithAnimal(state, animal);
  } else if (pending.type === 'landmark') {
    interactWithLandmark(state, pending.landmark);
  }
}

export function getTargetPlotInFront(state) {
  const f = state.farmer;
  return findNearestPlot(state, f.x + Math.sin(f.yaw) * 1.15, f.z + Math.cos(f.yaw) * 1.15, 1.55);
}

function findNearestItem(items, x, z, maxRadius) {
  let best = null, bestDist = maxRadius;
  for (const it of items) {
    const d = Math.hypot(it.x - x, it.z - z);
    if (d < bestDist) { bestDist = d; best = it; }
  }
  return best;
}

export function findNearestPlot(state, x, z, maxRadius = 1.45) {
  return findNearestItem(state.plots, x, z, maxRadius);
}

export function handleWorldInteraction(state, worldPos) {
  const animal = findNearestItem(state.animals, worldPos.x, worldPos.z, 1.05);
  if (animal) {
    if (Math.hypot(animal.x - state.farmer.x, animal.z - state.farmer.z) <= 2.2) interactWithAnimal(state, animal);
    else {
      state.farmer.targetX = animal.x;
      state.farmer.targetZ = animal.z;
      state.pendingAction = { type: 'animal', animalId: animal.id };
    }
    return;
  }

  const plot = findNearestPlot(state, worldPos.x, worldPos.z, 1.25);
  if (plot) {
    if (Math.hypot(plot.x - state.farmer.x, plot.z - state.farmer.z) <= 2.35) {
      faceToward(state.farmer, plot.x, plot.z);
      applySelectedSlotToPlot(state, plot);
    } else {
      state.farmer.targetX = plot.x;
      state.farmer.targetZ = plot.z;
      state.pendingAction = { type: 'plot', plotId: plot.id };
    }
    return;
  }

  const landmark = findNearestLandmark(worldPos.x, worldPos.z);
  if (landmark) {
    if (Math.hypot(landmark.x - state.farmer.x, landmark.z - state.farmer.z) <= 2.6) interactWithLandmark(state, landmark.id);
    else {
      state.farmer.targetX = landmark.x;
      state.farmer.targetZ = landmark.z;
      state.pendingAction = { type: 'landmark', landmark: landmark.id };
    }
    return;
  }

  state.pendingAction = null;
  state.farmer.targetX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, worldPos.x));
  state.farmer.targetZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, worldPos.z));
}

function findNearestLandmark(x, z) {
  const list = [
    { id: 'cottage', x: FARMHOUSE_POS.x + 0.6, z: FARMHOUSE_POS.z + 2.1, r: 2.2 },
    { id: 'bin', x: SHIPPING_BIN_POS.x, z: SHIPPING_BIN_POS.z, r: 1.5 },
    { id: 'anvil', x: ANVIL_BENCH_POS.x, z: ANVIL_BENCH_POS.z, r: 1.5 },
    { id: 'mill', x: WATERMILL_POS.x, z: WATERMILL_POS.z + 1.1, r: 2.0 },
  ];
  return list.find((c) => Math.hypot(c.x - x, c.z - z) <= c.r) ?? null;
}

function faceToward(farmer, tx, tz) {
  const dx = tx - farmer.x, dz = tz - farmer.z;
  if (Math.hypot(dx, dz) > 0.01) farmer.yaw = Math.atan2(dx, dz);
}

export function triggerSpaceAction(state) {
  const animal = findNearestItem(state.animals, state.farmer.x, state.farmer.z, 1.75);
  if (animal) return interactWithAnimal(state, animal);
  const landmark = findNearestLandmark(state.farmer.x, state.farmer.z);
  if (landmark && landmark.id !== 'anvil') return interactWithLandmark(state, landmark.id);
  const plot = getTargetPlotInFront(state) ?? findNearestPlot(state, state.farmer.x, state.farmer.z, 1.8);
  if (plot) applySelectedSlotToPlot(state, plot);
  else setStatus(state, 'Move near a plot, animal, or landmark to act.');
}

function interactWithLandmark(state, landmarkId) {
  if (landmarkId === 'cottage') {
    advanceDay(state);
  } else if (landmarkId === 'bin') {
    const sold = sellAllProduce(state);
    if (sold.totalGold > 0) {
      pushEvent(state, { kind: 'sell', x: SHIPPING_BIN_POS.x, y: 1.4, z: SHIPPING_BIN_POS.z });
      pushPopup(state, `+${sold.totalGold}g`, SHIPPING_BIN_POS.x, 1.8, SHIPPING_BIN_POS.z, '#f7c843');
      setStatus(state, `Shipped ${sold.totalItems} farm goods for +${sold.totalGold}g!`);
    } else {
      state.activeModal = 'market';
    }
  } else if (landmarkId === 'anvil') {
    state.activeModal = 'market';
  } else if (landmarkId === 'mill') {
    if (collectMillJobs(state) === 0) state.activeModal = 'market';
  }
}

export function interactWithAnimal(state, animal) {
  faceToward(state.farmer, animal.x, animal.z);
  state.farmer.actionType = 'feed';
  state.farmer.actionTimer = 0.34;
  const { collected, fedNow } = tendAnimal(animal, state.inventory);
  if (collected) {
    state.animalGoodsCollected += collected.count;
    pushPopup(state, `+1 ${collected.name}`, animal.x, 1.5, animal.z, '#fff3b0');
  }
  if (fedNow) {
    pushPopup(state, 'Fed!', animal.x, 1.1, animal.z, '#8ce874');
  }
  pushEvent(state, { kind: 'feed', x: animal.x, y: 0.7, z: animal.z });
  if (collected) {
    setStatus(state, `Collected ${collected.name} and tended ${ANIMAL_SPECS[animal.type].name}!`);
  } else if (fedNow) {
    setStatus(state, `Tended ${ANIMAL_SPECS[animal.type].name} — fresh goods ready tomorrow.`);
  } else {
    setStatus(state, `${ANIMAL_SPECS[animal.type].name} is happy and fed for today.`);
  }
}

export function applySelectedSlotToPlot(state, plot) {
  if (!plot.unlocked) {
    setStatus(state, 'East Terrace is locked! Purchase the East Terrace Deed (900g) in Market & Upgrades.');
    return;
  }
  const slot = getActiveSlotItem(state);
  if (!slot) return;

  if (slot.kind === 'tool') {
    useToolOnPlot(state, slot.id, plot);
  } else if (slot.kind === 'seed') {
    plantSeedOnPlot(state, slot.id, plot);
  } else if (slot.kind === 'produce') {
    if (isPlotReadyToHarvest(plot)) {
      useToolOnPlot(state, 'scythe', plot);
    } else {
      setStatus(state, 'Select a tool [1-3] or seed pouch [4-6], or visit Market / Shipping Bin to sell produce.');
    }
  }
}

function getToolSweepPlots(state, toolId, centerPlot) {
  const result = [centerPlot];
  let extraCols = 0;
  if (toolId === 'hoe' && state.upgrades.copper_hoe) extraCols = 1;
  if (toolId === 'can' && state.upgrades.brass_can) extraCols = 2;
  if (toolId === 'scythe' && state.upgrades.silver_scythe) extraCols = 2;

  for (let offset = 1; offset <= extraCols; offset++) {
    const neighbor = state.plots.find(
      (p) =>
        p.unlocked &&
        p.gridId === centerPlot.gridId &&
        p.row === centerPlot.row &&
        p.col === centerPlot.col + offset,
    );
    if (neighbor) result.push(neighbor);
  }
  return result;
}

export function useToolOnPlot(state, toolId, plot) {
  const energyCost =
    (toolId === 'hoe' && state.upgrades.copper_hoe) ||
    (toolId === 'can' && state.upgrades.brass_can) ||
    (toolId === 'scythe' && state.upgrades.silver_scythe)
      ? 2
      : 3;

  if (state.energy < energyCost) {
    setStatus(state, 'Low energy! Rest at the Farmhouse Cottage or click [End Day].');
    return;
  }

  state.farmer.actionType = toolId;
  state.farmer.actionTimer = state.farmer.actionDuration;
  state.farmer.actionTargetPlotId = plot.id;

  const targets = getToolSweepPlots(state, toolId, plot);
  let actedCount = 0;
  let harvestedGold = 0;
  let harvestedCount = 0;

  for (const target of targets) {
    if (toolId === 'hoe' && (target.withered || !target.tilled)) {
      if (target.withered) { target.cropId = null; target.daysGrown = 0; target.stage = 0; target.withered = false; }
      target.tilled = true;
      actedCount++;
      pushEvent(state, { kind: 'till', x: target.x, y: target.y + 0.15, z: target.z });
    } else if (toolId === 'can' && target.tilled && !target.watered) {
      target.watered = true;
      actedCount++;
      pushEvent(state, { kind: 'water', x: target.x, y: target.y + 0.25, z: target.z });
    } else if (toolId === 'scythe' && isPlotReadyToHarvest(target)) {
      const spec = getCropSpec(target.cropId), qty = spec.yieldCount;
      state.inventory.produce[spec.id] = (state.inventory.produce[spec.id] ?? 0) + qty;
      state.cropsHarvested += qty;
      state.harvestBreakdown[spec.id] = (state.harvestBreakdown[spec.id] ?? 0) + qty;
      harvestedGold += getProducePrice(spec.id, getCurrentDayInfo(state), state.upgrades) * qty;
      harvestedCount += qty;
      actedCount++;
      pushEvent(state, { kind: 'harvest', x: target.x, y: target.y + 0.5, z: target.z, color: spec.accentColor });
      pushPopup(state, `+${qty} ${spec.name}`, target.x, target.y + 1.4, target.z, '#ffe57a');
      target.daysGrown = spec.regrowDays > 0 ? Math.max(1, spec.daysToGrow - spec.regrowDays) : 0;
      if (spec.regrowDays === 0) target.cropId = null;
      target.stage = target.cropId ? computeCropStage(spec.id, target.daysGrown) : 0;
    }
  }

  if (actedCount > 0) {
    state.energy = Math.max(0, state.energy - energyCost);
    if (toolId === 'scythe' && harvestedCount > 0) {
      setStatus(state, `Harvested ${harvestedCount} produce (est. ${harvestedGold}g) into inventory!`);
    }
  } else if (toolId === 'can') {
    pushEvent(state, { kind: 'water', x: plot.x, y: plot.y + 0.25, z: plot.z });
  }
}

export function plantSeedOnPlot(state, cropId, plot) {
  const spec = getCropSpec(cropId);
  if (!spec) return;
  const count = state.inventory.seeds[cropId] ?? 0;
  if (count <= 0) {
    setStatus(state, `Out of ${spec.seedName}! Buy more in Market & Upgrades [M].`);
    return;
  }
  const dayInfo = getCurrentDayInfo(state);
  if (!isCropInSeason(cropId, dayInfo.season)) {
    setStatus(state, `${spec.name} grows in ${spec.seasons.join('/')} (currently ${dayInfo.season}).`);
    return;
  }
  if (!plot.tilled) {
    setStatus(state, 'Till the soil with the Hoe [1] before sowing seeds!');
    return;
  }
  if (plot.cropId) {
    setStatus(state, 'This plot already has a growing crop.');
    return;
  }

  state.farmer.actionType = 'seed';
  state.farmer.actionTimer = 0.28;
  state.inventory.seeds[cropId] = count - 1;
  plot.cropId = cropId;
  plot.daysGrown = 0;
  plot.stage = 0;
  plot.withered = false;
  pushEvent(state, { kind: 'plant', x: plot.x, y: plot.y + 0.2, z: plot.z });
  setStatus(state, `Planted ${spec.name} (${spec.daysToGrow} day${spec.daysToGrow > 1 ? 's' : ''} to harvest).`);
}

export function buySeeds(state, cropId, qty = 1) {
  const unitPrice = getSeedPrice(cropId);
  const totalCost = unitPrice * qty;
  if (totalCost <= 0 || state.gold < totalCost) {
    setStatus(state, 'Not enough gold for those seeds.');
    return false;
  }
  state.gold -= totalCost;
  state.inventory.seeds[cropId] = (state.inventory.seeds[cropId] ?? 0) + qty;
  const spec = getCropSpec(cropId);
  pushEvent(state, { kind: 'buy', x: state.farmer.x, y: 1.0, z: state.farmer.z });
  setStatus(state, `Bought ${qty}x ${spec.seedName} for ${totalCost}g.`);
  return true;
}

export function sellProduceItem(state, produceId, qty = 1) {
  const owned = state.inventory.produce[produceId] ?? 0;
  const sellQty = Math.min(owned, qty);
  if (sellQty <= 0) return 0;

  const dayInfo = getCurrentDayInfo(state);
  const unitPrice = getProducePrice(produceId, dayInfo, state.upgrades);
  const earned = unitPrice * sellQty;
  state.inventory.produce[produceId] = owned - sellQty;
  state.gold += earned;
  state.totalEarnings += earned;
  pushEvent(state, { kind: 'sell', x: state.farmer.x, y: 1.2, z: state.farmer.z });
  pushPopup(state, `+${earned}g`, state.farmer.x, 1.9, state.farmer.z, '#f7c843');
  return earned;
}

export function sellAllProduce(state) {
  let totalGold = 0;
  let totalItems = 0;
  const dayInfo = getCurrentDayInfo(state);
  for (const [produceId, count] of Object.entries(state.inventory.produce)) {
    if (!count || count <= 0) continue;
    const unitPrice = getProducePrice(produceId, dayInfo, state.upgrades);
    totalGold += unitPrice * count;
    totalItems += count;
    state.inventory.produce[produceId] = 0;
  }
  if (totalGold > 0) {
    state.gold += totalGold;
    state.totalEarnings += totalGold;
  }
  return { totalGold, totalItems };
}

export function purchaseUpgrade(state, upgradeId) {
  const spec = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!spec) return false;
  if (state.upgrades[upgradeId]) {
    setStatus(state, `${spec.name} is already owned.`);
    return false;
  }
  if (state.gold < spec.cost) {
    setStatus(state, `Need ${spec.cost}g for ${spec.name}.`);
    return false;
  }

  state.gold -= spec.cost;
  state.upgrades[upgradeId] = true;

  if (upgradeId === 'east_terrace') {
    state.terraceUnlocked = true;
    for (const plot of state.plots) {
      if (plot.gridId === 'terrace') plot.unlocked = true;
    }
  } else if (upgradeId === 'extra_hen') {
    state.animals.push(
      createAnimal(`hen-${state.animals.length + 1}`, 'hen', -8.4, 2.2, 0.2, state.rng),
      createAnimal(`hen-${state.animals.length + 2}`, 'hen', -9.1, 3.3, -0.7, state.rng),
    );
  } else if (upgradeId === 'extra_sheep') {
    state.animals.push(
      createAnimal(`sheep-${state.animals.length + 1}`, 'sheep', -9.4, 4.4, 0.9, state.rng),
    );
  }

  pushEvent(state, { kind: 'upgrade', x: state.farmer.x, y: 1.2, z: state.farmer.z });
  pushPopup(state, `${spec.name}!`, state.farmer.x, 2.1, state.farmer.z, '#7ef5a6');
  setStatus(state, `Unlocked ${spec.name}!`);
  return true;
}

export function advanceDay(state) {
  if (state.totalDay >= TOTAL_CALENDAR_DAYS) {
    state.seasonCompleted = true;
    state.activeModal = 'ledger';
    return;
  }

  state.totalDay += 1;
  state.timeMinutes = DAY_START_MINUTES;
  state.energy = state.maxEnergy;
  state.daySleepFlash = 1.0;

  const dayInfo = getCurrentDayInfo(state);
  const rainWater = dayInfo.weather === 'Rainy';

  let grownCount = 0;
  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    if (plot.cropId) {
      if (!isCropInSeason(plot.cropId, dayInfo.season)) {
        plot.withered = true;
      } else if (plot.watered) {
        plot.daysGrown += 1;
        plot.stage = computeCropStage(plot.cropId, plot.daysGrown);
        grownCount++;
      }
    }
    plot.watered = plot.tilled && rainWater;
  }

  const animalGoods = advanceAnimalsNewDay(state.animals);
  let millReadyNow = 0;
  for (const job of state.millJobs) {
    if (!job.ready) {
      job.daysLeft = Math.max(0, job.daysLeft - 1);
      if (job.daysLeft === 0) {
        job.ready = true;
        millReadyNow++;
      }
    }
  }

  let sprinklerWatered = 0;
  if (state.upgrades.brass_sprinkler) {
    for (const anchor of SPRINKLER_ANCHORS) {
      if (anchor.gridId === 'terrace' && !state.terraceUnlocked) continue;
      for (const plot of state.plots) {
        if (plot.unlocked && plot.tilled && !plot.watered && Math.hypot(plot.x - anchor.x, plot.z - anchor.z) <= 2.15) {
          plot.watered = true;
          sprinklerWatered++;
        }
      }
      pushEvent(state, { kind: 'water', x: anchor.x, y: anchor.y + 0.35, z: anchor.z });
    }
  }

  pushEvent(state, { kind: 'newday', x: state.farmer.x, y: 1.0, z: state.farmer.z });

  const weatherNote = rainWater ? 'Gentle rain watered all tilled beds.' : sprinklerWatered > 0 ? `Sprinklers watered ${sprinklerWatered} plots.` : 'Clear sunlit skies await.';
  const fairNote = dayInfo.isFair ? ` HARVEST FAIR TODAY: ${getCropSpec(dayInfo.fairCropId).name} +45% value!` : '';
  const animalNote = animalGoods > 0 ? ` ${animalGoods} animal goods ready.` : '';
  const millNote = millReadyNow > 0 ? ` Mill finished ${millReadyNow} artisan batch!` : '';
  setStatus(state, `${dayInfo.season} Day ${dayInfo.dayInSeason}: ${weatherNote}${animalNote}${millNote}${fairNote}`);
}

export function startMillJob(state, recipeId) {
  const recipe = ARTISAN_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (state.millJobs.length >= 3) {
    setStatus(state, 'Mill queue full (3 max). Collect ready artisan goods first!');
    return false;
  }
  const have = state.inventory.produce[recipe.inputId] ?? 0;
  if (have < recipe.inputQty) {
    setStatus(state, `Need ${recipe.inputQty}x ${PRODUCE_CATALOG[recipe.inputId].name} to mill ${recipe.name}.`);
    return false;
  }
  state.inventory.produce[recipe.inputId] = have - recipe.inputQty;
  state.millJobs.push({ recipeId, daysLeft: recipe.days, ready: false });
  pushEvent(state, { kind: 'plant', x: WATERMILL_POS.x, y: 1.6, z: WATERMILL_POS.z });
  setStatus(state, `Watermill milling ${recipe.name} (${recipe.days}d).`);
  return true;
}

export function collectMillJobs(state) {
  let collected = 0;
  for (let i = state.millJobs.length - 1; i >= 0; i--) {
    const job = state.millJobs[i];
    if (!job.ready) continue;
    const recipe = ARTISAN_RECIPES.find((r) => r.id === job.recipeId);
    if (recipe) {
      state.inventory.produce[recipe.id] = (state.inventory.produce[recipe.id] ?? 0) + 1;
      state.artisanCrafted += 1;
      collected++;
      pushPopup(state, `+1 ${recipe.name}`, WATERMILL_POS.x + 0.3, 3.3, WATERMILL_POS.z + 0.3, '#ffe788');
    }
    state.millJobs.splice(i, 1);
  }
  if (collected > 0) {
    pushEvent(state, { kind: 'harvest', x: WATERMILL_POS.x + 0.3, y: 2.2, z: WATERMILL_POS.z + 0.5, color: '#ffe57a' });
    setStatus(state, `Collected ${collected} artisan good${collected > 1 ? 's' : ''} from the Watermill!`);
  }
  return collected;
}

export function getMillBadgeText(state) {
  const readyJob = state.millJobs.find((j) => j.ready);
  if (readyJob) {
    const name = ARTISAN_RECIPES.find((r) => r.id === readyJob.recipeId)?.name.replace('Artisan ', '').replace('Fine ', '').replace('Crystal ', '') ?? 'Goods';
    return `Mill: ${name} Ready!`;
  }
  const activeJob = state.millJobs[0];
  if (activeJob) {
    const name = ARTISAN_RECIPES.find((r) => r.id === activeJob.recipeId)?.name.replace('Artisan ', '').replace('Fine ', '').replace('Crystal ', '') ?? 'Batch';
    return `Milling ${name} ${activeJob.daysLeft}d`;
  }
  return null;
}

export function getContractProgress(state) {
  const contract = CONTRACT_POOL[state.contractIndex % CONTRACT_POOL.length];
  const reqs = contract.reqs.map((req) => {
    const have = state.inventory.produce[req.id] ?? 0;
    const shortName = PRODUCE_CATALOG[req.id].name.replace('Artisan ', '').replace('Golden ', '').replace('Fresh ', '').replace('Star-', '').replace('Honey ', '').replace('Crystal ', '').replace('Fine ', '');
    return { id: req.id, name: shortName, have, need: req.qty, met: have >= req.qty };
  });
  return { ...contract, reqs, allMet: reqs.every((r) => r.met) };
}

export function deliverContract(state) {
  const progress = getContractProgress(state);
  if (!progress.allMet) {
    setStatus(state, `Collect ${progress.reqs.map((r) => `${r.need} ${r.name}`).join(' + ')} to deliver.`);
    return false;
  }
  for (const r of progress.reqs) {
    state.inventory.produce[r.id] = (state.inventory.produce[r.id] ?? 0) - r.qty;
  }
  state.gold += progress.bonusGold;
  state.totalEarnings += progress.bonusGold;
  state.contractsFilled += 1;
  state.contractIndex = (state.contractIndex + 1) % CONTRACT_POOL.length;
  pushEvent(state, { kind: 'upgrade', x: state.farmer.x, y: 1.3, z: state.farmer.z });
  pushPopup(state, `Contract +${progress.bonusGold}g!`, state.farmer.x, 2.2, state.farmer.z, '#ffe066');
  setStatus(state, `Delivered ${progress.title} for +${progress.bonusGold}g bonus!`);
  return true;
}

export function getLedgerSummary(state) {
  const upgradesCount = Object.values(state.upgrades).filter(Boolean).length;
  return {
    totalEarnings: state.totalEarnings,
    goldOnHand: state.gold,
    cropsHarvested: state.cropsHarvested,
    animalGoods: state.animalGoodsCollected,
    artisanCrafted: state.artisanCrafted,
    contractsFilled: state.contractsFilled,
    upgradesOwned: upgradesCount,
    upgradesTotal: UPGRADE_CATALOG.length,
    terraceUnlocked: state.terraceUnlocked,
    grade: calculateLedgerGrade(state.totalEarnings, state.terraceUnlocked, upgradesCount, state.contractsFilled),
    breakdown: state.harvestBreakdown,
  };
}

export function setStatus(state, msg) {
  state.statusBanner = msg;
  state.bannerTimer = 5.5;
}

export function pushEvent(state, evt) {
  state.events.push(evt);
}

export function pushPopup(state, text, x, y, z, color = '#ffe57a') {
  state.popups.push({
    text,
    x,
    y,
    z,
    color,
    age: 0,
    duration: 1.55,
  });
}

function stepPopups(state, dt) {
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.age += dt;
    p.y += dt * 0.68;
    if (p.age >= p.duration) {
      state.popups.splice(i, 1);
    }
  }
}
