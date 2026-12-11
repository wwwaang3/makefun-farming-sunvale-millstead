/**
 * Keyboard, pointer-aiming, and click-to-farm input controller.
 */

import { findNearestPlot, handleWorldInteraction, triggerSpaceAction } from './farm-world.js';

export function attachInputController(canvasElement, getState, sceneApi, hudCallbacks) {
  const keys = new Set();

  function onKeyDown(ev) {
    if (ev.repeat) return;
    const state = getState();
    const key = ev.key.toLowerCase();

    if (key >= '1' && key <= '9') {
      state.selectedSlot = Number(key) - 1;
      return;
    }
    if (key === ' ') {
      ev.preventDefault();
      if (!state.activeModal) triggerSpaceAction(state);
      return;
    }
    if (key === 'm') {
      hudCallbacks.onToggleModal(state.activeModal === 'market' ? null : 'market');
      return;
    }
    if (key === 'c') {
      hudCallbacks.onToggleModal(state.activeModal === 'calendar' ? null : 'calendar');
      return;
    }
    if (key === 'e') {
      hudCallbacks.onEndDay();
      return;
    }
    if (key === 'f') {
      if (hudCallbacks.onCollectMill() === 0 && hudCallbacks.onCollectHoney() === 0 && !hudCallbacks.onDeliverContract()) {
        hudCallbacks.onToggleModal('market');
      }
      return;
    }
    if (key === 'q') {
      sceneApi.cameraRig.yawOffset = Math.max(-0.45, sceneApi.cameraRig.yawOffset - 0.15);
      return;
    }
    if (key === 'r') {
      sceneApi.cameraRig.yawOffset = 0;
      sceneApi.cameraRig.panX = 0;
      return;
    }
    if (key === 'escape') {
      state.activeModal = null;
      return;
    }

    keys.add(key);
  }

  function onKeyUp(ev) {
    keys.delete(ev.key.toLowerCase());
  }

  function onPointerMove(ev) {
    const state = getState();
    if (state.activeModal === 'ledger') {
      state.hoveredPlotId = null;
      return;
    }
    const worldHit = sceneApi.screenToWorld(ev.clientX, ev.clientY);
    if (!worldHit) {
      state.hoveredPlotId = null;
      return;
    }
    const nearest = findNearestPlot(state, worldHit.x, worldHit.z, 1.25);
    state.hoveredPlotId = nearest ? nearest.id : null;
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    const state = getState();
    if (state.activeModal === 'ledger') return;
    const worldHit = sceneApi.screenToWorld(ev.clientX, ev.clientY);
    if (worldHit) {
      handleWorldInteraction(state, worldHit);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvasElement.addEventListener('pointermove', onPointerMove);
  canvasElement.addEventListener('pointerdown', onPointerDown);

  function readMoveVector() {
    let x = 0;
    let z = 0;
    if (keys.has('w') || keys.has('arrowup')) z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) z += 1;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    return { x, z };
  }

  return { readMoveVector };
}
