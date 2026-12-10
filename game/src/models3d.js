/**
 * Articulated 3D character, 4-stage crops, buildings, watermill, and animal models.
 */

import * as THREE from 'three';

function mat(color, roughness = 0.72, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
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

  // Frost-Berry: lush indigo-and-gold autumn bush
  const bushMat = mat('#5c9642', 0.68);
  const goldLeafMat = mat('#e5a83b', 0.62);
  const berryMat = mat('#4e64e6', 0.22, 0.12, { emissive: '#283696', emissiveIntensity: 0.25 });
  for (let i = 0; i < 4; i++) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), i === 3 ? goldLeafMat : bushMat);
    sphere.scale.set(1.1, 0.88, 1.1);
    sphere.position.set((i % 2 === 0 ? -0.19 : 0.19), 0.28 + (i > 1 ? 0.22 : 0), (i < 2 ? -0.15 : 0.15));
    group.add(sphere);
  }
  const berryCoords = [
    [-0.31, 0.48, 0.22],
    [0.26, 0.58, 0.2],
    [0.02, 0.72, -0.1],
    [-0.2, 0.36, -0.28],
    [0.28, 0.4, -0.22],
    [0.05, 0.45, 0.31],
  ];
  for (const [bx, by, bz] of berryCoords) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), berryMat);
    berry.position.set(bx, by, bz);
    group.add(berry);
  }
}

export function buildFarmhouseCottage(textures) {
  const cottage = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const plasterMat = mat('#f5ebd5', 0.8);
  const beamMat = mat('#5c3921', 0.78);
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 });
  const windowGlowMat = mat('#ffcf6e', 0.3, 0.0, { emissive: '#ffab38', emissiveIntensity: 0.85 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 3.6), stoneMat);
  foundation.position.y = 0.22;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.25, 3.3), plasterMat);
  walls.position.y = 1.55;

  // Exposed half-timber beams
  for (const cx of [-2.02, 0, 2.02]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 3.38), beamMat);
    pillar.position.set(cx, 1.55, 0);
    cottage.add(pillar);
  }

  // Pitched gable roof
  const roofPrism = new THREE.Mesh(new THREE.ConeGeometry(3.25, 1.85, 4), roofMat);
  roofPrism.rotation.y = Math.PI * 0.25;
  roofPrism.scale.set(1.18, 1.0, 0.96);
  roofPrism.position.y = 3.55;

  // Stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.4, 0.65), stoneMat);
  chimney.position.set(-1.35, 3.5, -0.8);

  // Porch & Door & Lantern
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 1.25), mat('#8a5934', 0.8));
  porchDeck.position.set(0.35, 0.14, 2.15);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.35), roofMat);
  porchRoof.position.set(0.35, 2.05, 2.15);
  porchRoof.rotation.x = 0.24;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.48, 0.12), mat('#6b4126', 0.72));
  door.position.set(0.35, 1.18, 1.66);

  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.12), windowGlowMat);
  winL.position.set(-1.08, 1.52, 1.66);
  const winR = winL.clone();
  winR.position.set(1.42, 1.52, 1.66);
  const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.8), windowGlowMat);
  winSide.position.set(2.06, 1.58, 0.1);

  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), windowGlowMat);
  lanternBulb.position.set(1.1, 1.68, 2.68);
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.78, 8), beamMat);
  lanternPost.position.set(1.1, 1.0, 2.68);

  // Flower box
  const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.26), beamMat);
  flowerBox.position.set(-1.08, 1.04, 1.76);
  for (let i = 0; i < 4; i++) {
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mat(i % 2 === 0 ? '#e85b48' : '#f7cd52', 0.6));
    bloom.position.set(-1.32 + i * 0.16, 1.2, 1.78);
    cottage.add(bloom);
  }

  cottage.add(foundation, walls, roofPrism, chimney, porchDeck, porchRoof, door, winL, winR, winSide, lanternBulb, lanternPost, flowerBox);
  enableShadows(cottage, true, true);
  return { group: cottage, windowMat: windowGlowMat, chimneyTop: new THREE.Vector3(-1.35, 4.8, -0.8) };
}

