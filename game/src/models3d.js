/**
 * Articulated 3D character, 4-stage crops, buildings, watermill, and animal models.
 */

import * as THREE from 'three';

const mat = (color, roughness = 0.72, metalness = 0.05, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, w = 10, h = 8, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s);
const dod = (r) => new THREE.DodecahedronGeometry(r, 0);

function put(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function enableShadows(root, cast = true, receive = true) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
  return root;
}

export function buildFarmerRig() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = mat('#f3c49b', 0.65);
  const shirtMat = mat('#f6ebd4', 0.78);
  const overallMat = mat('#32578f', 0.76);
  const bootMat = mat('#543421', 0.65);
  const hatStrawMat = mat('#e7bc62', 0.78);
  const hatBandMat = mat('#cb4437', 0.68);
  const hairMat = mat('#5e3b24', 0.8);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.56, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.56, 0);
  for (const p of [leftLegPivot, rightLegPivot]) {
    put(p, cyl(0.095, 0.085, 0.42, 10), overallMat, 0, -0.21, 0);
    put(p, box(0.18, 0.16, 0.25), bootMat, 0, -0.46, 0.04);
    bodyGroup.add(p);
  }

  put(bodyGroup, cyl(0.24, 0.27, 0.56, 12), overallMat, 0, 0.86, 0);
  put(bodyGroup, box(0.36, 0.24, 0.34), shirtMat, 0, 1.02, -0.02);
  const brassBtn = mat('#f2c24b', 0.35, 0.7);
  for (const bx of [-0.11, 0.11]) put(bodyGroup, sph(0.032, 8, 8), brassBtn, bx, 0.99, 0.17);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.33, 0);
  put(headGroup, sph(0.22, 14, 14), skinMat);
  put(headGroup, sph(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat, 0, 0, 0, -0.2, 0, 0);
  const eyeMat = mat('#2b211a', 0.4);
  for (const ex of [-0.075, 0.075]) put(headGroup, sph(0.024, 8, 8), eyeMat, ex, 0.02, 0.195);

  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.14, -0.02);
  hatGroup.rotation.x = -0.09;
  put(hatGroup, cyl(0.47, 0.51, 0.045, 20), hatStrawMat);
  put(hatGroup, cyl(0.2, 0.26, 0.18, 16), hatStrawMat, 0, 0.1, 0);
  put(hatGroup, cyl(0.252, 0.262, 0.05, 16), hatBandMat, 0, 0.045, 0);
  headGroup.add(hatGroup);
  bodyGroup.add(headGroup);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.31, 1.08, 0);
  put(leftArmPivot, cyl(0.075, 0.068, 0.42, 10), shirtMat, 0, -0.18, 0);
  put(leftArmPivot, sph(0.07, 10, 10), skinMat, 0, -0.41, 0);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.31, 1.08, 0);
  put(rightArmPivot, cyl(0.075, 0.068, 0.42, 10), shirtMat, 0, -0.18, 0);
  put(rightArmPivot, sph(0.07, 10, 10), skinMat, 0, -0.41, 0);
  const toolMount = new THREE.Group();
  toolMount.position.set(0, -0.41, 0.06);
  rightArmPivot.add(toolMount);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  const tools = buildToolMeshes();
  for (const t of Object.values(tools)) toolMount.add(t);
  enableShadows(root, true, true);
  return { root, bodyGroup, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, toolMount, tools };
}

