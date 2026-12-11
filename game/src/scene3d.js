/**
 * Three.js WebGL golden-hour scene orchestrator, lighting, particle pool,
 * raycast picking, target reticle, and world-to-screen floating popups.
 */

import * as THREE from 'three';
import {
  BRIDGE_POS,
  FARMHOUSE_POS,
  MAIN_GRID,
  PALETTE,
  PLOT_SIZE,
  PLOT_STEP,
  TERRACE_GRID,
  WATERMILL_POS,
} from './config.js';
import { createGoldenSkyDome, createTerrainTextures } from './terrain-art.js';
import {
  buildAnimalMesh,
  buildBarnAndPasture,
  buildBrassSprinkler,
  buildCropStageMesh,
  buildFarmerRig,
  buildFarmhouseCottage,
  buildPropsCollection,
  buildWatermillAndBrook,
} from './models3d.js';
import { getActiveSlotItem, getCurrentDayInfo, getMillBadgeText, getTargetPlotInFront, SPRINKLER_ANCHORS } from './farm-world.js';

export function createFarmScene(container, popupLayer) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(PALETTE.fogDay, 0.011);

  const camera = new THREE.PerspectiveCamera(
    37,
    (container.clientWidth || 1280) / (container.clientHeight || 800),
    0.5,
    180,
  );

  const textures = createTerrainTextures();
  const sky = createGoldenSkyDome();
  scene.add(sky.mesh);

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#fff0d2', '#70844c', 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffe4b3', 2.15);
  sunLight.position.set(16, 22, 13);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  sunLight.shadow.camera.left = -18;
  sunLight.shadow.camera.right = 18;
  sunLight.shadow.camera.top = 15;
  sunLight.shadow.camera.bottom = -15;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const porchLight = new THREE.PointLight('#ffaa44', 0.4, 10, 1.5);
  porchLight.position.set(FARMHOUSE_POS.x + 1.1, 1.9, FARMHOUSE_POS.z + 2.6);
  scene.add(porchLight);

  const bridgeLight = new THREE.PointLight('#ffb754', 0.3, 9, 1.5);
  bridgeLight.position.set(BRIDGE_POS.x + 1.6, 1.9, BRIDGE_POS.z + 0.9);
  scene.add(bridgeLight);

  // Ground valley & rolling foothills
  const groundGroup = buildGroundAndTerraces(textures);
  scene.add(groundGroup);

  // Landmarks
  const cottage = buildFarmhouseCottage(textures);
  cottage.group.position.set(FARMHOUSE_POS.x, 0, FARMHOUSE_POS.z);
  cottage.group.rotation.y = 0.24;
  scene.add(cottage.group);

  const watermill = buildWatermillAndBrook(textures);
  scene.add(watermill.group);

  const barnPasture = buildBarnAndPasture(textures);
  scene.add(barnPasture);

  const props = buildPropsCollection(textures);
  scene.add(props.root);

  // Farmer Rig
  const farmerRig = buildFarmerRig();
  scene.add(farmerRig.root);

  // Plot tiles & crops container
  const plotViews = new Map();
  const plotGroup = new THREE.Group();
  scene.add(plotGroup);

  // Target Reticle
  const reticle = buildTargetReticle();
  scene.add(reticle);

  // Animal meshes & Brass Sprinklers
  const animalViews = new Map();
  const animalGroup = new THREE.Group();
  scene.add(animalGroup);

  const sprinklerViews = SPRINKLER_ANCHORS.map((anchor) => {
    const built = buildBrassSprinkler();
    built.root.position.set(anchor.x, anchor.y + 0.04, anchor.z);
    built.root.visible = false;
    scene.add(built.root);
    return { anchor, ...built };
  });

  // Particles
  const particles = createParticlePool(scene);

  // Raycast plane
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const cameraRig = {
    yawOffset: 0,
    panX: 0,
    panZ: 0,
    zoom: 1,
    sunsetOverride: null,
    targetLook: new THREE.Vector3(0.4, 0.3, 0.3),
    currentPos: new THREE.Vector3(3.2, 14.5, 18.2),
  };

  let elapsed = 0;
  let smokeCooldown = 0;
  let splashCooldown = 0;
  let rainCooldown = 0;

  function resize(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function screenToWorld(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    return raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
  }

  function syncWorld(state, dt) {
    elapsed += dt;
    updateLightingForTime(state, dt);

    // Sync plots
    for (const plot of state.plots) {
      let view = plotViews.get(plot.id);
      if (!view) {
        view = createPlotView(plot, textures);
        plotViews.set(plot.id, view);
        plotGroup.add(view.group);
      }
      updatePlotView(view, plot, textures, elapsed);
    }

    // East Terrace signpost visibility
    props.signGroup.visible = !state.terraceUnlocked;

    // Sync animals
    for (const animal of state.animals) {
      let mesh = animalViews.get(animal.id);
      if (!mesh) {
        mesh = buildAnimalMesh(animal.type);
        animalViews.set(animal.id, mesh);
        animalGroup.add(mesh);
      }
      mesh.position.set(animal.x, Math.abs(Math.sin(animal.bobPhase)) * (animal.type === 'hen' ? 0.045 : 0.025), animal.z);
      mesh.rotation.y = animal.yaw;
      if (mesh.userData.productBadge) {
        mesh.userData.productBadge.visible = animal.hasProduct;
        mesh.userData.productBadge.position.y = (animal.type === 'hen' ? 0.82 : 1.05) + Math.sin(elapsed * 3.5) * 0.06;
      }
    }

    // Sync farmer
    updateFarmerAnimation(farmerRig, state, dt);

    // Reticle over hovered or facing plot
    const activePlot =
      (state.hoveredPlotId && state.plots.find((p) => p.id === state.hoveredPlotId)) ||
      getTargetPlotInFront(state);
    if (activePlot && state.activeModal !== 'ledger') {
      reticle.visible = true;
      reticle.position.set(activePlot.x, activePlot.y + 0.06, activePlot.z);
      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.04;
      reticle.scale.set(pulse, 1, pulse);
    } else {
      reticle.visible = false;
    }

    // Sync sprinklers & ambient mist
    const hasSprinkler = Boolean(state.upgrades.brass_sprinkler);
    for (const s of sprinklerViews) {
      const show = hasSprinkler && (s.anchor.gridId !== 'terrace' || state.terraceUnlocked);
      s.root.visible = show;
      if (show) s.spinner.rotation.y += dt * 4.5;
    }

    // Watermill wheel rotation, foam pulse, waterfall mist & orbiting bees
    watermill.wheelPivot.rotation.x -= dt * 1.15;
    if (watermill.foamRing) watermill.foamRing.scale.setScalar(0.92 + Math.sin(elapsed * 4.5) * 0.14);
    textures.waterBump.offset.y -= dt * 0.38;
    if (props.honeyDrop) props.honeyDrop.visible = state.hivesReady > 0;
    for (const b of props.beeOrbiters ?? []) {
      const ang = elapsed * 2.4 + b.phase;
      b.bee.position.set(Math.cos(ang) * b.radius, 0.85 + Math.sin(ang * 2) * 0.14, -0.1 + Math.sin(ang) * b.radius * 0.65);
    }

    // Ambient chimney smoke, waterfall spray, mill splashes, sprinkler mist & rain
    smokeCooldown -= dt;
    if (smokeCooldown <= 0) {
      smokeCooldown = 0.55;
      particles.spawn('smoke', FARMHOUSE_POS.x - 1.35, 4.85, FARMHOUSE_POS.z - 0.8, 1);
    }
    splashCooldown -= dt;
    if (splashCooldown <= 0) {
      splashCooldown = 0.25;
      particles.spawn('water', 5.85, 0.2, -5.1, 2);
      particles.spawn('water', 5.85, 0.35, -8.3, 2);
      if (hasSprinkler) {
        for (const s of sprinklerViews) {
          if (s.root.visible) particles.spawn('sprinkler', s.anchor.x, s.anchor.y + 0.45, s.anchor.z, 2);
        }
      }
    }
    rainCooldown -= dt;
    if (rainCooldown <= 0 && getCurrentDayInfo(state).weather === 'Rainy') {
      rainCooldown = 0.08;
      particles.spawn('rain', 0, 6.5, 0, 6);
    }

    // Consume simulation events into particles
    while (state.events.length > 0) {
      const evt = state.events.shift();
      if (evt.kind === 'till') particles.spawn('soil', evt.x, evt.y, evt.z, 10);
      else if (evt.kind === 'water') particles.spawn('water', evt.x, evt.y, evt.z, 14);
      else if (evt.kind === 'harvest') particles.spawn('harvest', evt.x, evt.y, evt.z, 16, evt.color);
      else if (evt.kind === 'plant') particles.spawn('leaf', evt.x, evt.y, evt.z, 8);
      else if (evt.kind === 'sell' || evt.kind === 'upgrade') particles.spawn('harvest', evt.x, evt.y, evt.z, 18);
      else if (evt.kind === 'feed') particles.spawn('harvest', evt.x, evt.y, evt.z, 8, '#fff3b0');
    }

    particles.step(dt);
    updateCamera(state, dt);
    renderer.render(scene, camera);
    syncFloatingPopups(state, popupLayer, camera, renderer);
  }

  let activeSeason = '';
  function updateSeasonFoliage(season) {
    if (season === activeSeason) return;
    activeSeason = season;
    const palettes = {
      Spring: ['#5fad48', '#7ac45c', '#f5a8bd'],
      Summer: ['#4f973d', '#6fb952', '#89cc63'],
      Autumn: ['#cf4e32', '#e48d29', '#efc040'],
    };
    const colors = palettes[season] ?? palettes.Spring;
    for (const tree of props.seasonTrees) {
      tree.canopyMats.forEach((m, idx) => m.color.set(colors[idx]));
    }
  }

  function updateLightingForTime(state) {
    const dayInfo = getCurrentDayInfo(state);
    updateSeasonFoliage(dayInfo.season);

    const tNorm =
      cameraRig.sunsetOverride !== null
        ? cameraRig.sunsetOverride
        : Math.max(0, Math.min(1.15, (state.timeMinutes - 900) / 300));
    const sunsetT = Math.min(1, tNorm);
    const duskT = Math.max(0, Math.min(1, (tNorm - 0.82) / 0.38));

    const sunDay = new THREE.Color('#ffe8be');
    const sunSunset = new THREE.Color('#ff8938');
    const sunDusk = new THREE.Color('#d97954');
    sunLight.color.lerpColors(sunDay, sunSunset, sunsetT).lerp(sunDusk, duskT * 0.65);
    sunLight.intensity = THREE.MathUtils.lerp(2.25, 2.65, sunsetT) * (1 - duskT * 0.35);
    sunLight.position.set(
      THREE.MathUtils.lerp(15, 24, sunsetT),
      THREE.MathUtils.lerp(22, 6.8, sunsetT),
      THREE.MathUtils.lerp(13, -6.5, sunsetT),
    );

    hemiLight.color.set('#fff1d6').lerp(new THREE.Color('#b697c8'), duskT * 0.6);
    hemiLight.groundColor.set('#73894c').lerp(new THREE.Color('#47392e'), duskT * 0.6);
    hemiLight.intensity = 0.88 - duskT * 0.24;

    const fogColor = new THREE.Color(PALETTE.fogDay)
      .lerp(new THREE.Color('#e89457'), sunsetT)
      .lerp(new THREE.Color('#66567d'), duskT * 0.72);
    scene.fog.color.copy(fogColor);

    sky.uniforms.uTopColor.value
      .set('#6cb3db')
      .lerp(new THREE.Color('#654f85'), sunsetT)
      .lerp(new THREE.Color('#2c325e'), duskT);
    sky.uniforms.uHorizonColor.value
      .set('#fae3b2')
      .lerp(new THREE.Color('#f4904c'), sunsetT)
      .lerp(new THREE.Color('#b86852'), duskT * 0.75);
    sky.uniforms.uMidColor.value
      .set('#f8d89c')
      .lerp(new THREE.Color('#ed9860'), sunsetT)
      .lerp(new THREE.Color('#7b577c'), duskT * 0.7);
    sky.uniforms.uCloudColor.value
      .set('#fff7e2')
      .lerp(new THREE.Color('#ffc996'), sunsetT)
      .lerp(new THREE.Color('#9c7ba0'), duskT * 0.7);
    sky.uniforms.uSunDir.value.copy(sunLight.position).normalize();

    const glowStrength = 0.55 + sunsetT * 1.55 + duskT * 0.9;
    cottage.windowMat.emissiveIntensity = glowStrength;
    props.lanternGlowMat.emissiveIntensity = glowStrength;
    porchLight.intensity = 0.4 + sunsetT * 2.1 + duskT * 1.4;
    bridgeLight.intensity = 0.3 + sunsetT * 1.6 + duskT * 1.2;
  }

  function computeCameraPose(state) {
    const baseTargetX = state.farmer.x * 0.22 + 0.65 + cameraRig.panX;
    const baseTargetZ = state.farmer.z * 0.2 + 0.05 + cameraRig.panZ;
    const desiredLook = new THREE.Vector3(baseTargetX, 1.62, baseTargetZ);
    const dist = 21.8 * cameraRig.zoom;
    const baseYaw = 0.2 + cameraRig.yawOffset;
    const desiredPos = new THREE.Vector3(
      desiredLook.x + Math.sin(baseYaw) * dist * 0.72,
      8.55 * cameraRig.zoom,
      desiredLook.z + Math.cos(baseYaw) * dist * 0.89,
    );
    return { desiredLook, desiredPos };
  }

  function updateCamera(state, dt) {
    const { desiredLook, desiredPos } = computeCameraPose(state);
    const smooth = Math.min(1, dt * 6);
    cameraRig.targetLook.lerp(desiredLook, smooth);
    cameraRig.currentPos.lerp(desiredPos, smooth);
    camera.position.copy(cameraRig.currentPos);
    camera.lookAt(cameraRig.targetLook);
  }

  function snapCamera(state) {
    const { desiredLook, desiredPos } = computeCameraPose(state);
    cameraRig.targetLook.copy(desiredLook);
    cameraRig.currentPos.copy(desiredPos);
    camera.position.copy(desiredPos);
    camera.lookAt(desiredLook);
  }

  function updateFarmerAnimation(rig, state, dt) {
    const f = state.farmer;
    rig.root.position.set(f.x, 0, f.z);
    rig.root.rotation.y = f.yaw;

    const moving = (f.targetX !== null && f.targetZ !== null) || f.walkPhase > 0;
    const walkSin = Math.sin(f.walkPhase);
    rig.leftLegPivot.rotation.x = walkSin * 0.42;
    rig.rightLegPivot.rotation.x = -walkSin * 0.42;
    rig.leftArmPivot.rotation.x = -walkSin * 0.32;
    rig.bodyGroup.position.y = Math.abs(walkSin) * 0.04;

    const activeSlot = getActiveSlotItem(state);
    const activeToolKey =
      f.actionTimer > 0 && f.actionType
        ? f.actionType
        : activeSlot?.kind === 'tool'
          ? activeSlot.id
          : activeSlot?.kind === 'seed'
            ? 'seed'
            : 'hoe';

    for (const [key, toolMesh] of Object.entries(rig.tools)) {
      toolMesh.visible = key === activeToolKey;
    }

    if (f.actionTimer > 0) {
      const p = 1 - f.actionTimer / Math.max(0.01, f.actionDuration);
      const swing = Math.sin(p * Math.PI);
      if (activeToolKey === 'can') {
        rig.rightArmPivot.rotation.x = -0.55 - swing * 0.55;
        rig.rightArmPivot.rotation.z = -0.15;
        rig.tools.can.userData.waterStream.visible = swing > 0.25;
      } else if (activeToolKey === 'scythe') {
        rig.rightArmPivot.rotation.x = -0.75;
        rig.rightArmPivot.rotation.y = -0.8 + p * 1.9;
        rig.tools.scythe.userData.slashArc.visible = swing > 0.2;
      } else {
        rig.rightArmPivot.rotation.x = -1.25 + swing * 1.65;
        rig.rightArmPivot.rotation.y = 0;
      }
    } else {
      rig.rightArmPivot.rotation.set(-0.28 + walkSin * 0.24, 0, -0.06);
      rig.tools.can.userData.waterStream.visible = false;
      rig.tools.scythe.userData.slashArc.visible = false;
      if (!moving) {
        rig.leftLegPivot.rotation.x *= 0.85;
        rig.rightLegPivot.rotation.x *= 0.85;
      }
    }
  }

  return {
    renderer,
    scene,
    camera,
    cameraRig,
    particles,
    resize,
    snapCamera,
    screenToWorld,
    syncWorld,
  };
}

