/**
 * Barn animals (Golden Hens and Ivory Sheep), pasture wandering, and daily goods.
 */

import { PASTURE_BOUNDS } from './config.js';

export const ANIMAL_SPECS = {
  hen: {
    id: 'hen',
    name: 'Golden Hen',
    buyCost: 180,
    productId: 'eggs',
    productName: 'Fresh Eggs',
    productValue: 55,
    speed: 0.72,
    radius: 0.35,
  },
  sheep: {
    id: 'sheep',
    name: 'Ivory Sheep',
    buyCost: 340,
    productId: 'wool',
    productName: 'Ivory Wool',
    productValue: 135,
    speed: 0.45,
    radius: 0.58,
  },
};

export function createInitialAnimals(rng) {
  return [
    createAnimal('hen-1', 'hen', -8.8, 1.3, 0.8, rng),
    createAnimal('hen-2', 'hen', -8.2, 2.7, -0.5, rng),
    createAnimal('sheep-1', 'sheep', -9.8, 3.8, 0.4, rng),
    createAnimal('sheep-2', 'sheep', -8.9, 5.0, -1.1, rng),
  ];
}

export function createAnimal(id, type, x, z, yaw, rng) {
  return {
    id,
    type,
    x,
    z,
    yaw,
    targetX: x,
    targetZ: z,
    waitTimer: rng ? rng.range(0.5, 2.5) : 1.2,
    fedToday: false,
    hasProduct: type === 'hen',
    bobPhase: rng ? rng.range(0, Math.PI * 2) : 0,
    happyPulse: 0,
  };
}

export function tickAnimals(animals, dt, rng) {
  for (const animal of animals) {
    const spec = ANIMAL_SPECS[animal.type];
    animal.bobPhase += dt * (animal.type === 'hen' ? 4.8 : 2.6);
    if (animal.happyPulse > 0) {
      animal.happyPulse = Math.max(0, animal.happyPulse - dt);
    }

    const dx = animal.targetX - animal.x;
    const dz = animal.targetZ - animal.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.08) {
      const step = Math.min(dist, spec.speed * dt);
      animal.x += (dx / dist) * step;
      animal.z += (dz / dist) * step;
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - animal.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      animal.yaw += diff * Math.min(1, dt * 6);
    } else {
      animal.waitTimer -= dt;
      if (animal.waitTimer <= 0) {
        const pad = 0.7;
        animal.targetX = rng.range(PASTURE_BOUNDS.minX + pad, PASTURE_BOUNDS.maxX - pad);
        animal.targetZ = rng.range(PASTURE_BOUNDS.minZ + pad, PASTURE_BOUNDS.maxZ - pad);
        animal.waitTimer = rng.range(1.6, 4.4);
      }
    }
  }
}

export function tendAnimal(animal, inventory) {
  const spec = ANIMAL_SPECS[animal.type];
  let collected = null;
  let fedNow = false;

  if (animal.hasProduct) {
    animal.hasProduct = false;
    inventory.produce[spec.productId] = (inventory.produce[spec.productId] ?? 0) + 1;
    collected = { productId: spec.productId, name: spec.productName, count: 1 };
    animal.happyPulse = 1.1;
  }

  if (!animal.fedToday) {
    animal.fedToday = true;
    fedNow = true;
    animal.happyPulse = 1.1;
  }

  return { collected, fedNow };
}

export function advanceAnimalsNewDay(animals) {
  let produced = 0;
  for (const animal of animals) {
    if (animal.fedToday) {
      animal.hasProduct = true;
      produced += 1;
    }
    animal.fedToday = false;
  }
  return produced;
}