function buildToolMeshes() {
  const oakMat = mat('#8a5832', 0.75);
  const steelMat = mat('#c7d0d8', 0.35, 0.78);
  const brassMat = mat('#e3aa3f', 0.3, 0.75);
  const glowSlashMat = new THREE.MeshBasicMaterial({ color: '#ffe57a', transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const waterArcMat = new THREE.MeshBasicMaterial({ color: '#62e5ff', transparent: true, opacity: 0.85 });

  const hoe = new THREE.Group();
  put(hoe, cyl(0.032, 0.035, 1.18, 8), oakMat, 0, 0.04, 0.44, Math.PI * 0.42, 0, 0);
  put(hoe, box(0.22, 0.04, 0.24), steelMat, 0, -0.06, 0.97, 0.45, 0, 0);

  const can = new THREE.Group();
  can.scale.setScalar(1.22);
  put(can, cyl(0.16, 0.19, 0.28, 12), brassMat, 0, -0.08, 0.14);
  put(can, cyl(0.032, 0.05, 0.34, 8), brassMat, 0, -0.03, 0.34, 0.85, 0, 0);
  put(can, cyl(0.068, 0.038, 0.05, 10), mat('#f2cf68', 0.28, 0.8), 0, 0.07, 0.47, 0.85, 0, 0);
  put(can, new THREE.TorusGeometry(0.12, 0.022, 6, 12, Math.PI), brassMat, 0, 0.04, 0.09, 0, Math.PI * 0.5, 0);
  const waterStream = new THREE.Group();
  for (let i = 0; i < 8; i++) put(waterStream, sph(0.044 - i * 0.002, 8, 8), waterArcMat, (i % 2 === 0 ? -1 : 1) * 0.045, -0.06 - i * 0.08, 0.54 + i * 0.1);
  waterStream.visible = false;
  can.add(waterStream);
  can.userData.waterStream = waterStream;

  const scythe = new THREE.Group();
  scythe.scale.setScalar(1.16);
  put(scythe, cyl(0.034, 0.038, 1.32, 8), oakMat, 0, 0.05, 0.5, Math.PI * 0.42, 0, 0);
  put(scythe, new THREE.TorusGeometry(0.32, 0.038, 6, 16, Math.PI * 0.6), steelMat, -0.22, -0.02, 1.06, Math.PI * 0.5, 0, -Math.PI * 0.22);
  const slashArc = put(scythe, new THREE.RingGeometry(0.58, 1.08, 22, 1, -0.95, 2.1), glowSlashMat, 0, -0.04, 0.65, -Math.PI * 0.5, 0, 0);
  slashArc.visible = false;
  scythe.userData.slashArc = slashArc;

  const seed = new THREE.Group();
  const pouch = put(seed, sph(0.15, 10, 10), mat('#c89c62', 0.85), 0, -0.05, 0.14);
  pouch.scale.set(1, 1.15, 0.9);
  put(seed, cone(0.09, 0.12, 8), mat('#5ea74e', 0.7), 0, 0.1, 0.14, Math.PI, 0, 0);

  const feed = new THREE.Group();
  put(feed, cyl(0.11, 0.09, 0.22, 10), oakMat, 0, -0.04, 0.18, 1.1, 0, 0);
  put(feed, sph(0.09, 8, 8), mat('#f2c84b', 0.8), 0, -0.02, 0.24);
  return { hoe, can, scythe, seed, feed };
}

export function buildCropStageMesh(cropId, stage, withered, textures) {
  const group = new THREE.Group();

  if (withered) {
    const dryMat = mat('#7c6042', 0.92);
    for (let i = 0; i < 4; i++) put(group, cyl(0.02, 0.035, 0.42, 6), dryMat, (i - 1.5) * 0.2, 0.18, ((i % 2) - 0.5) * 0.2, 0, 0, (i % 2 === 0 ? 1 : -1) * 0.42);
    return enableShadows(group, true, false);
  }
  const corners = [[-0.31, -0.3], [0.31, -0.3], [-0.31, 0.3], [0.31, 0.3]];
  if (stage === 0) {
    const moundMat = mat('#51331d', 0.92);
    const tints = { turnip: '#f19eb3', wheat: '#f5cc62', tomato: '#eb6c5a', pumpkin: '#f49942', melon: '#78d993', berry: '#7b8fe8' };
    const seedMat = mat(tints[cropId] ?? '#e8d080', 0.55);
    for (const [ox, oz] of corners) {
      put(group, sph(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), moundMat, ox, 0, oz);
      put(group, sph(0.048, 8, 8), seedMat, ox, 0.13, oz);
    }
    return enableShadows(group, true, false);
  }
  if (stage === 1) {
    const sproutMat = mat('#6fd056', 0.65);
    const stemMat = mat('#4fa13d', 0.72);
    for (const [ox, oz] of corners) {
      put(group, cyl(0.022, 0.03, 0.24, 6), stemMat, ox, 0.12, oz);
      for (const s of [-1, 1]) {
        const lf = put(group, sph(0.09, 8, 6), sproutMat, ox + s * 0.08, 0.25, oz, 0, 0, -s * 0.42);
        lf.scale.set(1.4, 0.38, 0.72);
      }
    }
    return enableShadows(group, true, false);
  }
  if (stage === 2) {
    buildMidGrowthModel(group, cropId);
    return enableShadows(group, true, false);
  }
  buildRipeCropModel(group, cropId, textures);
  const halo = put(group, new THREE.RingGeometry(0.58, 0.68, 24), new THREE.MeshBasicMaterial({ color: '#ffe57a', transparent: true, opacity: 0.42, side: THREE.DoubleSide }), 0, 0.03, 0, -Math.PI * 0.5);
  halo.userData.isHarvestHalo = true;
  return enableShadows(group, true, false);
}

function buildMidGrowthModel(group, cropId) {
  const leafMat = mat('#4ba040', 0.68);
  const lightLeafMat = mat('#66bc52', 0.66);
  if (cropId === 'wheat') {
    const stalkMat = mat('#94b84a', 0.7);
    for (let i = 0; i < 9; i++) put(group, cone(0.075, 0.62, 6), stalkMat, ((i % 3) - 1) * 0.36, 0.31, (Math.floor(i / 3) - 1) * 0.36);
    return;
  }
  if (cropId === 'tomato') {
    const stakeMat = mat('#9c6e42', 0.8);
    for (const sx of [-0.36, 0.36]) put(group, cyl(0.03, 0.035, 0.88, 6), stakeMat, sx, 0.44, 0);
    put(group, cyl(0.024, 0.024, 0.92, 6), stakeMat, 0, 0.66, 0, 0, 0, Math.PI * 0.5);
    for (let i = 0; i < 6; i++) put(group, dod(0.18), i % 2 === 0 ? leafMat : lightLeafMat, i % 2 === 0 ? -0.22 : 0.22, 0.26 + Math.floor(i / 2) * 0.18, ((i % 3) - 1) * 0.14);
    return;
  }
  for (const [cx, cz] of [[-0.3, -0.25], [0.3, -0.25], [-0.28, 0.28], [0.28, 0.28]]) {
    put(group, dod(0.24), leafMat, cx, 0.22, cz).scale.set(1.1, 0.72, 1.1);
    put(group, dod(0.15), lightLeafMat, cx, 0.38, cz);
  }
}

function buildRipeCropModel(group, cropId, textures) {
  if (cropId === 'turnip') {
    const bulbMat = mat('#e7567c', 0.46), tipMat = mat('#f5eedc', 0.6), plumeMat = mat('#4da342', 0.65);
    for (const [px, pz] of [[-0.32, -0.26], [0.3, -0.22], [0, 0.3]]) {
      put(group, sph(0.21, 12, 10), bulbMat, px, 0.15, pz).scale.set(1, 0.88, 1);
      put(group, sph(0.18, 10, 8), tipMat, px, 0.08, pz);
      for (let k = 0; k < 3; k++) put(group, cone(0.08, 0.36, 6), plumeMat, px + (k - 1) * 0.08, 0.42, pz, 0, 0, (k - 1) * -0.35);
    }
    return;
  }
  if (cropId === 'wheat') {
    const strawMat = mat('#e5b43c', 0.62), grainMat = mat('#ffcf4a', 0.52);
    for (let i = 0; i < 9; i++) {
      const wx = ((i % 3) - 1) * 0.38, wz = (Math.floor(i / 3) - 1) * 0.38;
      put(group, cyl(0.025, 0.04, 0.72, 6), strawMat, wx, 0.36, wz);
      put(group, new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), grainMat, wx + 0.03, 0.78, wz, 0, 0, -0.15);
    }
    return;
  }
  if (cropId === 'tomato') {
    const stakeMat = mat('#916138', 0.8), vineMat = mat('#408c38', 0.68), tomMat = mat('#e53629', 0.28, 0.05);
    for (const sx of [-0.42, 0.42]) put(group, cyl(0.034, 0.038, 1.06, 6), stakeMat, sx, 0.53, 0);
    put(group, cyl(0.026, 0.026, 1.02, 6), stakeMat, 0, 0.86, 0, 0, 0, Math.PI * 0.5);
    for (let i = 0; i < 5; i++) put(group, dod(0.24), vineMat, (i - 2) * 0.19, 0.42 + (i % 2) * 0.2, i % 2 === 0 ? 0.08 : -0.08);
    for (const [bx, by, bz] of [[-0.28, 0.62, 0.24], [0.05, 0.74, 0.22], [0.32, 0.54, 0.23], [-0.14, 0.34, 0.25], [0.24, 0.32, -0.21], [-0.24, 0.56, -0.22]]) {
      put(group, sph(0.115, 10, 10), tomMat, bx, by, bz);
    }
    return;
  }
  if (cropId === 'pumpkin') {
    const gourdMat = mat('#f27a1d', 0.46), leafMat = mat('#4b8f3c', 0.72), stemMat = mat('#4e6e2b', 0.8);
    for (const [px, pz, pr] of [[-0.24, -0.15, 0.33], [0.27, 0.24, 0.27]]) {
      put(group, sph(pr, 12, 10), gourdMat, px, pr * 0.72, pz).scale.set(1.15, 0.78, 1.15);
      put(group, cyl(0.03, 0.055, 0.16, 6), stemMat, px, pr * 1.44, pz, 0, 0, 0.25);
    }
    for (const [lx, lz] of [[-0.4, 0.34], [0.36, -0.35]]) put(group, dod(0.2), leafMat, lx, 0.12, lz).scale.set(1.2, 0.45, 1.2);
    return;
  }
  if (cropId === 'melon') {
    const melonMat = new THREE.MeshStandardMaterial({ map: textures?.melon ?? null, color: '#ffffff', roughness: 0.42 });
    const leafMat = mat('#4aa350', 0.7);
    for (const [mx, mz, mr] of [[-0.24, 0.14, 0.29], [0.26, -0.22, 0.24]]) {
      put(group, sph(mr, 14, 10), melonMat, mx, mr * 0.84, mz).scale.set(1.18, 0.92, 0.95);
    }
    for (const [lx, lz] of [[-0.36, -0.34], [0.36, 0.34]]) put(group, dod(0.2), leafMat, lx, 0.1, lz).scale.set(1.2, 0.42, 1.2);
    return;
  }
  const darkTeal = mat('#24635d', 0.65), frostLeaf = mat('#368776', 0.62), aquaTip = mat('#72c6b6', 0.52);
  const berryMat = mat('#2a66f2', 0.16, 0.18, { emissive: '#1e4bd6', emissiveIntensity: 0.45 });
  const crystalMat = mat('#b8f1ff', 0.15, 0.3, { emissive: '#7ae0ff', emissiveIntensity: 0.4 });
  for (const [lx, ly, lz, lr, lm] of [[-0.22, 0.28, -0.14, 0.27, darkTeal], [0.22, 0.28, 0.14, 0.27, darkTeal], [-0.14, 0.36, 0.2, 0.24, frostLeaf], [0.18, 0.38, -0.18, 0.24, frostLeaf], [0, 0.5, 0, 0.26, aquaTip]]) {
    put(group, new THREE.IcosahedronGeometry(lr, 1), lm, lx, ly, lz).scale.set(1.12, 0.86, 1.12);
  }
  for (const [bx, by, bz] of [[-0.31, 0.44, 0.22], [0.29, 0.5, 0.2], [0.04, 0.68, -0.06], [-0.24, 0.36, -0.26], [0.28, 0.38, -0.2], [0.04, 0.42, 0.32], [-0.08, 0.56, 0.18]]) {
    put(group, sph(0.108, 10, 10), berryMat, bx, by, bz);
  }
  for (const [cx, cy, cz] of [[-0.14, 0.66, 0.08], [0.22, 0.62, -0.06], [0, 0.48, 0.28]]) put(group, new THREE.OctahedronGeometry(0.052, 0), crystalMat, cx, cy, cz);
}

export function buildFarmhouseCottage(textures) {
  const cottage = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const plasterMat = mat('#f5ebd5', 0.8);
  const beamMat = mat('#5c3921', 0.78);
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 });
  const windowGlowMat = mat('#ffcf6e', 0.3, 0.0, { emissive: '#ffab38', emissiveIntensity: 0.85 });

  put(cottage, box(4.4, 0.45, 3.6), stoneMat, 0, 0.22, 0);
  put(cottage, box(4.1, 2.25, 3.3), plasterMat, 0, 1.55, 0);
  for (const cx of [-2.02, 0, 2.02]) put(cottage, box(0.16, 2.3, 3.38), beamMat, cx, 1.55, 0);
  put(cottage, cone(3.25, 1.85, 4), roofMat, 0, 3.55, 0, 0, Math.PI * 0.25, 0).scale.set(1.18, 1, 0.96);
  put(cottage, box(0.65, 2.4, 0.65), stoneMat, -1.35, 3.5, -0.8);
  put(cottage, box(2.1, 0.25, 1.25), mat('#8a5934', 0.8), 0.35, 0.14, 2.15);
  put(cottage, box(2.2, 0.14, 1.35), roofMat, 0.35, 2.05, 2.15, 0.24, 0, 0);
  put(cottage, box(0.82, 1.48, 0.12), mat('#6b4126', 0.72), 0.35, 1.18, 1.66);
  for (const [wx, wy, wz, dx, dz] of [[-1.08, 1.52, 1.66, 0.75, 0.12], [1.42, 1.52, 1.66, 0.75, 0.12], [2.06, 1.58, 0.1, 0.12, 0.8]]) {
    put(cottage, box(dx, 0.72, dz), windowGlowMat, wx, wy, wz);
  }
  put(cottage, sph(0.13, 10, 10), windowGlowMat, 1.1, 1.68, 2.68);
  put(cottage, cyl(0.05, 0.06, 1.78, 8), beamMat, 1.1, 1, 2.68);
  put(cottage, box(0.88, 0.22, 0.26), beamMat, -1.08, 1.04, 1.76);
  for (let i = 0; i < 4; i++) put(cottage, sph(0.09, 6, 6), mat(i % 2 === 0 ? '#e85b48' : '#f7cd52', 0.6), -1.32 + i * 0.16, 1.2, 1.78);
  enableShadows(cottage, true, true);
  return { group: cottage, windowMat: windowGlowMat, chimneyTop: new THREE.Vector3(-1.35, 4.8, -0.8) };
}