function buildGroundAndTerraces(textures) {
  const group = new THREE.Group();

  // Seamless sunny meadow ground
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(46, 56), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  group.add(ground);

  // Cobbled & dirt footpaths connecting cottage, barn, field, bridge, and East Terrace
  const cobblePathMat = new THREE.MeshStandardMaterial({ map: textures.pathStone, roughness: 0.88 });
  const pathSpans = [
    [-1.5, -3.2, 11.4, 1.5],
    [3.9, 1.35, 3.8, 1.35],
    [8.2, 1.35, 2.2, 1.25, 0.34],
    [-8.0, -2.1, 1.4, 5.2],
  ];
  for (const [px, pz, w, d, py = 0.018] of pathSpans) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), cobblePathMat);
    seg.position.set(px, py, pz);
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Main Valley Field wooden bed rim
  const woodRimMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
  const mainWidth = MAIN_GRID.cols * PLOT_STEP + 0.55;
  const mainDepth = MAIN_GRID.rows * PLOT_STEP + 0.55;
  const mainBed = new THREE.Mesh(new THREE.BoxGeometry(mainWidth, 0.14, mainDepth), woodRimMat);
  mainBed.position.set(
    MAIN_GRID.originX + ((MAIN_GRID.cols - 1) * PLOT_STEP) * 0.5,
    0.04,
    MAIN_GRID.originZ + ((MAIN_GRID.rows - 1) * PLOT_STEP) * 0.5,
  );
  mainBed.receiveShadow = true;
  group.add(mainBed);

  // Finished East Terrace: beveled stone retaining wall, grass cap, and wooden raised-bed trim
  const terraceCenterX = TERRACE_GRID.originX + ((TERRACE_GRID.cols - 1) * PLOT_STEP) * 0.5;
  const terraceCenterZ = TERRACE_GRID.originZ + ((TERRACE_GRID.rows - 1) * PLOT_STEP) * 0.5;
  const terraceWidth = TERRACE_GRID.cols * PLOT_STEP + 1.25;
  const terraceDepth = TERRACE_GRID.rows * PLOT_STEP + 1.25;
  const stoneWallMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.86 });
  const stoneRetainer = new THREE.Mesh(new THREE.BoxGeometry(terraceWidth + 0.25, 0.32, terraceDepth + 0.25), stoneWallMat);
  stoneRetainer.position.set(terraceCenterX, 0.12, terraceCenterZ);
  stoneRetainer.receiveShadow = true;
  stoneRetainer.castShadow = true;
  const terraceCap = new THREE.Mesh(
    new THREE.BoxGeometry(terraceWidth, 0.12, terraceDepth),
    new THREE.MeshStandardMaterial({ map: textures.grass, color: '#a8d578', roughness: 0.88 }),
  );
  terraceCap.position.set(terraceCenterX, 0.29, terraceCenterZ);
  terraceCap.receiveShadow = true;
  const terraceBedRim = new THREE.Mesh(
    new THREE.BoxGeometry(TERRACE_GRID.cols * PLOT_STEP + 0.45, 0.09, TERRACE_GRID.rows * PLOT_STEP + 0.45),
    woodRimMat,
  );
  terraceBedRim.position.set(terraceCenterX, 0.32, terraceCenterZ);
  terraceBedRim.receiveShadow = true;
  group.add(stoneRetainer, terraceCap, terraceBedRim);

  // Near northern foothills & distant misty mountain ridge silhouettes
  const hillColors = ['#8bc064', '#9bc874', '#b4ce88', '#c6d298'];
  for (let i = 0; i < 11; i++) {
    const angle = Math.PI * 1.08 + (i / 10) * Math.PI * 0.84;
    const radius = 35 + (i % 3) * 5;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(10.5 + (i % 3) * 2.2, 16, 10),
      new THREE.MeshStandardMaterial({ color: hillColors[i % hillColors.length], roughness: 0.95 }),
    );
    hill.scale.set(1.55, 0.36 + (i % 3) * 0.06, 1.1);
    hill.position.set(Math.cos(angle) * radius, -1.45, Math.sin(angle) * radius - 3);
    group.add(hill);
  }
  const ridgeColors = ['#8ea88d', '#98adc0', '#8fa3b8'];
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI * 1.15 + (i / 6) * Math.PI * 0.7;
    const radius = 55 + (i % 2) * 8;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(14 + (i % 3) * 3, 10.5 + (i % 3) * 2.2, 6),
      new THREE.MeshStandardMaterial({ color: ridgeColors[i % ridgeColors.length], roughness: 0.98 }),
    );
    peak.scale.set(1.4, 1, 0.9);
    peak.position.set(Math.cos(angle) * radius, 2.2, Math.sin(angle) * radius - 4);
    group.add(peak);
  }

  return group;
}

