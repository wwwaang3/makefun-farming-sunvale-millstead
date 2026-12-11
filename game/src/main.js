/**
 * Main entrypoint wiring simulation, Three.js scene, HUD, audio, input, and shot harness.
 */

import {
  advanceDay,
  buySeeds,
  collectMillJobs,
  createFarmWorld,
  deliverContract,
  purchaseUpgrade,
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
  let state = createFarmWorld(seed);

  const audio = createAudioEngine();
  const sceneApi = createFarmScene(sceneRoot, popupLayer);

  if (shot) {
    applyShotPreset(state, sceneApi, shot);
  }

  const hudCallbacks = {
    onToggleModal(modalName) {
      state.activeModal = state.activeModal === modalName ? null : modalName;
      if (state.activeModal === 'market') {
        sceneApi.cameraRig.panX = 7.2;
      } else {
        sceneApi.cameraRig.panX = 0;
      }
    },
    onEndDay() {
      advanceDay(state);
    },
    onToggleSfx() {
      audio.toggleMute();
    },
    onSelectSlot(slotIdx) {
      state.selectedSlot = slotIdx;
    },
    onBuySeed(cropId, qty) {
      buySeeds(state, cropId, qty);
    },
    onSellProduce(prodId, qty) {
      sellProduceItem(state, prodId, qty);
    },
    onSellAll() {
      sellAllProduce(state);
    },
    onBuyUpgrade(upgradeId) {
      purchaseUpgrade(state, upgradeId);
    },
    onStartMill(recipeId) {
      return startMillJob(state, recipeId);
    },
    onCollectMill() {
      return collectMillJobs(state);
    },
    onDeliverContract() {
      return deliverContract(state);
    },
    onNewSeason() {
      state = createFarmWorld(seed + 1);
      sceneApi.cameraRig.panX = 0;
      sceneApi.cameraRig.sunsetOverride = null;
      window.__farmState = state;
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
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!shot) {
      const move = input.readMoveVector();
      for (const evt of state.events) {
        audio.playEvent(evt.kind);
      }
      stepFarmWorld(state, dt, move);
    }

    sleepVeil.style.backgroundColor = `rgba(28, 17, 10, ${(state.daySleepFlash * 0.55).toFixed(3)})`;
    sceneApi.syncWorld(state, shot ? 0 : dt);
    hud.render(state);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootSunvaleMillstead();