export function buildWatermillAndBrook(textures) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 });

  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.waterBump,
    color: '#48b8cc',
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const brook = put(group, box(2.75, 0.16, 22), waterMat, 5.85, -0.06, 0.2);

  const pebbleMat = mat('#948b7c', 0.82);
  for (let i = 0; i < 24; i++) {
    put(group, dod(0.24 + (i % 3) * 0.08), pebbleMat, 5.85 + (i % 2 === 0 ? -1.42 : 1.42), 0.04, -9 + i * 0.82).scale.set(1.2, 0.6, 1.1);
  }

  const reedMat = mat('#4e8f3d', 0.75), cattailMat = mat('#663e22', 0.88);
  for (const [rx, rz] of [[4.55, -1.6], [4.62, 3.6], [7.15, -2.5], [7.1, 4.4]]) {
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.14;
      put(group, cyl(0.02, 0.028, 0.72 + k * 0.08, 5), reedMat, rx + ox, 0.34, rz + (k % 2) * 0.1);
      if (k !== 1) put(group, new THREE.CapsuleGeometry(0.042, 0.14, 4, 6), cattailMat, rx + ox, 0.68, rz + (k % 2) * 0.1);
    }
  }

  const padMat = mat('#4aa14b', 0.65), lotusMat = mat('#ffe8ef', 0.5);
  for (const [lx, lz, bloom] of [[5.35, -0.5, true], [6.25, 3.2, false], [5.45, 4.6, true]]) {
    put(group, cyl(0.24, 0.24, 0.025, 12, 1, false), padMat, lx, 0.03, lz);
    if (bloom) put(group, sph(0.085, 8, 6), lotusMat, lx, 0.07, lz).scale.set(1.2, 0.65, 1.2);
  }

  const foamRing = put(group, new THREE.RingGeometry(0.32, 0.64, 16), new THREE.MeshBasicMaterial({ color: '#ecfbff', transparent: true, opacity: 0.72 }), 5.98, 0.04, -5.1, -Math.PI * 0.5);
  const glintMat = new THREE.MeshBasicMaterial({ color: '#fff3ba', transparent: true, opacity: 0.55 });
  for (const [gx, gz] of [[5.55, -2.2], [6.15, 0.1], [5.7, 3.8]]) put(group, box(0.45, 0.02, 0.14), glintMat, gx, 0.03, gz).castShadow = false;

  // Rocky Slate Cliff & Multi-Tier Foamy Waterfall feeding Mill Brook
  const cliff = new THREE.Group();
  cliff.position.set(6.25, 0, -9.4);
  const slateA = mat('#5c646c', 0.88), slateB = mat('#4a5158', 0.9), mossMat = mat('#4f9343', 0.8);
  for (const [cx, cy, cz, r, m, sx, sy, sz] of [
    [-1.7, 1.4, -0.4, 1.4, slateA, 1.2, 1.8, 1.1], [1.75, 1.5, -0.3, 1.45, slateA, 1.25, 1.9, 1.1],
    [0, 1.9, -1.35, 1.65, slateB, 1.7, 2.3, 1.1], [-2.5, 0.75, 0.55, 0.95, slateB, 1.1, 1.1, 1],
    [2.5, 0.8, 0.6, 0.95, slateB, 1.1, 1.1, 1], [0, 3.7, -1.65, 1.35, slateA, 1.8, 0.9, 1.1],
  ]) put(cliff, dod(r), m, cx, cy, cz).scale.set(sx, sy, sz);
  for (const [mx, my, mz] of [[-1.6, 3, -0.4], [1.7, 3.1, -0.3], [0, 4.45, -1.4]]) {
    put(cliff, dod(0.55), mossMat, mx, my, mz).scale.set(1.5, 0.45, 1.2);
  }
  const fallMat = new THREE.MeshStandardMaterial({ map: textures.waterBump, color: '#64d8ec', emissive: '#227c99', emissiveIntensity: 0.25, roughness: 0.15, transparent: true, opacity: 0.9 });
  put(cliff, box(1.55, 2.25, 0.35), fallMat, 0, 2.95, -0.32, 0.36, 0, 0);
  put(cliff, box(1.7, 2.3, 0.32), fallMat, 0, 1.05, 0.52, 0.18, 0, 0);
  const foamMat = new THREE.MeshBasicMaterial({ color: '#effcff', transparent: true, opacity: 0.85 });
  for (const [fx, fy, fz, fr] of [[-0.5, 0.12, 1.05, 0.28], [0.1, 0.14, 1.15, 0.34], [0.55, 0.12, 1.02, 0.26], [0, 1.85, 0.35, 0.25]]) {
    put(cliff, sph(fr, 8, 6), foamMat, fx, fy, fz).scale.set(1.3, 0.55, 1.2);
  }
  group.add(cliff);

  // Arched wooden bridge + vine-and-blossom Garden Archway
  const bridge = new THREE.Group();
  bridge.position.set(5.85, 0.28, 1.35);
  for (let i = -4; i <= 4; i++) put(bridge, box(0.42, 0.1, 1.85), woodMat, i * 0.44, Math.cos((i / 4) * Math.PI * 0.5) * 0.26, 0, 0, 0, -(i / 4) * 0.14);
  for (const px of [-1.5, 0, 1.5]) for (const pz of [-0.84, 0.84]) put(bridge, cyl(0.055, 0.06, 0.78, 8), woodMat, px, 0.42, pz);
  for (const rz of [-0.84, 0.84]) put(bridge, box(3.2, 0.08, 0.08), woodMat, 0, 0.78, rz);
  for (const pz of [-0.9, 0.9]) put(bridge, cyl(0.07, 0.08, 2.05, 8), woodMat, 0, 1.12, pz);
  put(bridge, new THREE.TorusGeometry(0.92, 0.07, 6, 14, Math.PI), woodMat, 0, 2.1, 0, 0, Math.PI * 0.5, 0);
  const vineMat = mat('#4ca346', 0.7);
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * Math.PI;
    const vx = 0, vy = 2.1 + Math.sin(t) * 0.95, vz = Math.cos(t) * 0.95;
    put(bridge, sph(0.14, 7, 6), vineMat, vx, vy, vz);
    if (i % 2 === 0) put(bridge, sph(0.08, 6, 6), mat(i % 4 === 0 ? '#f69eb4' : '#ffe066', 0.5), vx + 0.06, vy + 0.08, vz);
  }
  group.add(bridge);

  const mill = new THREE.Group();
  mill.position.set(4.5, 0, -5.1);
  put(mill, box(2.7, 1.25, 2.7), stoneMat, 0, 0.62, 0);
  put(mill, box(2.55, 1.45, 2.55), mat('#f2e6cf', 0.82), 0, 1.95, 0);
  put(mill, cone(2.25, 1.55, 4), roofMat, 0, 3.4, 0, 0, Math.PI * 0.25, 0);
  put(mill, box(0.6, 0.6, 0.12), mat('#ffcf6e', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.75 }), 0, 1.9, 1.3);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.48, 1.02, 0);
  put(wheelPivot, new THREE.TorusGeometry(0.98, 0.08, 8, 20), woodMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
  put(wheelPivot, cyl(0.11, 0.11, 0.62, 10), mat('#4b301b', 0.7), 0, 0, 0, 0, 0, Math.PI * 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    put(wheelPivot, box(0.08, 1.95, 0.08), woodMat, 0, 0, 0, a, 0, 0);
    put(wheelPivot, box(0.45, 0.08, 0.26), woodMat, 0, Math.cos(a) * 0.96, Math.sin(a) * 0.96, a, 0, 0);
  }
  mill.add(wheelPivot);
  group.add(mill);

  enableShadows(group, true, true);
  brook.castShadow = false;
  foamRing.castShadow = false;
  return { group, wheelPivot, waterMat, fallMat, foamRing };
}

