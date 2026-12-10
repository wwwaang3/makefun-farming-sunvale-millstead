/**
 * Articulated 3D character, 4-stage crops, buildings, watermill, and animal models.
 */

import * as THREE from 'three';

function mat(color, roughness = 0.72, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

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

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.56, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.56, 0);

  for (const legPivot of [leftLegPivot, rightLegPivot]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.42, 10), overallMat);
    leg.position.y = -0.21;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.25), bootMat);
    boot.position.set(0, -0.46, 0.04);
    legPivot.add(leg, boot);
    bodyGroup.add(legPivot);
  }

  // Torso & overalls
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.56, 12), overallMat);
  torso.position.y = 0.86;
  const shirtBib = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.34), shirtMat);
  shirtBib.position.set(0, 1.02, -0.02);
  const brassButtonL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat('#f2c24b', 0.35, 0.7));
  brassButtonL.position.set(-0.11, 0.99, 0.17);
  const brassButtonR = brassButtonL.clone();
  brassButtonR.position.x = 0.11;
  bodyGroup.add(torso, shirtBib, brassButtonL, brassButtonR);

  // Head & woven straw sunhat
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.33, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.rotation.x = -0.2;
  const eyeMat = mat('#2b211a', 0.4);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  eyeL.position.set(-0.075, 0.02, 0.195);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.075;

  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.14, -0.02);
  hatGroup.rotation.x = -0.09;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.51, 0.045, 20), hatStrawMat);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 16), hatStrawMat);
  crown.position.y = 0.1;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.262, 0.05, 16), hatBandMat);
  ribbon.position.y = 0.045;
  hatGroup.add(brim, crown, ribbon);

  headGroup.add(head, hair, eyeL, eyeR, hatGroup);
  bodyGroup.add(headGroup);

  // Arms & Tool Mount
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.31, 1.08, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.42, 10), shirtMat);
  leftSleeve.position.y = -0.18;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat);
  leftHand.position.y = -0.41;
  leftArmPivot.add(leftSleeve, leftHand);
  bodyGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.31, 1.08, 0);
  const rightSleeve = leftSleeve.clone();
  const rightHand = leftHand.clone();
  const toolMount = new THREE.Group();
  toolMount.position.set(0, -0.41, 0.06);
  rightArmPivot.add(rightSleeve, rightHand, toolMount);
  bodyGroup.add(rightArmPivot);

  const tools = buildToolMeshes();
  for (const toolObj of Object.values(tools)) {
    toolMount.add(toolObj);
  }

  enableShadows(root, true, true);
  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    toolMount,
    tools,
  };
}

function buildToolMeshes() {
  const oakMat = mat('#8a5832', 0.75);
  const steelMat = mat('#c7d0d8', 0.35, 0.78);
  const brassMat = mat('#e3aa3f', 0.3, 0.75);
  const glowSlashMat = new THREE.MeshBasicMaterial({
    color: '#ffe57a',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const waterArcMat = new THREE.MeshBasicMaterial({
    color: '#62e5ff',
    transparent: true,
    opacity: 0.85,
  });

  // Hoe
  const hoe = new THREE.Group();
  const hoeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 1.18, 8), oakMat);
  hoeHandle.rotation.x = Math.PI * 0.42;
  hoeHandle.position.set(0, 0.04, 0.44);
  const hoeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.24), steelMat);
  hoeBlade.position.set(0, -0.06, 0.97);
  hoeBlade.rotation.x = 0.45;
  hoe.add(hoeHandle, hoeBlade);

  // Watering Can
  const can = new THREE.Group();
  can.scale.setScalar(1.22);
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 12), brassMat);
  canBody.position.set(0, -0.08, 0.14);
  const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.34, 8), brassMat);
  canSpout.position.set(0, -0.03, 0.34);
  canSpout.rotation.x = 0.85;
  const canRose = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.038, 0.05, 10), mat('#f2cf68', 0.28, 0.8));
  canRose.position.set(0, 0.07, 0.47);
  canRose.rotation.x = 0.85;
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 12, Math.PI), brassMat);
  canHandle.position.set(0, 0.04, 0.09);
  canHandle.rotation.y = Math.PI * 0.5;
  const waterStream = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.044 - i * 0.002, 8, 8), waterArcMat);
    drop.position.set((i % 2 === 0 ? -1 : 1) * 0.045, -0.06 - i * 0.08, 0.54 + i * 0.1);
    waterStream.add(drop);
  }
  waterStream.visible = false;
  can.add(canBody, canSpout, canRose, canHandle, waterStream);
  can.userData.waterStream = waterStream;

  // Scythe
  const scythe = new THREE.Group();
  scythe.scale.setScalar(1.16);
  const scytheHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 1.32, 8), oakMat);
  scytheHandle.rotation.x = Math.PI * 0.42;
  scytheHandle.position.set(0, 0.05, 0.5);
  const scytheBlade = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 6, 16, Math.PI * 0.6), steelMat);
  scytheBlade.rotation.x = Math.PI * 0.5;
  scytheBlade.rotation.z = -Math.PI * 0.22;
  scytheBlade.position.set(-0.22, -0.02, 1.06);
  const slashArc = new THREE.Mesh(new THREE.RingGeometry(0.58, 1.08, 22, 1, -0.95, 2.1), glowSlashMat);
  slashArc.rotation.x = -Math.PI * 0.5;
  slashArc.position.set(0, -0.04, 0.65);
  slashArc.visible = false;
  scythe.add(scytheHandle, scytheBlade, slashArc);
  scythe.userData.slashArc = slashArc;

  // Seed Pouch
  const seed = new THREE.Group();
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), mat('#c89c62', 0.85));
  pouch.scale.set(1, 1.15, 0.9);
  pouch.position.set(0, -0.05, 0.14);
  const pouchNeck = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 8), mat('#5ea74e', 0.7));
  pouchNeck.position.set(0, 0.1, 0.14);
  pouchNeck.rotation.x = Math.PI;
  seed.add(pouch, pouchNeck);

  // Feed Scoop
  const feed = new THREE.Group();
  const scoop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 10), oakMat);
  scoop.rotation.x = 1.1;
  scoop.position.set(0, -0.04, 0.18);
  const grain = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat('#f2c84b', 0.8));
  grain.position.set(0, -0.02, 0.24);
  feed.add(scoop, grain);

  return { hoe, can, scythe, seed, feed };
}