function createPlotView(plot, textures) {
  const group = new THREE.Group();
  group.position.set(plot.x, plot.y, plot.z);

  const soilMat = new THREE.MeshStandardMaterial({
    color: '#6ca346',
    roughness: 0.9,
  });
  const tile = new THREE.Mesh(new THREE.BoxGeometry(PLOT_SIZE, 0.08, PLOT_SIZE), soilMat);
  tile.receiveShadow = true;
  group.add(tile);

  const cropAnchor = new THREE.Group();
  cropAnchor.position.y = 0.04;
  group.add(cropAnchor);

  return {
    group,
    tile,
    soilMat,
    cropAnchor,
    lastSignature: '',
  };
}

function updatePlotView(view, plot, textures, elapsed) {
  const targetMatState = !plot.unlocked
    ? 'locked'
    : !plot.tilled
      ? 'untilled'
      : plot.watered
        ? 'wet'
        : 'dry';

  const sig = `${targetMatState}:${plot.cropId ?? 'none'}:${plot.stage}:${plot.withered ? 1 : 0}`;
  if (sig !== view.lastSignature) {
    view.lastSignature = sig;

    if (targetMatState === 'locked') {
      view.soilMat.map = textures.grass;
      view.soilMat.color.set('#96c56e');
      view.soilMat.roughness = 0.92;
    } else if (targetMatState === 'untilled') {
      view.soilMat.map = textures.grass;
      view.soilMat.color.set('#b7d68d');
      view.soilMat.roughness = 0.88;
    } else if (targetMatState === 'wet') {
      view.soilMat.map = textures.soilWet;
      view.soilMat.color.set('#ffffff');
      view.soilMat.roughness = 0.28;
    } else {
      view.soilMat.map = textures.soilDry;
      view.soilMat.color.set('#ffffff');
      view.soilMat.roughness = 0.86;
    }
    view.soilMat.needsUpdate = true;

    while (view.cropAnchor.children.length > 0) {
      view.cropAnchor.remove(view.cropAnchor.children[0]);
    }
    if (plot.cropId) {
      const cropMesh = buildCropStageMesh(plot.cropId, plot.stage, plot.withered, textures);
      view.cropAnchor.add(cropMesh);
    }
  }

  if (plot.cropId && plot.stage === 3 && !plot.withered) {
    const sway = Math.sin(elapsed * 2.1 + plot.x * 0.7 + plot.z * 0.4) * 0.035;
    view.cropAnchor.rotation.z = sway;
  } else {
    view.cropAnchor.rotation.z = 0;
  }
}

