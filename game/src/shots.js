/**
 * Deterministic showcase scene director for ?shot=cover|market|sunset|ledger&seed=42.
 * Uses the real simulation state, 3D crops, tools, animals, and HUD.
 */

import { computeCropStage } from './crops.js';
import { createAnimal } from './animals.js';
import { SPRINKLER_ANCHORS, pushPopup } from './farm-world.js';

export function parseShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 42);
  return { shot, seed: Number.isFinite(seed) ? seed : 42 };
}

export function applyShotPreset(state, sceneApi, shotName) {
  if (!shotName) return;

  if (shotName === 'cover') {
    setupCoverShot(state, sceneApi);
  } else if (shotName === 'market') {
    setupMarketShot(state, sceneApi);
  } else if (shotName === 'sunset') {
    setupSunsetShot(state, sceneApi);
  } else if (shotName === 'ledger') {
    setupLedgerShot(state, sceneApi);
  }
}

function setPlot(state, id, { tilled = true, watered = false, cropId = null, stage = 0 }) {
  const plot = state.plots.find((p) => p.id === id);
  if (!plot) return;
  plot.unlocked = true;
  plot.tilled = tilled;
  plot.watered = watered;
  plot.cropId = cropId;
  plot.withered = false;
  if (cropId) {
    const daysMap = [0, 1, 2, 4];
    plot.daysGrown = daysMap[stage] ?? 0;
    plot.stage = stage;
  } else {
    plot.daysGrown = 0;
    plot.stage = 0;
  }
}

function setupCoverShot(state, sceneApi) {
  state.totalDay = 6;
  state.timeMinutes = 9 * 60 + 30;
  state.gold = 1480;
  state.totalEarnings = 1840;
  state.energy = 84;
  state.selectedSlot = 1; // Brass Watering Can
  state.upgrades.copper_hoe = true;
  state.upgrades.brass_can = true;
  state.upgrades.brass_sprinkler = true;
  state.millJobs = [{ recipeId: 'flour', daysLeft: 0, ready: true }];
  state.hivesReady = 1;
  state.contractIndex = 0;
  state.activeModal = null;
  state.bannerTimer = 0;

  state.inventory.seeds = { turnip: 8, wheat: 5, tomato: 4, pumpkin: 3, melon: 0, berry: 0 };
  state.inventory.produce = { flour: 2, honey: 1, eggs: 3, wool: 2, wheat: 4, tomato: 0, turnip: 0, pumpkin: 0, melon: 0, berry: 0, cloth: 0, jam: 0 };

  // Rich variety across all 24 Valley Meadow plots (tilled, watered, 4 growth stages)
  const layout = [
    ['main-0-0', 'wheat', 3, true],
    ['main-0-1', 'wheat', 3, true],
    ['main-0-2', 'tomato', 3, true],
    ['main-0-3', 'tomato', 3, true],
    ['main-0-4', 'turnip', 3, true],
    ['main-0-5', 'turnip', 2, true],
    ['main-1-0', 'wheat', 3, true],
    ['main-1-1', 'pumpkin', 3, true],
    ['main-1-2', 'tomato', 2, true],
    ['main-1-3', 'wheat', 2, false],
    ['main-1-4', 'turnip', 1, true],
    ['main-1-5', 'wheat', 1, true],
    ['main-2-0', 'turnip', 3, true],
    ['main-2-1', 'tomato', 1, true],
    ['main-2-2', 'wheat', 0, true],
    ['main-2-3', 'turnip', 0, true],
    ['main-2-4', null, 0, true],
    ['main-2-5', null, 0, false],
    ['main-3-0', 'wheat', 2, true],
    ['main-3-1', 'turnip', 1, true],
    ['main-3-2', null, 0, true],
    ['main-3-3', null, 0, false],
    ['main-3-4', null, 0, false],
    ['main-3-5', null, 0, false],
  ];
  for (const [id, cropId, stage, watered] of layout) {
    setPlot(state, id, { tilled: true, watered, cropId, stage });
  }

  // Place farmer mid-watering swing right beside watered soil tile
  state.farmer.x = -0.75;
  state.farmer.z = 2.65;
  state.farmer.yaw = 0.55;
  state.farmer.actionType = 'can';
  state.farmer.actionDuration = 0.36;
  state.farmer.actionTimer = 0.2;
  state.hoveredPlotId = 'main-2-4';

  // Position sheep & hens clearly in the visible pasture view
  state.animals[0].x = -8.5;
  state.animals[0].z = 1.1;
  state.animals[1].x = -8.1;
  state.animals[1].z = 2.6;
  state.animals[2].x = -9.1;
  state.animals[2].z = 3.2;
  state.animals[3].x = -8.3;
  state.animals[3].z = 4.5;

  sceneApi.particles.spawn('water', 0.25, 0.3, 2.2, 18);
  sceneApi.particles.spawn('water', 5.85, 0.55, -8.3, 14);
  for (const anchor of SPRINKLER_ANCHORS) {
    if (anchor.gridId === 'main') sceneApi.particles.spawn('sprinkler', anchor.x, anchor.y + 0.45, anchor.z, 12);
  }
  sceneApi.particles.spawn('smoke', -8.55, 4.9, -6.75, 6);
  sceneApi.particles.step(0.28);
  sceneApi.cameraRig.panX = -0.6;
  sceneApi.cameraRig.sunsetOverride = 0.08;
  sceneApi.cameraRig.zoom = 0.96;
}