export function buildCropStageMesh(cropId, stage, withered, textures) {
  const group = new THREE.Group();

  if (withered) {
    const dryMat = mat('#7c6042', 0.92);
    for (let i = 0; i < 4; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.42, 6), dryMat);
      stalk.position.set((i - 1.5) * 0.2, 0.18, ((i % 2) - 0.5) * 0.2);
      stalk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.42;
      group.add(stalk);
    }
    return enableShadows(group, true, false);
  }

  // Stage 0: Seed mounds
  if (stage === 0) {
    const moundMat = mat('#51331d', 0.92);
    const seedTint = {
      turnip: '#f19eb3',
      wheat: '#f5cc62',
      tomato: '#eb6c5a',
      pumpkin: '#f49942',
      melon: '#78d993',
      berry: '#7b8fe8',
    }[cropId] ?? '#e8d080';
    const seedMat = mat(seedTint, 0.55);

    const offsets = [
      [-0.32, -0.32],
      [0.32, -0.32],
      [-0.32, 0.32],
      [0.32, 0.32],
    ];
    for (const [ox, oz] of offsets) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), moundMat);
      mound.position.set(ox, 0, oz);
      const kernel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), seedMat);
      kernel.position.set(ox, 0.13, oz);
      group.add(mound, kernel);
    }
    return enableShadows(group, true, false);
  }

  // Stage 1: Fresh vivid twin sprouts
  if (stage === 1) {
    const sproutMat = mat('#6fd056', 0.65);
    const stemMat = mat('#4fa13d', 0.72);
    const offsets = [
      [-0.32, -0.28],
      [0.32, -0.28],
      [-0.3, 0.3],
      [0.3, 0.3],
    ];
    for (const [ox, oz] of offsets) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.24, 6), stemMat);
      stem.position.set(ox, 0.12, oz);
      const leafL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), sproutMat);
      leafL.scale.set(1.4, 0.38, 0.72);
      leafL.position.set(ox - 0.08, 0.25, oz);
      leafL.rotation.z = 0.42;
      const leafR = leafL.clone();
      leafR.position.set(ox + 0.08, 0.25, oz);
      leafR.rotation.z = -0.42;
      group.add(stem, leafL, leafR);
    }
    return enableShadows(group, true, false);
  }

  // Stage 2: Leafy mid-growth per crop
  if (stage === 2) {
    buildMidGrowthModel(group, cropId);
    return enableShadows(group, true, false);
  }

  // Stage 3: Lush ripe harvest + subtle golden shimmer ring
  buildRipeCropModel(group, cropId, textures);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.68, 24),
    new THREE.MeshBasicMaterial({ color: '#ffe57a', transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
  );
  halo.rotation.x = -Math.PI * 0.5;
  halo.position.y = 0.03;
  halo.userData.isHarvestHalo = true;
  group.add(halo);
  return enableShadows(group, true, false);
}