export function buildWatermillAndBrook(textures) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.72 });

  // Brook water channel running N-S at x = 5.85
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.waterBump,
    color: '#48b8cc',
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const brook = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 22), waterMat);
  brook.position.set(5.85, -0.06, 0.2);
  brook.receiveShadow = true;
  group.add(brook);

  // Riverbank pebbles
  const pebbleMat = mat('#948b7c', 0.82);
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1.42 : 1.42;
    const z = -9 + i * 0.82;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.08, 0), pebbleMat);
    stone.scale.set(1.2, 0.6, 1.1);
    stone.position.set(5.85 + side, 0.04, z);
    group.add(stone);
  }

  // Arched wooden footbridge at z = 1.35
  const bridge = new THREE.Group();
  bridge.position.set(5.85, 0.28, 1.35);
  for (let i = -4; i <= 4; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1.85), woodMat);
    const archY = Math.cos((i / 4) * Math.PI * 0.5) * 0.26;
    plank.position.set(i * 0.44, archY, 0);
    plank.rotation.z = -(i / 4) * 0.14;
    bridge.add(plank);
  }
  for (const px of [-1.5, 0, 1.5]) {
    for (const pz of [-0.84, 0.84]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 8), woodMat);
      post.position.set(px, 0.42, pz);
      bridge.add(post);
    }
  }
  for (const rz of [-0.84, 0.84]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), woodMat);
    rail.position.set(0, 0.78, rz);
    bridge.add(rail);
  }
  group.add(bridge);

  // Watermill house at x = 4.65, z = -5.1
  const mill = new THREE.Group();
  mill.position.set(4.5, 0, -5.1);
  const millBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.25, 2.7), stoneMat);
  millBase.position.y = 0.62;
  const millUpper = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.45, 2.55), mat('#f2e6cf', 0.82));
  millUpper.position.y = 1.95;
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.55, 4), roofMat);
  millRoof.rotation.y = Math.PI * 0.25;
  millRoof.position.y = 3.4;
  const millWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.12),
    mat('#ffcf6e', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.75 }),
  );
  millWindow.position.set(0, 1.9, 1.3);
  mill.add(millBase, millUpper, millRoof, millWindow);

  // Rotating wooden paddle wheel dipping into brook on +X face
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.48, 1.02, 0);
  const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.08, 8, 20), woodMat);
  rimOuter.rotation.y = Math.PI * 0.5;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10), mat('#4b301b', 0.7));
  axle.rotation.z = Math.PI * 0.5;
  wheelPivot.add(rimOuter, axle);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 0.08), woodMat);
    spoke.rotation.x = angle;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.26), woodMat);
    paddle.position.set(0, Math.cos(angle) * 0.96, Math.sin(angle) * 0.96);
    paddle.rotation.x = angle;
    wheelPivot.add(spoke, paddle);
  }
  mill.add(wheelPivot);
  group.add(mill);

  enableShadows(group, true, true);
  brook.castShadow = false;
  return { group, wheelPivot, waterMat };
}