function setupMarketShot(state, sceneApi) {
  state.totalDay = 11; // Summer Day 4
  state.timeMinutes = 11 * 60 + 20;
  state.gold = 2640;
  state.totalEarnings = 3420;
  state.energy = 92;
  state.selectedSlot = 2; // Scythe
  state.terraceUnlocked = true;
  state.upgrades.copper_hoe = true;
  state.upgrades.brass_can = true;
  state.upgrades.brass_sprinkler = true;
  state.upgrades.east_terrace = true;
  state.millJobs = [{ recipeId: 'cloth', daysLeft: 0, ready: true }, { recipeId: 'jam', daysLeft: 1, ready: false }];
  state.hivesReady = 1;
  state.starProduce = { melon: 4, eggs: 2 };
  state.contractIndex = 1;
  state.activeModal = 'market';
  state.bannerTimer = 0;

  state.inventory.seeds = { turnip: 0, wheat: 6, tomato: 4, pumpkin: 3, melon: 7, berry: 0 };
  state.inventory.produce = { melon: 4, eggs: 4, wool: 2, wheat: 6, tomato: 3, turnip: 0, pumpkin: 0, berry: 0, flour: 1, cloth: 0, jam: 0, honey: 0 };

  for (const plot of state.plots) {
    plot.unlocked = true;
    if (plot.gridId === 'terrace') {
      const stage = (plot.row + plot.col) % 2 === 0 ? 3 : 2;
      setPlot(state, plot.id, { tilled: true, watered: true, cropId: 'melon', stage });
    } else if (plot.row < 3) {
      const crop = plot.col < 2 ? 'wheat' : plot.col < 4 ? 'tomato' : 'melon';
      const stage = (plot.row + plot.col) % 3 === 0 ? 3 : 2;
      setPlot(state, plot.id, { tilled: true, watered: true, cropId: crop, stage });
    }
  }

  state.farmer.x = 6.95;
  state.farmer.z = 1.4;
  state.farmer.yaw = 1.4;
  state.hoveredPlotId = 'terrace-1-0';

  sceneApi.particles.spawn('sprinkler', SPRINKLER_ANCHORS[3].x, SPRINKLER_ANCHORS[3].y + 0.45, SPRINKLER_ANCHORS[3].z, 12);
  sceneApi.particles.spawn('water', 5.85, 0.55, -8.3, 12);
  sceneApi.particles.step(0.18);
  // Shift camera right so the Bridge & unlocked East Terrace (Star-Melons!) center cleanly in the left 68%
  sceneApi.cameraRig.panX = 7.6;
  sceneApi.cameraRig.zoom = 1.02;
  sceneApi.cameraRig.sunsetOverride = 0.08;
}