function buildMidGrowthModel(group, cropId) {
  const leafMat = mat('#4ba040', 0.68);
  const lightLeafMat = mat('#66bc52', 0.66);

  if (cropId === 'wheat') {
    const stalkMat = mat('#94b84a', 0.7);
    for (let i = 0; i < 9; i++) {
      const gx = ((i % 3) - 1) * 0.36;
      const gz = (Math.floor(i / 3) - 1) * 0.36;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.62, 6), stalkMat);
      blade.position.set(gx, 0.31, gz);
      group.add(blade);
    }
    return;
  }

  if (cropId === 'tomato') {
    const stakeMat = mat('#9c6e42', 0.8);
    for (const sx of [-0.36, 0.36]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.88, 6), stakeMat);
      stake.position.set(sx, 0.44, 0);
      group.add(stake);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 6), stakeMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, 0.66, 0);
    group.add(bar);
    for (let i = 0; i < 6; i++) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), i % 2 === 0 ? leafMat : lightLeafMat);
      bush.position.set((i % 2 === 0 ? -0.22 : 0.22), 0.26 + Math.floor(i / 2) * 0.18, (i % 3 - 1) * 0.14);
      group.add(bush);
    }
    return;
  }

  const clusterPositions = [
    [-0.3, -0.25],
    [0.3, -0.25],
    [-0.28, 0.28],
    [0.28, 0.28],
  ];
  for (const [cx, cz] of clusterPositions) {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), leafMat);
    crown.scale.set(1.1, 0.72, 1.1);
    crown.position.set(cx, 0.22, cz);
    const topLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), lightLeafMat);
    topLeaf.position.set(cx, 0.38, cz);
    group.add(crown, topLeaf);
  }
}

function buildRipeCropModel(group, cropId, textures) {
  if (cropId === 'turnip') {
    const bulbMat = mat('#e7567c', 0.46);
    const tipMat = mat('#f5eedc', 0.6);
    const plumeMat = mat('#4da342', 0.65);
    const spots = [
      [-0.32, -0.26],
      [0.3, -0.22],
      [0.0, 0.3],
    ];
    for (const [px, pz] of spots) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), bulbMat);
      bulb.scale.set(1, 0.88, 1);
      bulb.position.set(px, 0.15, pz);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), tipMat);
      belly.position.set(px, 0.08, pz);
      group.add(bulb, belly);
      for (let k = 0; k < 3; k++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), plumeMat);
        frond.position.set(px + (k - 1) * 0.08, 0.42, pz);
        frond.rotation.z = (k - 1) * -0.35;
        group.add(frond);
      }
    }
    return;
  }

  if (cropId === 'wheat') {
    const strawMat = mat('#e5b43c', 0.62);
    const grainMat = mat('#ffcf4a', 0.52);
    for (let i = 0; i < 9; i++) {
      const wx = ((i % 3) - 1) * 0.38;
      const wz = (Math.floor(i / 3) - 1) * 0.38;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.72, 6), strawMat);
      stalk.position.set(wx, 0.36, wz);
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), grainMat);
      head.position.set(wx + 0.03, 0.78, wz);
      head.rotation.z = -0.15;
      group.add(stalk, head);
    }
    return;
  }

  if (cropId === 'tomato') {
    const stakeMat = mat('#916138', 0.8);
    const vineMat = mat('#408c38', 0.68);
    const tomatoMat = mat('#e53629', 0.28, 0.05);
    for (const sx of [-0.42, 0.42]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 1.06, 6), stakeMat);
      post.position.set(sx, 0.53, 0);
      group.add(post);
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.02, 6), stakeMat);
    cross.rotation.z = Math.PI * 0.5;
    cross.position.set(0, 0.86, 0);
    group.add(cross);

    for (let i = 0; i < 5; i++) {
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), vineMat);
      foliage.position.set((i - 2) * 0.19, 0.42 + (i % 2) * 0.2, (i % 2 === 0 ? 0.08 : -0.08));
      group.add(foliage);
    }
    const berries = [
      [-0.28, 0.62, 0.24],
      [0.05, 0.74, 0.22],
      [0.32, 0.54, 0.23],
      [-0.14, 0.34, 0.25],
      [0.24, 0.32, -0.21],
      [-0.24, 0.56, -0.22],
    ];
    for (const [bx, by, bz] of berries) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), tomatoMat);
      fruit.position.set(bx, by, bz);
      group.add(fruit);
    }
    return;
  }

  if (cropId === 'pumpkin') {
    const gourdMat = mat('#f27a1d', 0.46);
    const leafMat = mat('#4b8f3c', 0.72);
    const stemMat = mat('#4e6e2b', 0.8);
    const pumpkins = [
      { x: -0.24, z: -0.15, r: 0.33 },
      { x: 0.27, z: 0.24, r: 0.27 },
    ];
    for (const p of pumpkins) {
      const gourd = new THREE.Mesh(new THREE.SphereGeometry(p.r, 12, 10), gourdMat);
      gourd.scale.set(1.15, 0.78, 1.15);
      gourd.position.set(p.x, p.r * 0.72, p.z);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.16, 6), stemMat);
      stem.position.set(p.x, p.r * 1.44, p.z);
      stem.rotation.z = 0.25;
      group.add(gourd, stem);
    }
    for (const [lx, lz] of [[-0.4, 0.34], [0.36, -0.35]]) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), leafMat);
      leaf.scale.set(1.2, 0.45, 1.2);
      leaf.position.set(lx, 0.12, lz);
      group.add(leaf);
    }
    return;
  }

  if (cropId === 'melon') {
    const melonMat = new THREE.MeshStandardMaterial({
      map: textures?.melon ?? null,
      color: '#ffffff',
      roughness: 0.42,
    });
    const leafMat = mat('#4aa350', 0.7);
    const melons = [
      { x: -0.24, z: 0.14, r: 0.29 },
      { x: 0.26, z: -0.22, r: 0.24 },
    ];
    for (const m of melons) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(m.r, 14, 10), melonMat);
      fruit.scale.set(1.18, 0.92, 0.95);
      fruit.position.set(m.x, m.r * 0.84, m.z);
      group.add(fruit);
    }
    for (const [lx, lz] of [[-0.36, -0.34], [0.36, 0.34]]) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), leafMat);
      leaf.scale.set(1.2, 0.42, 1.2);
      leaf.position.set(lx, 0.1, lz);
      group.add(leaf);
    }
    return;
  }

  // Frost-Berry: dark-teal leafy bush dotted with sapphire-blue frost berries & crystal sparkles
  const darkTealMat = mat('#24635d', 0.65);
  const frostLeafMat = mat('#368776', 0.62);
  const aquaTipMat = mat('#72c6b6', 0.52);
  const berryMat = mat('#2a66f2', 0.16, 0.18, { emissive: '#1e4bd6', emissiveIntensity: 0.45 });
  const crystalMat = mat('#b8f1ff', 0.15, 0.3, { emissive: '#7ae0ff', emissiveIntensity: 0.4 });
  const lobes = [
    [-0.22, 0.28, -0.14, 0.27, darkTealMat],
    [0.22, 0.28, 0.14, 0.27, darkTealMat],
    [-0.14, 0.36, 0.2, 0.24, frostLeafMat],
    [0.18, 0.38, -0.18, 0.24, frostLeafMat],
    [0.0, 0.5, 0.0, 0.26, aquaTipMat],
  ];
  for (const [lx, ly, lz, lr, lm] of lobes) {
    const lobe = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 1), lm);
    lobe.scale.set(1.12, 0.86, 1.12);
    lobe.position.set(lx, ly, lz);
    group.add(lobe);
  }
  const berryCoords = [
    [-0.31, 0.44, 0.22],
    [0.29, 0.5, 0.2],
    [0.04, 0.68, -0.06],
    [-0.24, 0.36, -0.26],
    [0.28, 0.38, -0.2],
    [0.04, 0.42, 0.32],
    [-0.08, 0.56, 0.18],
  ];
  for (const [bx, by, bz] of berryCoords) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.108, 10, 10), berryMat);
    berry.position.set(bx, by, bz);
    group.add(berry);
  }
  for (const [cx, cy, cz] of [[-0.14, 0.66, 0.08], [0.22, 0.62, -0.06], [0.0, 0.48, 0.28]]) {
    const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), crystalMat);
    pip.position.set(cx, cy, cz);
    group.add(pip);
  }
}