function buildTargetReticle() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffe96b',
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.07, 4), mat);
  ring.rotation.x = -Math.PI * 0.5;
  ring.rotation.z = Math.PI * 0.25;
  group.add(ring);
  return group;
}

function createParticlePool(scene) {
  const active = [];
  const geo = new THREE.SphereGeometry(0.065, 6, 6);

  function spawn(kind, x, y, z, count = 8, customColor = null) {
    const colorMap = {
      soil: '#7b5234',
      water: '#6be7ff',
      sprinkler: '#89efff',
      rain: '#c8ecff',
      harvest: customColor || '#ffe169',
      leaf: '#74d154',
      smoke: '#f7eee0',
      firefly: '#ffe678',
    };
    const color = colorMap[kind] ?? '#ffe169';

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: kind === 'smoke' ? 0.36 : kind === 'rain' ? 0.62 : 0.92,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const spread = kind === 'firefly' ? 1.8 : kind === 'rain' ? 18.0 : 0.45;
      mesh.position.set(
        x + (Math.random() - 0.5) * spread,
        y + Math.random() * (kind === 'firefly' ? 0.8 : 0.2),
        z + (Math.random() - 0.5) * spread,
      );
      if (kind === 'rain') mesh.scale.set(0.32, 3.2, 0.32);
      else mesh.scale.setScalar(kind === 'smoke' ? 1.9 : kind === 'firefly' ? 0.5 : kind === 'sprinkler' ? 0.7 : 0.8 + Math.random() * 0.65);
      scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      active.push({
        mesh,
        kind,
        vx: kind === 'sprinkler' ? Math.cos(angle) * 2.3 : kind === 'rain' ? -1.4 : (Math.random() - 0.5) * (kind === 'smoke' || kind === 'firefly' ? 0.38 : 2.6),
        vy: kind === 'smoke' ? 0.95 + Math.random() * 0.45 : kind === 'firefly' ? 0.25 + Math.random() * 0.3 : kind === 'rain' ? -12.5 : 1.7 + Math.random() * 1.9,
        vz: kind === 'sprinkler' ? Math.sin(angle) * 2.3 : kind === 'rain' ? 0.6 : (Math.random() - 0.5) * (kind === 'smoke' || kind === 'firefly' ? 0.38 : 2.6),
        age: 0,
        life: kind === 'smoke' ? 1.9 : kind === 'firefly' ? 2.4 : kind === 'rain' ? 0.65 : 0.58 + Math.random() * 0.35,
      });
    }
  }

  function step(dt) {
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      p.age += dt;
      if (p.age >= p.life) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        active.splice(i, 1);
        continue;
      }
      if (p.kind !== 'smoke' && p.kind !== 'firefly' && p.kind !== 'rain') p.vy -= 7.8 * dt;
      else if (p.kind === 'smoke') p.mesh.scale.multiplyScalar(1 + dt * 0.55);
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const alpha = 1 - p.age / p.life;
      p.mesh.material.opacity = (p.kind === 'smoke' ? 0.35 : p.kind === 'rain' ? 0.6 : 0.95) * alpha;
    }
  }

  return { spawn, step };
}