function setupSunsetShot(state, sceneApi) {
  state.totalDay = 19; // Autumn Day 5
  state.timeMinutes = 18 * 60 + 35;
  state.gold = 4390;
  state.totalEarnings = 5620;
  state.energy = 68;
  state.selectedSlot = 2; // Silver Scythe
  state.terraceUnlocked = true;
  state.upgrades.copper_hoe = true;
  state.upgrades.brass_can = true;
  state.upgrades.brass_sprinkler = true;
  state.upgrades.silver_scythe = true;
  state.upgrades.east_terrace = true;
  state.upgrades.extra_hen = true;
  state.upgrades.extra_sheep = true;
  state.millJobs = [{ recipeId: 'jam', daysLeft: 1, ready: false }];
  state.hivesReady = 1;
  state.starProduce = { berry: 8, pumpkin: 5 };
  state.contractIndex = 2;
  state.animals.push(createAnimal('sheep-3', 'sheep', -9.2, 2.6, 0.5));
  state.activeModal = null;
  state.bannerTimer = 0;

  state.inventory.seeds = { turnip: 4, wheat: 5, tomato: 0, pumpkin: 4, melon: 0, berry: 6 };
  state.inventory.produce = { berry: 8, eggs: 4, wool: 3, pumpkin: 5, wheat: 6, jam: 1, honey: 1, turnip: 0, tomato: 0, melon: 0, flour: 0, cloth: 0 };

  for (const plot of state.plots) {
    plot.unlocked = true;
    if (plot.gridId === 'terrace') {
      setPlot(state, plot.id, {
        tilled: true,
        watered: true,
        cropId: plot.row < 2 ? 'berry' : 'pumpkin',
        stage: plot.row === 3 && plot.col === 2 ? 2 : 3,
      });
    } else {
      const crop = plot.col < 2 ? 'pumpkin' : plot.col < 4 ? 'berry' : 'wheat';
      const stage = (plot.row + plot.col) % 4 === 0 ? 2 : 3;
      setPlot(state, plot.id, { tilled: true, watered: true, cropId: crop, stage });
    }
  }
  // Clear farmer's standing tile (main-2-3) so his overalls, boots, and swinging Silver Scythe are 100% clear
  setPlot(state, 'main-2-3', { tilled: true, watered: true, cropId: null, stage: 0 });
  setPlot(state, 'main-2-4', { tilled: true, watered: true, cropId: 'berry', stage: 3 });

  // Farmer mid-harvest scythe swing reaching into Frost-Berries & Honey Pumpkins
  state.farmer.x = -0.35;
  state.farmer.z = 2.25;
  state.farmer.yaw = 1.45;
  state.farmer.actionType = 'scythe';
  state.farmer.actionDuration = 0.38;
  state.farmer.actionTimer = 0.22;
  state.hoveredPlotId = 'main-2-4';

  pushPopup(state, '+300g ★', 2.4, 1.35, 2.65, '#ffe066');
  pushPopup(state, '+4 ★Frost-Berry', 1.45, 2.25, 1.5, '#fff6d1');
  sceneApi.particles.spawn('harvest', 1.55, 0.55, 2.25, 24, '#ffe169');
  sceneApi.particles.spawn('water', 5.85, 0.55, -8.3, 14);
  sceneApi.particles.spawn('firefly', 0.4, 1.0, 0.6, 10);
  sceneApi.particles.spawn('firefly', 8.5, 1.2, 0.2, 8);
  sceneApi.particles.spawn('smoke', -8.55, 4.9, -6.75, 6);
  sceneApi.particles.step(0.24);

  sceneApi.cameraRig.sunsetOverride = 0.88;
  sceneApi.cameraRig.zoom = 0.96;
}

function setupLedgerShot(state, sceneApi) {
  state.totalDay = 21;
  state.calendar[20].weather = 'Sunny';
  state.timeMinutes = 19 * 60 + 45;
  state.gold = 6840;
  state.totalEarnings = 6840;
  state.energy = 100;
  state.cropsHarvested = 148;
  state.animalGoodsCollected = 34;
  state.artisanCrafted = 14;
  state.contractsFilled = 4;
  state.terraceUnlocked = true;
  state.upgrades = {
    copper_hoe: true,
    brass_can: true,
    brass_sprinkler: true,
    silver_scythe: true,
    east_terrace: true,
    extra_hen: true,
    extra_sheep: true,
  };
  state.harvestBreakdown = {
    turnip: 24,
    wheat: 38,
    tomato: 26,
    melon: 22,
    pumpkin: 18,
    berry: 20,
  };
  state.activeModal = 'ledger';
  state.bannerTimer = 0;

  for (const plot of state.plots) {
    plot.unlocked = true;
    const crop = plot.gridId === 'terrace' ? 'berry' : plot.col % 2 === 0 ? 'pumpkin' : 'wheat';
    setPlot(state, plot.id, { tilled: true, watered: true, cropId: crop, stage: 3 });
  }

  sceneApi.particles.spawn('firefly', -2.0, 1.0, 0.8, 16);
  sceneApi.particles.spawn('firefly', 6.2, 1.2, 0.6, 14);
  sceneApi.particles.spawn('water', 5.85, 0.55, -8.3, 12);
  sceneApi.particles.step(0.18);
  sceneApi.cameraRig.sunsetOverride = 1.08;
  sceneApi.cameraRig.zoom = 1.04;
}