export function buildFarmhouseCottage(textures) {
  const cottage = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const plasterMat = mat('#f5ebd5', 0.8);
  const beamMat = mat('#5c3921', 0.78);
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 });
  const windowGlowMat = mat('#ffcf6e', 0.3, 0.0, { emissive: '#ffab38', emissiveIntensity: 0.85 });

  put(cottage, new THREE.BoxGeometry(4.4, 0.45, 3.6), stoneMat, 0, 0.22, 0);
  put(cottage, new THREE.BoxGeometry(4.1, 2.25, 3.3), plasterMat, 0, 1.55, 0);
  for (const cx of [-2.02, 0, 2.02]) put(cottage, new THREE.BoxGeometry(0.16, 2.3, 3.38), beamMat, cx, 1.55, 0);

  const roofPrism = put(cottage, new THREE.ConeGeometry(3.25, 1.85, 4), roofMat, 0, 3.55, 0, 0, Math.PI * 0.25, 0);
  roofPrism.scale.set(1.18, 1.0, 0.96);

  put(cottage, new THREE.BoxGeometry(0.65, 2.4, 0.65), stoneMat, -1.35, 3.5, -0.8);
  put(cottage, new THREE.BoxGeometry(2.1, 0.25, 1.25), mat('#8a5934', 0.8), 0.35, 0.14, 2.15);
  put(cottage, new THREE.BoxGeometry(2.2, 0.14, 1.35), roofMat, 0.35, 2.05, 2.15, 0.24, 0, 0);
  put(cottage, new THREE.BoxGeometry(0.82, 1.48, 0.12), mat('#6b4126', 0.72), 0.35, 1.18, 1.66);
  put(cottage, new THREE.BoxGeometry(0.75, 0.72, 0.12), windowGlowMat, -1.08, 1.52, 1.66);
  put(cottage, new THREE.BoxGeometry(0.75, 0.72, 0.12), windowGlowMat, 1.42, 1.52, 1.66);
  put(cottage, new THREE.BoxGeometry(0.12, 0.72, 0.8), windowGlowMat, 2.06, 1.58, 0.1);
  put(cottage, new THREE.SphereGeometry(0.13, 10, 10), windowGlowMat, 1.1, 1.68, 2.68);
  put(cottage, new THREE.CylinderGeometry(0.05, 0.06, 1.78, 8), beamMat, 1.1, 1.0, 2.68);
  put(cottage, new THREE.BoxGeometry(0.88, 0.22, 0.26), beamMat, -1.08, 1.04, 1.76);
  for (let i = 0; i < 4; i++) {
    put(cottage, new THREE.SphereGeometry(0.09, 6, 6), mat(i % 2 === 0 ? '#e85b48' : '#f7cd52', 0.6), -1.32 + i * 0.16, 1.2, 1.78);
  }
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
  const brook = put(group, new THREE.BoxGeometry(2.75, 0.16, 22), waterMat, 5.85, -0.06, 0.2);

  const pebbleMat = mat('#948b7c', 0.82);
  for (let i = 0; i < 24; i++) {
    const stone = put(group, new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.08, 0), pebbleMat, 5.85 + (i % 2 === 0 ? -1.42 : 1.42), 0.04, -9 + i * 0.82);
    stone.scale.set(1.2, 0.6, 1.1);
  }

  const reedMat = mat('#4e8f3d', 0.75);
  const cattailMat = mat('#663e22', 0.88);
  for (const [rx, rz] of [[4.55, -1.6], [4.62, 3.6], [7.15, -2.5], [7.1, 4.4]]) {
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.14;
      put(group, new THREE.CylinderGeometry(0.02, 0.028, 0.72 + k * 0.08, 5), reedMat, rx + ox, 0.34, rz + (k % 2) * 0.1);
      if (k !== 1) put(group, new THREE.CapsuleGeometry(0.042, 0.14, 4, 6), cattailMat, rx + ox, 0.68, rz + (k % 2) * 0.1);
    }
  }

  const padMat = mat('#4aa14b', 0.65);
  const lotusMat = mat('#ffe8ef', 0.5);
  for (const [lx, lz, bloom] of [[5.35, -0.5, true], [6.25, 3.2, false], [5.45, 4.6, true]]) {
    put(group, new THREE.CylinderGeometry(0.24, 0.24, 0.025, 12, 1, false, 0.25, Math.PI * 1.85), padMat, lx, 0.03, lz);
    if (bloom) {
      const fl = put(group, new THREE.SphereGeometry(0.085, 8, 6), lotusMat, lx, 0.07, lz);
      fl.scale.set(1.2, 0.65, 1.2);
    }
  }

  const foamRing = put(group, new THREE.RingGeometry(0.32, 0.64, 16), new THREE.MeshBasicMaterial({ color: '#ecfbff', transparent: true, opacity: 0.7 }), 5.98, 0.04, -5.1, -Math.PI * 0.5);

  const bridge = new THREE.Group();
  bridge.position.set(5.85, 0.28, 1.35);
  for (let i = -4; i <= 4; i++) {
    put(bridge, new THREE.BoxGeometry(0.42, 0.1, 1.85), woodMat, i * 0.44, Math.cos((i / 4) * Math.PI * 0.5) * 0.26, 0, 0, 0, -(i / 4) * 0.14);
  }
  for (const px of [-1.5, 0, 1.5]) {
    for (const pz of [-0.84, 0.84]) put(bridge, new THREE.CylinderGeometry(0.055, 0.06, 0.78, 8), woodMat, px, 0.42, pz);
  }
  for (const rz of [-0.84, 0.84]) put(bridge, new THREE.BoxGeometry(3.2, 0.08, 0.08), woodMat, 0, 0.78, rz);
  group.add(bridge);

  const mill = new THREE.Group();
  mill.position.set(4.5, 0, -5.1);
  put(mill, new THREE.BoxGeometry(2.7, 1.25, 2.7), stoneMat, 0, 0.62, 0);
  put(mill, new THREE.BoxGeometry(2.55, 1.45, 2.55), mat('#f2e6cf', 0.82), 0, 1.95, 0);
  put(mill, new THREE.ConeGeometry(2.25, 1.55, 4), roofMat, 0, 3.4, 0, 0, Math.PI * 0.25, 0);
  put(mill, new THREE.BoxGeometry(0.6, 0.6, 0.12), mat('#ffcf6e', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.75 }), 0, 1.9, 1.3);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.48, 1.02, 0);
  put(wheelPivot, new THREE.TorusGeometry(0.98, 0.08, 8, 20), woodMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
  put(wheelPivot, new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10), mat('#4b301b', 0.7), 0, 0, 0, 0, 0, Math.PI * 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    put(wheelPivot, new THREE.BoxGeometry(0.08, 1.95, 0.08), woodMat, 0, 0, 0, a, 0, 0);
    put(wheelPivot, new THREE.BoxGeometry(0.45, 0.08, 0.26), woodMat, 0, Math.cos(a) * 0.96, Math.sin(a) * 0.96, a, 0, 0);
  }
  mill.add(wheelPivot);
  group.add(mill);

  enableShadows(group, true, true);
  brook.castShadow = false;
  foamRing.castShadow = false;
  return { group, wheelPivot, waterMat, foamRing };
}