export function buildBarnAndPasture(textures) {
  const group = new THREE.Group();
  const trimMat = mat('#f5ebd2', 0.8);
  const fenceMat = mat('#8a5b36', 0.82);

  const barn = new THREE.Group();
  barn.position.set(-10.8, 0, 1.4);
  barn.rotation.y = Math.PI * 0.45;
  put(barn, box(3.3, 2.2, 2.7), mat('#bf4d34', 0.76), 0, 1.1, 0);
  put(barn, cone(2.55, 1.45, 4), mat('#5b3b28', 0.82), 0, 2.9, 0, 0, Math.PI * 0.25, 0).scale.set(1.18, 1, 1);
  put(barn, box(1.15, 1.45, 0.14), trimMat, 0, 0.74, 1.35);
  put(barn, box(0.95, 1.28, 0.18), mat('#613a21', 0.8), 0, 0.7, 1.35);
  group.add(barn);

  const silo = new THREE.Group();
  silo.position.set(-10.1, 0, -1.55);
  put(silo, cyl(0.76, 0.8, 2.75, 14), trimMat, 0, 1.38, 0);
  put(silo, sph(0.78, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mat('#c2683e', 0.55), 0, 2.75, 0);
  put(silo, cyl(0.79, 0.79, 0.09, 14), mat('#69452c', 0.7), 0, 1.65, 0);
  group.add(silo);

  const hayMat = mat('#e7bd4b', 0.88);
  for (const [hx, hy, hz] of [[-9.6, 0.3, -0.35], [-9.1, 0.3, -0.4], [-9.35, 0.76, -0.38]]) {
    put(group, cyl(0.32, 0.32, 0.56, 12), hayMat, hx, hy, hz, 0, 0, Math.PI * 0.5);
  }
  put(group, box(1.25, 0.36, 0.52), fenceMat, -8.15, 0.18, 0.65);
  put(group, box(1.1, 0.08, 0.38), mat('#4cb7cd', 0.2), -8.15, 0.34, 0.65);

  const railSpans = [[-11.35, 0, -7.5, 0], [-11.35, 6.15, -7.5, 6.15], [-7.5, 0, -7.5, 2.3], [-7.5, 3.6, -7.5, 6.15], [-11.35, 0, -11.35, 6.15]];
  for (const [x1, z1, x2, z2] of railSpans) {
    const len = Math.hypot(x2 - x1, z2 - z1), span = new THREE.Group();
    span.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    span.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    for (const h of [0.34, 0.64]) put(span, box(0.08, 0.08, len), fenceMat, 0, h, 0);
    const posts = Math.max(2, Math.round(len / 1.4));
    for (let i = 0; i <= posts; i++) put(span, cyl(0.06, 0.07, 0.85, 6), fenceMat, 0, 0.42, -len * 0.5 + (i / posts) * len);
    group.add(span);
  }

  enableShadows(group, true, true);
  return group;
}

export function buildAnimalMesh(type) {
  const root = new THREE.Group();

  if (type === 'hen') {
    const featherMat = mat('#e8a33e', 0.72);
    put(root, sph(0.24, 12, 10), featherMat, 0, 0.28, 0).scale.set(0.9, 0.9, 1.2);
    put(root, sph(0.13, 10, 10), featherMat, 0, 0.46, 0.18);
    put(root, sph(0.065, 8, 8), mat('#df3b2f', 0.55), 0, 0.57, 0.19).scale.set(0.6, 1.2, 1.1);
    put(root, cone(0.045, 0.1, 6), mat('#f5c036', 0.5), 0, 0.45, 0.31, Math.PI * 0.5, 0, 0);
    put(root, cone(0.11, 0.22, 6), mat('#d1872a', 0.75), 0, 0.38, -0.24, -0.65, 0, 0);
    const badge = put(root, sph(0.095, 10, 10), mat('#fff6cf', 0.35, 0.05, { emissive: '#ffd566', emissiveIntensity: 0.35 }), 0, 0.82, 0);
    badge.scale.set(0.85, 1.15, 0.85);
    root.userData.productBadge = badge;
  } else {
    const woolMat = mat('#fbf7ea', 0.92), faceMat = mat('#40352e', 0.78);
    for (const [x, y, z, r] of [[0, 0.45, 0, 0.34], [-0.14, 0.48, 0.12, 0.24], [0.14, 0.48, 0.12, 0.24], [0, 0.52, -0.15, 0.26], [0, 0.62, 0.02, 0.23]]) {
      put(root, sph(r, 10, 10), woolMat, x, y, z);
    }
    put(root, sph(0.16, 10, 10), faceMat, 0, 0.54, 0.36).scale.set(0.88, 0.95, 1.15);
    for (const sx of [-0.14, 0.14]) put(root, sph(0.06, 8, 8), faceMat, sx, 0.56, 0.32).scale.set(1.4, 0.6, 0.7);
    for (const [lx, lz] of [[-0.15, 0.16], [0.15, 0.16], [-0.15, -0.16], [0.15, -0.16]]) put(root, cyl(0.05, 0.045, 0.26, 6), faceMat, lx, 0.13, lz);
    root.userData.productBadge = put(root, sph(0.12, 10, 10), mat('#fffaf0', 0.7, 0, { emissive: '#ffe49e', emissiveIntensity: 0.3 }), 0, 1.05, 0);
  }

  enableShadows(root, true, true);
  return root;
}

export function buildPropsCollection(textures) {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
  const ironMat = mat('#474d56', 0.42, 0.82);

  const bin = new THREE.Group();
  bin.position.set(-3.1, 0, -4.4);
  put(bin, box(1.35, 0.85, 0.92), woodMat, 0, 0.42, 0);
  put(bin, box(1.42, 0.16, 0.98), mat('#9d653c', 0.72), 0, 0.91, -0.04, -0.18, 0, 0);
  for (const sx of [-0.42, 0.42]) put(bin, box(0.1, 0.88, 0.96), ironMat, sx, 0.45, 0);

  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(-0.1, 0, -4.6);
  put(anvilGroup, cyl(0.38, 0.44, 0.56, 10), woodMat, 0, 0.28, 0);
  put(anvilGroup, box(0.62, 0.26, 0.34), ironMat, 0, 0.68, 0);
  put(anvilGroup, cone(0.14, 0.38, 8), ironMat, 0.36, 0.72, 0, 0, 0, -Math.PI * 0.5);

  const signGroup = new THREE.Group();
  signGroup.position.set(9.8, 0.34, 0.6);
  put(signGroup, cyl(0.06, 0.07, 1.15, 8), woodMat, 0, 0.57, 0);
  put(signGroup, box(1.45, 0.58, 0.1), mat('#c89c61', 0.8), 0, 0.96, 0.04);

  const well = new THREE.Group();
  well.position.set(-4.35, 0, -6.1);
  put(well, cyl(0.56, 0.62, 0.62, 12), new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 }), 0, 0.31, 0);
  put(well, cyl(0.42, 0.42, 0.06, 10), mat('#3ca7bd', 0.2), 0, 0.58, 0);
  for (const px of [-0.42, 0.42]) put(well, cyl(0.04, 0.045, 1.1, 6), woodMat, px, 0.95, 0);
  put(well, cone(0.75, 0.52, 4), new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 }), 0, 1.68, 0, 0, Math.PI * 0.25, 0);

  const scarecrow = new THREE.Group();
  scarecrow.position.set(-7.15, 0, 4.75);
  scarecrow.rotation.y = 0.45;
  put(scarecrow, cyl(0.045, 0.055, 1.55, 6), woodMat, 0, 0.77, 0);
  put(scarecrow, cyl(0.035, 0.035, 1.05, 6), woodMat, 0, 1.15, 0, 0, 0, Math.PI * 0.5);
  put(scarecrow, box(0.42, 0.52, 0.24), mat('#3a618f', 0.85), 0, 1.04, 0);
  put(scarecrow, sph(0.17, 10, 8), mat('#e3ba70', 0.85), 0, 1.44, 0);
  put(scarecrow, cone(0.32, 0.22, 10), mat('#d79c45', 0.82), 0, 1.62, 0, 0, 0, -0.15);

  // Orchard Apiary Beehives + Orbiting Golden Bees + Lavender Tufts
  const apiary = new THREE.Group();
  apiary.position.set(2.15, 0, -4.9);
  const hiveRoofMat = mat('#e5ad3a', 0.6), hiveBodyMat = mat('#c78c48', 0.78);
  for (const [hx, hz, rot] of [[-0.45, 0, 0.18], [0.45, -0.25, -0.15]]) {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz);
    h.rotation.y = rot;
    put(h, box(0.56, 0.52, 0.52), hiveBodyMat, 0, 0.34, 0);
    put(h, box(0.64, 0.14, 0.6), hiveRoofMat, 0, 0.65, 0);
    put(h, box(0.34, 0.08, 0.08), mat('#3d2410', 0.9), 0, 0.14, 0.25);
    apiary.add(h);
  }
  const honeyDrop = put(apiary, sph(0.1, 8, 8), mat('#ffd34d', 0.3, 0.1, { emissive: '#ffaa11', emissiveIntensity: 0.45 }), 0, 0.95, 0);
  const beeOrbiters = [];
  const beeMat = mat('#f7c631', 0.4), wingMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.78 });
  for (let i = 0; i < 4; i++) {
    const bee = new THREE.Group();
    put(bee, sph(0.055, 7, 6), beeMat).scale.set(1.3, 0.9, 0.9);
    put(bee, box(0.06, 0.02, 0.14), wingMat, 0, 0.05, 0);
    apiary.add(bee);
    beeOrbiters.push({ bee, phase: i * 1.57, radius: 0.65 + (i % 2) * 0.25 });
  }
  root.add(apiary);

  for (const [fx, fz] of [[-5.6, -4.2], [-4.5, -4.2], [4.1, 2.35], [7.7, 0.3], [1.4, -4.5], [2.9, -4.4]]) {
    put(root, box(0.74, 0.12, 0.3), woodMat, fx, 0.06, fz);
    for (let k = 0; k < 3; k++) put(root, sph(0.09, 7, 7), mat(k === 1 ? '#f5cf4d' : fx > 1 && fx < 4 ? '#9b6ae6' : '#e85f52', 0.6), fx + (k - 1) * 0.21, 0.17, fz);
  }
  for (const [x1, x2] of [[-3.5, 2.5], [7.2, 12.6]]) {
    const len = x2 - x1, span = new THREE.Group();
    span.position.set((x1 + x2) * 0.5, 0, -7.2);
    for (const h of [0.32, 0.58]) put(span, box(len, 0.06, 0.06), woodMat, 0, h, 0);
    for (let i = 0; i <= 3; i++) put(span, cyl(0.05, 0.055, 0.78, 6), woodMat, -len * 0.5 + (i / 3) * len, 0.39, 0);
    root.add(span);
  }

  const seasonTrees = [[-12.4, -7.8, 1.15, 0], [-12.2, -3.4, 0.96, 1], [0.4, -8.4, 1.08, 2], [9.4, -7.2, 1.18, 0], [13.8, -4.5, 1.24, 2], [13.8, 5.4, 1.08, 1], [-12.2, 6.8, 1.05, 0], [-13.5, 1.2, 0.95, 2]]
    .map(([tx, tz, scale, variant]) => {
      const built = buildValleyTree(scale, variant);
      built.group.position.set(tx, 0, tz);
      root.add(built.group);
      return built;
    });

  for (const [px, pz, ps] of [[-16, -15, 1.4], [-9, -16.5, 1.6], [11, -15.5, 1.5], [17, -14, 1.35], [22, -12, 1.45]]) {
    const pine = buildRidgePine(ps);
    pine.position.set(px, 0, pz);
    root.add(pine);
  }

  const lanternGlowMat = mat('#ffcf66', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.7 });
  for (const [lx, lz] of [[4.2, 0.5], [7.55, 2.3], [-4.8, -3.2]]) {
    put(root, cyl(0.055, 0.07, 1.55, 8), woodMat, lx, 0.77, lz);
    put(root, sph(0.13, 10, 10), lanternGlowMat, lx, 1.56, lz);
  }

  root.add(bin, anvilGroup, signGroup, well, scarecrow);
  enableShadows(root, true, true);
  return { root, signGroup, lanternGlowMat, seasonTrees, beeOrbiters, honeyDrop };
}