function syncFloatingPopups(state, popupLayer, camera, renderer) {
  if (!popupLayer) return;
  const width = renderer.domElement.clientWidth || 1280;
  const height = renderer.domElement.clientHeight || 800;

  popupLayer.innerHTML = '';
  const millText = state.activeModal !== 'ledger' ? getMillBadgeText(state) : null;
  if (millText) {
    const vec = new THREE.Vector3(WATERMILL_POS.x + 0.1, 4.35, WATERMILL_POS.z);
    vec.project(camera);
    if (vec.z <= 1) {
      const el = document.createElement('div');
      el.className = `mill-badge ${millText.includes('Ready') ? 'ready' : ''}`;
      el.textContent = millText;
      el.style.left = `${((vec.x * 0.5 + 0.5) * width).toFixed(1)}px`;
      el.style.top = `${((-vec.y * 0.5 + 0.5) * height).toFixed(1)}px`;
      popupLayer.appendChild(el);
    }
  }
  for (const popup of state.popups) {
    const vec = new THREE.Vector3(popup.x, popup.y, popup.z);
    vec.project(camera);
    if (vec.z > 1) continue;
    const sx = (vec.x * 0.5 + 0.5) * width;
    const sy = (-vec.y * 0.5 + 0.5) * height;
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = popup.text;
    el.style.left = `${sx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
    el.style.color = popup.color;
    el.style.opacity = String(Math.max(0, 1 - popup.age / popup.duration));
    popupLayer.appendChild(el);
  }
}