export function buildBarnAndPasture(textures) {
  const group = new THREE.Group();
  const trimMat = mat('#f5ebd2', 0.8);
  const fenceMat = mat('#8a5b36', 0.82);

  const barn = new THREE.Group();
  barn.position.set(-10.8, 0, 1.4);
  barn.rotation.y = Math.PI * 0.45;
  put(barn, new THREE.BoxGeometry(3.3, 2.2, 2.7), mat('#bf4d34', 0.76), 0, 1.1, 0);
  const roof = put(barn, new THREE.ConeGeometry(2.55, 1.45, 4), mat('#5b3b28', 0.82), 0, 2.9, 0, 0, Math.PI * 0.25, 0);
  roof.scale.set(1.18, 1, 1.0);
  put(barn, new THREE.BoxGeometry(1.15, 1.45, 0.14), trimMat, 0, 0.74, 1.35);
  put(barn, new THREE.BoxGeometry(0.95, 1.28, 0.18), mat('#613a21', 0.8), 0, 0.7, 1.35);
  group.add(barn);

  const silo = new THREE.Group();
  silo.position.set(-10.1, 0, -1.55);
  put(silo, new THREE.CylinderGeometry(0.76, 0.8, 2.75, 14), trimMat, 0, 1.38, 0);
  put(silo, new THREE.SphereGeometry(0.78, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mat('#c2683e', 0.55), 0, 2.75, 0);
  put(silo, new THREE.CylinderGeometry(0.79, 0.79, 0.09, 14), mat('#69452c', 0.7), 0, 1.65, 0);
  group.add(silo);

  const hayMat = mat('#e7bd4b', 0.88);
  for (const [hx, hy, hz] of [[-9.6, 0.3, -0.35], [-9.1, 0.3, -0.4], [-9.35, 0.76, -0.38]]) {
    put(group, new THREE.CylinderGeometry(0.32, 0.32, 0.56, 12), hayMat, hx, hy, hz, 0, 0, Math.PI * 0.5);
  }
  put(group, new THREE.BoxGeometry(1.25, 0.36, 0.52), fenceMat, -8.15, 0.18, 0.65);
  put(group, new THREE.BoxGeometry(1.1, 0.08, 0.38), mat('#4cb7cd', 0.2), -8.15, 0.34, 0.65);

  const railSpans = [
    [-11.35, 0.0, -7.5, 0.0],
    [-11.35, 6.15, -7.5, 6.15],
    [-7.5, 0.0, -7.5, 2.3],
    [-7.5, 3.6, -7.5, 6.15],
    [-11.35, 0.0, -11.35, 6.15],
  ];
  for (const [x1, z1, x2, z2] of railSpans) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const span = new THREE.Group();
    span.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    span.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    for (const h of [0.34, 0.64]) put(span, new THREE.BoxGeometry(0.08, 0.08, len), fenceMat, 0, h, 0);
    const posts = Math.max(2, Math.round(len / 1.4));
    for (let i = 0; i <= posts; i++) put(span, new THREE.CylinderGeometry(0.06, 0.07, 0.85, 6), fenceMat, 0, 0.42, -len * 0.5 + (i / posts) * len);
    group.add(span);
  }

  enableShadows(group, true, true);
  return group;
}