export function buildBarnAndPasture(textures) {
  const group = new THREE.Group();
  const barnMat = mat('#bf4d34', 0.76);
  const trimMat = mat('#f5ebd2', 0.8);
  const roofMat = mat('#5b3b28', 0.82);
  const fenceMat = mat('#8a5b36', 0.82);
  const hayMat = mat('#e7bd4b', 0.88);

  const barn = new THREE.Group();
  barn.position.set(-10.8, 0, 1.4);
  barn.rotation.y = Math.PI * 0.45;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.2, 2.7), barnMat);
  body.position.y = 1.1;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.45, 4), roofMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.18, 1, 1.0);
  roof.position.y = 2.9;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.14), trimMat);
  doorFrame.position.set(0, 0.74, 1.35);
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.28, 0.18), mat('#613a21', 0.8));
  doorInner.position.set(0, 0.7, 1.35);
  barn.add(body, roof, doorFrame, doorInner);
  group.add(barn);

  // Hay bales & trough
  for (const [hx, hy, hz] of [[-9.6, 0.3, -0.35], [-9.1, 0.3, -0.4], [-9.35, 0.76, -0.38]]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 12), hayMat);
    bale.rotation.z = Math.PI * 0.5;
    bale.position.set(hx, hy, hz);
    group.add(bale);
  }
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.36, 0.52), fenceMat);
  trough.position.set(-8.15, 0.18, 0.65);
  const troughWater = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.38), mat('#4cb7cd', 0.2));
  troughWater.position.set(-8.15, 0.34, 0.65);
  group.add(trough, troughWater);

  // Split-rail pasture fence around [-11.4..-7.45] x [0.0..6.15]
  const railSpans = [
    [-11.35, 0.0, -7.5, 0.0],
    [-11.35, 6.15, -7.5, 6.15],
    [-7.5, 0.0, -7.5, 2.3],
    [-7.5, 3.6, -7.5, 6.15],
    [-11.35, 0.0, -11.35, 6.15],
  ];
  for (const [x1, z1, x2, z2] of railSpans) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const span = new THREE.Group();
    span.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    span.rotation.y = angle;
    for (const h of [0.34, 0.64]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), fenceMat);
      rail.position.y = h;
      span.add(rail);
    }
    const posts = Math.max(2, Math.round(len / 1.4));
    for (let i = 0; i <= posts; i++) {
      const pz = -len * 0.5 + (i / posts) * len;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 6), fenceMat);
      post.position.set(0, 0.42, pz);
      span.add(post);
    }
    group.add(span);
  }

  enableShadows(group, true, true);
  return group;
}

export function buildAnimalMesh(type) {
  const root = new THREE.Group();

  if (type === 'hen') {
    const featherMat = mat('#e8a33e', 0.72);
    const wingMat = mat('#d1872a', 0.75);
    const combMat = mat('#df3b2f', 0.55);
    const beakMat = mat('#f5c036', 0.5);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), featherMat);
    body.scale.set(0.9, 0.9, 1.2);
    body.position.y = 0.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), featherMat);
    head.position.set(0, 0.46, 0.18);
    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), combMat);
    comb.scale.set(0.6, 1.2, 1.1);
    comb.position.set(0, 0.57, 0.19);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 6), beakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.45, 0.31);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), wingMat);
    tail.rotation.x = -0.65;
    tail.position.set(0, 0.38, -0.24);
    root.add(body, head, comb, beak, tail);

    // Floating product cue (golden egg)
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), mat('#fff6cf', 0.35, 0.05, { emissive: '#ffd566', emissiveIntensity: 0.35 }));
    badge.scale.set(0.85, 1.15, 0.85);
    badge.position.set(0, 0.82, 0);
    root.add(badge);
    root.userData.productBadge = badge;
  } else {
    const woolMat = mat('#fbf7ea', 0.92);
    const faceMat = mat('#40352e', 0.78);

    const puffs = [
      [0, 0.45, 0, 0.34],
      [-0.14, 0.48, 0.12, 0.24],
      [0.14, 0.48, 0.12, 0.24],
      [0, 0.52, -0.15, 0.26],
      [0, 0.62, 0.02, 0.23],
    ];
    for (const [x, y, z, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), woolMat);
      puff.position.set(x, y, z);
      root.add(puff);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), faceMat);
    head.scale.set(0.88, 0.95, 1.15);
    head.position.set(0, 0.54, 0.36);
    for (const sx of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), faceMat);
      ear.scale.set(1.4, 0.6, 0.7);
      ear.position.set(sx, 0.56, 0.32);
      root.add(ear);
    }
    for (const [lx, lz] of [[-0.15, 0.16], [0.15, 0.16], [-0.15, -0.16], [0.15, -0.16]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 6), faceMat);
      leg.position.set(lx, 0.13, lz);
      root.add(leg);
    }
    root.add(head);

    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat('#fffaf0', 0.7, 0, { emissive: '#ffe49e', emissiveIntensity: 0.3 }));
    badge.position.set(0, 1.05, 0);
    root.add(badge);
    root.userData.productBadge = badge;
  }

  enableShadows(root, true, true);
  return root;
}

