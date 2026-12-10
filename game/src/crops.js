/**
 * Original crop catalog, seasonal rules, and 4-stage visual growth progression.
 */

export const CROPS = {
  turnip: {
    id: 'turnip',
    name: 'Sun-Turnip',
    seedName: 'Turnip Seeds',
    seasons: ['Spring', 'Autumn'],
    daysToGrow: 1,
    regrowDays: 0,
    seedCost: 25,
    sellPrice: 65,
    yieldCount: 1,
    accentColor: '#e85f7e',
    leafColor: '#56a648',
    summary: 'Crisp 1-day starter root that turns quick gold.',
  },
  wheat: {
    id: 'wheat',
    name: 'Golden Wheat',
    seedName: 'Wheat Seeds',
    seasons: ['Spring', 'Summer', 'Autumn'],
    daysToGrow: 2,
    regrowDays: 0,
    seedCost: 40,
    sellPrice: 115,
    yieldCount: 2,
    accentColor: '#f2b830',
    leafColor: '#7fb547',
    summary: 'Hardy all-season sheaves yielding double bundles.',
  },
  tomato: {
    id: 'tomato',
    name: 'Ember Tomato',
    seedName: 'Tomato Seeds',
    seasons: ['Spring', 'Summer'],
    daysToGrow: 3,
    regrowDays: 2,
    seedCost: 75,
    sellPrice: 110,
    yieldCount: 2,
    accentColor: '#df3f32',
    leafColor: '#48933d',
    summary: 'Climbing wooden trellis that regrows fruit every 2 days.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Honey Pumpkin',
    seedName: 'Pumpkin Seeds',
    seasons: ['Summer', 'Autumn'],
    daysToGrow: 4,
    regrowDays: 0,
    seedCost: 110,
    sellPrice: 310,
    yieldCount: 1,
    accentColor: '#ef7b1d',
    leafColor: '#4c8e40',
    summary: 'Prized ribbed autumn gourd with top market value.',
  },
  melon: {
    id: 'melon',
    name: 'Star-Melon',
    seedName: 'Melon Seeds',
    seasons: ['Summer'],
    daysToGrow: 3,
    regrowDays: 0,
    seedCost: 95,
    sellPrice: 270,
    yieldCount: 1,
    accentColor: '#4bbd78',
    leafColor: '#4fa153',
    summary: 'Summer terrace specialty striped with jade and gold.',
  },
  berry: {
    id: 'berry',
    name: 'Frost-Berry',
    seedName: 'Berry Seeds',
    seasons: ['Autumn'],
    daysToGrow: 3,
    regrowDays: 2,
    seedCost: 120,
    sellPrice: 155,
    yieldCount: 2,
    accentColor: '#4f62c9',
    leafColor: '#69994a',
    summary: 'Indigo-and-gold autumn bushes bearing twice-daily berries.',
  },
};

export const CROP_ORDER = ['turnip', 'wheat', 'tomato', 'pumpkin', 'melon', 'berry'];

export function getCropSpec(cropId) {
  return CROPS[cropId] ?? null;
}

export function isCropInSeason(cropId, seasonName) {
  const spec = getCropSpec(cropId);
  return spec ? spec.seasons.includes(seasonName) : false;
}

/**
 * Returns 0 (seed mounds), 1 (twin sprouts), 2 (leafy mid-growth), or 3 (ripe harvest).
 */
export function computeCropStage(cropId, daysGrown) {
  const spec = getCropSpec(cropId);
  if (!spec) return 0;
  if (daysGrown >= spec.daysToGrow) return 3;
  const ratio = daysGrown / Math.max(1, spec.daysToGrow);
  if (daysGrown <= 0) return 0;
  if (ratio < 0.5) return 1;
  return 2;
}

export function isPlotReadyToHarvest(plot) {
  if (!plot || !plot.cropId) return false;
  const spec = getCropSpec(plot.cropId);
  return spec ? plot.daysGrown >= spec.daysToGrow : false;
}