export function buildAnimalMesh(type) {
  const root = new THREE.Group();

  if (type === 'hen') {
    const featherMat = mat('#e8a33e', 0.72);
    const body = put(root, new THREE.SphereGeometry(0.24, 12, 10), featherMat, 0, 0.28, 0);
    body.scale.set(0.9, 0.9, 1.2);
    put(root, new THREE.SphereGeometry(0.13, 10, 10), featherMat, 0, 0.46, 0.18);
    const comb = put(root, new THREE.SphereGeometry(0.065, 8, 8), mat('#df3b2f', 0.55), 0, 0.57, 0.19);
    comb.scale.set(0.6, 1.2, 1.1);
    put(root, new THREE.ConeGeometry(0.045, 0.1, 6), mat('#f5c036', 0.5), 0, 0.45, 0.31, Math.PI * 0.5, 0, 0);
    put(root, new THREE.ConeGeometry(0.11, 0.22, 6), mat('#d1872a', 0.75), 0, 0.38, -0.24, -0.65, 0, 0);

    const badge = put(root, new THREE.SphereGeometry(0.095, 10, 10), mat('#fff6cf', 0.35, 0.05, { emissive: '#ffd566', emissiveIntensity: 0.35 }), 0, 0.82, 0);
    badge.scale.set(0.85, 1.15, 0.85);
    root.userData.productBadge = badge;
  } else {
    const woolMat = mat('#fbf7ea', 0.92);
    const faceMat = mat('#40352e', 0.78);
    for (const [x, y, z, r] of [[0, 0.45, 0, 0.34], [-0.14, 0.48, 0.12, 0.24], [0.14, 0.48, 0.12, 0.24], [0, 0.52, -0.15, 0.26], [0, 0.62, 0.02, 0.23]]) {
      put(root, new THREE.SphereGeometry(r, 10, 10), woolMat, x, y, z);
    }
    const head = put(root, new THREE.SphereGeometry(0.16, 10, 10), faceMat, 0, 0.54, 0.36);
    head.scale.set(0.88, 0.95, 1.15);
    for (const sx of [-0.14, 0.14]) {
      const ear = put(root, new THREE.SphereGeometry(0.06, 8, 8), faceMat, sx, 0.56, 0.32);
      ear.scale.set(1.4, 0.6, 0.7);
    }
    for (const [lx, lz] of [[-0.15, 0.16], [0.15, 0.16], [-0.15, -0.16], [0.15, -0.16]]) {
      put(root, new THREE.CylinderGeometry(0.05, 0.045, 0.26, 6), faceMat, lx, 0.13, lz);
    }
    root.userData.productBadge = put(root, new THREE.SphereGeometry(0.12, 10, 10), mat('#fffaf0', 0.7, 0, { emissive: '#ffe49e', emissiveIntensity: 0.3 }), 0, 1.05, 0);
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
  put(bin, new THREE.BoxGeometry(1.35, 0.85, 0.92), woodMat, 0, 0.42, 0);
  put(bin, new THREE.BoxGeometry(1.42, 0.16, 0.98), mat('#9d653c', 0.72), 0, 0.91, -0.04, -0.18, 0, 0);
  for (const sx of [-0.42, 0.42]) put(bin, new THREE.BoxGeometry(0.1, 0.88, 0.96), ironMat, sx, 0.45, 0);

  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(-0.1, 0, -4.6);
  put(anvilGroup, new THREE.CylinderGeometry(0.38, 0.44, 0.56, 10), woodMat, 0, 0.28, 0);
  put(anvilGroup, new THREE.BoxGeometry(0.62, 0.26, 0.34), ironMat, 0, 0.68, 0);
  put(anvilGroup, new THREE.ConeGeometry(0.14, 0.38, 8), ironMat, 0.36, 0.72, 0, 0, 0, -Math.PI * 0.5);

  const signGroup = new THREE.Group();
  signGroup.position.set(9.8, 0.34, 0.6);
  put(signGroup, new THREE.CylinderGeometry(0.06, 0.07, 1.15, 8), woodMat, 0, 0.57, 0);
  put(signGroup, new THREE.BoxGeometry(1.45, 0.58, 0.1), mat('#c89c61', 0.8), 0, 0.96, 0.04);

  const well = new THREE.Group();
  well.position.set(-4.35, 0, -6.1);
  put(well, new THREE.CylinderGeometry(0.56, 0.62, 0.62, 12), new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 }), 0, 0.31, 0);
  put(well, new THREE.CylinderGeometry(0.42, 0.42, 0.06, 10), mat('#3ca7bd', 0.2), 0, 0.58, 0);
  for (const px of [-0.42, 0.42]) put(well, new THREE.CylinderGeometry(0.04, 0.045, 1.1, 6), woodMat, px, 0.95, 0);
  put(well, new THREE.ConeGeometry(0.75, 0.52, 4), new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 }), 0, 1.68, 0, 0, Math.PI * 0.25, 0);

  const scarecrow = new THREE.Group();
  scarecrow.position.set(-7.15, 0, 4.75);
  scarecrow.rotation.y = 0.45;
  put(scarecrow, new THREE.CylinderGeometry(0.045, 0.055, 1.55, 6), woodMat, 0, 0.77, 0);
  put(scarecrow, new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), woodMat, 0, 1.15, 0, 0, 0, Math.PI * 0.5);
  put(scarecrow, new THREE.BoxGeometry(0.42, 0.52, 0.24), mat('#3a618f', 0.85), 0, 1.04, 0);
  put(scarecrow, new THREE.SphereGeometry(0.17, 10, 8), mat('#e3ba70', 0.85), 0, 1.44, 0);
  put(scarecrow, new THREE.ConeGeometry(0.32, 0.22, 10), mat('#d79c45', 0.82), 0, 1.62, 0, 0, 0, -0.15);

  for (const [fx, fz] of [[-5.6, -4.2], [-4.5, -4.2], [4.1, 2.35], [7.7, 0.3]]) {
    put(root, new THREE.BoxGeometry(0.78, 0.14, 0.34), woodMat, fx, 0.07, fz);
    for (let k = 0; k < 3; k++) {
      put(root, new THREE.SphereGeometry(0.095, 7, 7), mat(k === 1 ? '#f5cf4d' : '#e85f52', 0.6), fx + (k - 1) * 0.22, 0.19, fz);
    }
  }
  for (const [x1, x2] of [[-3.5, 2.5], [7.2, 12.6]]) {
    const len = x2 - x1;
    const span = new THREE.Group();
    span.position.set((x1 + x2) * 0.5, 0, -7.2);
    for (const h of [0.32, 0.58]) put(span, new THREE.BoxGeometry(len, 0.06, 0.06), woodMat, 0, h, 0);
    for (let i = 0; i <= 3; i++) put(span, new THREE.CylinderGeometry(0.05, 0.055, 0.78, 6), woodMat, -len * 0.5 + (i / 3) * len, 0.39, 0);
    root.add(span);
  }

  const treeCoords = [
    [-12.4, -7.8, 1.15, 0], [-12.2, -3.4, 0.96, 1], [0.4, -8.4, 1.08, 2], [9.4, -7.2, 1.18, 0],
    [13.8, -4.5, 1.24, 2], [13.8, 5.4, 1.08, 1], [-12.2, 6.8, 1.05, 0], [-13.5, 1.2, 0.95, 2],
  ];
  const seasonTrees = [];
  for (const [tx, tz, scale, variant] of treeCoords) {
    const built = buildValleyTree(scale, variant);
    built.group.position.set(tx, 0, tz);
    root.add(built.group);
    seasonTrees.push(built);
  }

  for (const [px, pz, ps] of [[-16, -15, 1.4], [-9, -16.5, 1.6], [11, -15.5, 1.5], [17, -14, 1.35], [22, -12, 1.45]]) {
    const pine = buildRidgePine(ps);
    pine.position.set(px, 0, pz);
    root.add(pine);
  }

  const lanternGlowMat = mat('#ffcf66', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.7 });
  for (const [lx, lz] of [[4.2, 0.5], [7.55, 2.3], [-4.8, -3.2]]) {
    put(root, new THREE.CylinderGeometry(0.055, 0.07, 1.55, 8), woodMat, lx, 0.77, lz);
    put(root, new THREE.SphereGeometry(0.13, 10, 10), lanternGlowMat, lx, 1.56, lz);
  }

  root.add(bin, anvilGroup, signGroup, well, scarecrow);
  enableShadows(root, true, true);
  return { root, signGroup, lanternGlowMat, seasonTrees };
}