export function buildPropsCollection(textures) {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
  const ironMat = mat('#474d56', 0.42, 0.82);

  // Shipping Bin
  const bin = new THREE.Group();
  bin.position.set(-3.1, 0, -4.4);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 0.92), woodMat);
  chest.position.y = 0.42;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.98), mat('#9d653c', 0.72));
  lid.position.set(0, 0.91, -0.04);
  lid.rotation.x = -0.18;
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.88, 0.96), ironMat);
  strapL.position.set(-0.42, 0.45, 0);
  const strapR = strapL.clone();
  strapR.position.x = 0.42;
  bin.add(chest, lid, strapL, strapR);

  // Upgrade Anvil Bench
  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(-0.1, 0, -4.6);
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.56, 10), woodMat);
  stump.position.y = 0.28;
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.34), ironMat);
  anvilBase.position.y = 0.68;
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 8), ironMat);
  anvilHorn.rotation.z = -Math.PI * 0.5;
  anvilHorn.position.set(0.36, 0.72, 0);
  anvilGroup.add(stump, anvilBase, anvilHorn);

  // Rustic Terrace Signpost (shown when East Terrace locked)
  const signGroup = new THREE.Group();
  signGroup.position.set(9.8, 0.34, 0.6);
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.15, 8), woodMat);
  signPost.position.y = 0.57;
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.58, 0.1), mat('#c89c61', 0.8));
  signBoard.position.set(0, 0.96, 0.04);
  signGroup.add(signPost, signBoard);

  // Valley Trees & Lantern Posts (framing north and outer edges, leaving field & pasture clear)
  const treeCoords = [
    [-12.4, -7.8, 1.15, '#599d43'],
    [-12.2, -3.4, 0.95, '#6aaa4a'],
    [0.2, -8.3, 1.05, '#db913d'],
    [9.4, -7.2, 1.18, '#66a847'],
    [13.8, -4.5, 1.25, '#e39b3f'],
    [13.8, 5.4, 1.1, '#5d9f45'],
    [-12.0, 6.9, 1.05, '#72b14d'],
    [-13.5, 1.2, 0.96, '#d88c3a'],
  ];
  for (const [tx, tz, scale, tint] of treeCoords) {
    const tree = buildValleyTree(scale, tint);
    tree.position.set(tx, 0, tz);
    root.add(tree);
  }

  const lanternCoords = [
    [4.2, 0.5],
    [7.55, 2.3],
    [-4.8, -3.2],
  ];
  const lanternGlowMat = mat('#ffcf66', 0.35, 0, { emissive: '#ffaa33', emissiveIntensity: 0.7 });
  for (const [lx, lz] of lanternCoords) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.55, 8), woodMat);
    post.position.set(lx, 0.77, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), lanternGlowMat);
    bulb.position.set(lx, 1.56, lz);
    root.add(post, bulb);
  }

  root.add(bin, anvilGroup, signGroup);
  enableShadows(root, true, true);
  return { root, signGroup, lanternGlowMat };
}

function buildValleyTree(scale, leafColor) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.65, 8), mat('#6c4529', 0.85));
  trunk.position.y = 0.82;
  const canopyA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mat(leafColor, 0.78));
  canopyA.position.y = 2.05;
  const canopyB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), mat('#80b953', 0.75));
  canopyB.position.set(0.38, 2.42, 0.25);
  tree.add(trunk, canopyA, canopyB);
  tree.scale.setScalar(scale);
  return tree;
}
