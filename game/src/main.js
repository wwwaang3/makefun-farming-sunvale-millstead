/**
 * Main entrypoint wiring simulation, Three.js scene, HUD, audio, input, and shot harness.
 */

import {
  advanceDay,
  buySeeds,
  collectApiaryHoney,
  collectMillJobs,
  createFarmWorld,
  deliverContract,
  loadSavedState,
  purchaseUpgrade,
  saveGameState,
  sellAllProduce,
  sellProduceItem,
  startMillJob,
  stepFarmWorld,
} from './farm-world.js';
import { createFarmScene } from './scene3d.js';
import { createHudController } from './hud.js';
import { createAudioEngine } from './audio.js';
import { attachInputController } from './input.js';
import { applyShotPreset, parseShotParams } from './shots.js';

function bootSunvaleMillstead() {
  const sceneRoot = document.getElementById('scene-root');
  const popupLayer = document.getElementById('popup-layer');
  const hudRoot = document.getElementById('hud-root');
  const sleepVeil = document.getElementById('sleep-veil');

  const { shot, seed } = parseShotParams(window.location.search);
  let state = shot ? createFarmWorld(seed) : loadSavedState(seed);

  const audio = createAudioEngine();
  const sceneApi = createFarmScene(sceneRoot, popupLayer);

  if (shot) {
    applyShotPreset(state, sceneApi, shot);
  }

  const persist = () => { if (!shot) saveGameState(state); };
  const hudCallbacks = {
    onToggleModal(modalName) {
      state.activeModal = state.activeModal === modalName ? null : modalName;
      sceneApi.cameraRig.panX = state.activeModal === 'market' ? 7.2 : 0;
    },
    onEndDay() { advanceDay(state); persist(); },
    onToggleSfx() { audio.toggleMute(); },
    onSelectSlot(slotIdx) { state.selectedSlot = slotIdx; },
    onBuySeed(cropId, qty) { buySeeds(state, cropId, qty); persist(); },
    onSellProduce(prodId, qty) { sellProduceItem(state, prodId, qty); persist(); },
    onSellAll() { sellAllProduce(state); persist(); },
    onBuyUpgrade(upgradeId) { purchaseUpgrade(state, upgradeId); persist(); },
    onStartMill(recipeId) { const ok = startMillJob(state, recipeId); persist(); return ok; },
    onCollectMill() { const n = collectMillJobs(state); persist(); return n; },
    onCollectHoney() { const n = collectApiaryHoney(state); persist(); return n; },
    onDeliverContract() { const ok = deliverContract(state); persist(); return ok; },
    onNewSeason() {
      state = createFarmWorld(seed + 1);
      sceneApi.cameraRig.panX = 0;
      sceneApi.cameraRig.sunsetOverride = null;
      window.__farmState = state;
      persist();
    },
    isMuted: () => audio.isMuted(),
  };

  const hud = createHudController(hudRoot, hudCallbacks);
  const input = attachInputController(sceneApi.renderer.domElement, () => state, sceneApi, hudCallbacks);

  window.__farmState = state;
  window.__shotReady = false;

  window.addEventListener('resize', () => {
    sceneApi.resize(window.innerWidth, window.innerHeight);
  });

  if (shot) {
    // Settle camera immediately for deterministic screenshot framing
    sceneApi.snapCamera(state);
    sceneApi.syncWorld(state, 0.016);
    hud.render(state);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__shotReady = true;
        });
      });
    });
  }

  let lastTime = performance.now();
  let saveTimer = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!shot) {
      const move = input.readMoveVector();
      for (const evt of state.events) audio.playEvent(evt.kind);
      stepFarmWorld(state, dt, move);
      saveTimer += dt;
      if (saveTimer >= 4) {
        saveTimer = 0;
        saveGameState(state);
      }
    }

    sleepVeil.style.backgroundColor = `rgba(28, 17, 10, ${(state.daySleepFlash * 0.55).toFixed(3)})`;
    sceneApi.syncWorld(state, shot ? 0 : dt);
    hud.render(state);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootSunvaleMillstead();