function buildValleyTree(scale, variant) {
  const tree = new THREE.Group();
  const barkMat = mat('#6b4326', 0.86);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.27, 1.65, 8), barkMat);
  trunk.position.y = 0.82;
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 6), barkMat);
  branch.position.set(0.28, 1.42, 0.08);
  branch.rotation.z = -0.68;
  tree.add(trunk, branch);

  const canopyMats = [mat('#63ad4b', 0.76), mat('#7ac259', 0.74), mat('#f4a6b8', 0.72)];
  const puffs = [
    [0, 2.02, 0, 0.86, 0],
    [-0.52, 1.92, 0.22, 0.62, 1],
    [0.54, 1.96, -0.18, 0.64, 2],
    [0.12, 2.48, 0.26, 0.6, 1],
    [-0.24, 2.38, -0.3, 0.56, 0],
    [0.42, 2.34, 0.18, 0.5, 2],
  ];
  for (const [x, y, z, r, mIdx] of puffs) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), canopyMats[(mIdx + variant) % 3]);
    puff.scale.set(1.08, 0.88, 1.05);
    puff.position.set(x, y, z);
    tree.add(puff);
  }
  tree.scale.setScalar(scale);
  return { group: tree, canopyMats, variant };
}

function buildRidgePine(scale) {
  const pine = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.2, 6), mat('#593822', 0.88));
  trunk.position.y = 0.6;
  pine.add(trunk);
  const pineColors = ['#3d7743', '#49864d', '#589759'];
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i * 0.22, 1.45 - i * 0.15, 7), mat(pineColors[i], 0.82));
    cone.position.y = 1.5 + i * 0.82;
    pine.add(cone);
  }
  pine.scale.setScalar(scale);
  return pine;
}