function buildValleyTree(scale, variant) {
  const tree = new THREE.Group();
  const barkMat = mat('#6b4326', 0.86);
  put(tree, cyl(0.15, 0.27, 1.65, 8), barkMat, 0, 0.82, 0);
  put(tree, cyl(0.08, 0.12, 0.85, 6), barkMat, 0.28, 1.42, 0.08, 0, 0, -0.68);
  const canopyMats = [mat('#63ad4b', 0.76), mat('#7ac259', 0.74), mat('#f4a6b8', 0.72)];
  for (const [x, y, z, r, mIdx] of [[0, 2.02, 0, 0.86, 0], [-0.52, 1.92, 0.22, 0.62, 1], [0.54, 1.96, -0.18, 0.64, 2], [0.12, 2.48, 0.26, 0.6, 1], [-0.24, 2.38, -0.3, 0.56, 0], [0.42, 2.34, 0.18, 0.5, 2]]) {
    put(tree, new THREE.IcosahedronGeometry(r, 1), canopyMats[(mIdx + variant) % 3], x, y, z).scale.set(1.08, 0.88, 1.05);
  }
  tree.scale.setScalar(scale);
  return { group: tree, canopyMats, variant };
}

function buildRidgePine(scale) {
  const pine = new THREE.Group();
  put(pine, cyl(0.14, 0.24, 1.35, 6), mat('#593822', 0.88), 0, 0.68, 0);
  for (const [y, r, h, c, rot] of [[1.3, 1.15, 0.95, '#33683b', 0], [1.9, 1.0, 0.88, '#3f7b44', 0.4], [2.45, 0.82, 0.8, '#4c8e4f', 0.8], [2.95, 0.64, 0.7, '#5ca15a', 1.2], [3.42, 0.42, 0.6, '#70b363', 0.2]]) {
    put(pine, cone(r, h, 7), mat(c, 0.78), 0, y, 0, 0, rot, 0);
  }
  pine.scale.setScalar(scale);
  return pine;
}

export function buildBrassSprinkler() {
  const root = new THREE.Group();
  const brass = mat('#e3aa3f', 0.28, 0.82), copper = mat('#b3642e', 0.35, 0.75);
  put(root, cyl(0.05, 0.065, 0.36, 8), copper, 0, 0.18, 0);
  put(root, cyl(0.11, 0.08, 0.08, 10), brass, 0, 0.35, 0);
  const spinner = new THREE.Group();
  spinner.position.y = 0.42;
  put(spinner, box(0.36, 0.045, 0.055), brass);
  put(spinner, sph(0.06, 8, 8), mat('#80ecff', 0.2, 0.2, { emissive: '#4cd6ff', emissiveIntensity: 0.4 }), 0, 0.04, 0);
  root.add(spinner);
  enableShadows(root, true, true);
  return { root, spinner };
}
