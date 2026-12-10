/**
 * Market pricing, Harvest Fair multipliers, seasonal weather calendar, and upgrades.
 */

import { DAYS_PER_SEASON, SEASONS, TOTAL_CALENDAR_DAYS } from './config.js';
import { ANIMAL_SPECS } from './animals.js';
import { CROPS, getCropSpec } from './crops.js';

export const PRODUCE_CATALOG = {
  turnip: { id: 'turnip', name: 'Sun-Turnip', basePrice: CROPS.turnip.sellPrice },
  wheat: { id: 'wheat', name: 'Golden Wheat', basePrice: CROPS.wheat.sellPrice },
  tomato: { id: 'tomato', name: 'Ember Tomato', basePrice: CROPS.tomato.sellPrice },
  pumpkin: { id: 'pumpkin', name: 'Honey Pumpkin', basePrice: CROPS.pumpkin.sellPrice },
  melon: { id: 'melon', name: 'Star-Melon', basePrice: CROPS.melon.sellPrice },
  berry: { id: 'berry', name: 'Frost-Berry', basePrice: CROPS.berry.sellPrice },
  eggs: { id: 'eggs', name: 'Fresh Eggs', basePrice: ANIMAL_SPECS.hen.productValue },
  wool: { id: 'wool', name: 'Ivory Wool', basePrice: ANIMAL_SPECS.sheep.productValue },
};

export const UPGRADE_CATALOG = [
  {
    id: 'copper_hoe',
    name: 'Copper Hoe',
    cost: 340,
    tier: 1,
    kind: 'tool',
    summary: 'Tills 2 adjacent tiles per swing and trims stamina cost.',
  },
  {
    id: 'brass_can',
    name: 'Brass Watering Can',
    cost: 460,
    tier: 1,
    kind: 'tool',
    summary: 'Arcs water across 3 tiles per pour with light stamina use.',
  },
  {
    id: 'silver_scythe',
    name: 'Silver Scythe',
    cost: 650,
    tier: 2,
    kind: 'tool',
    summary: 'Reaps 3 tiles at once and adds +20% artisan harvest value.',
  },
  {
    id: 'east_terrace',
    name: 'East Terrace Deed',
    cost: 900,
    tier: 2,
    kind: 'land',
    summary: 'Unlocks 12 fertile orchard terrace plots across the brook bridge.',
  },
  {
    id: 'extra_hen',
    name: 'Golden Hen Pair',
    cost: 360,
    tier: 1,
    kind: 'animal',
    summary: 'Adds 2 Golden Hens to the fenced pasture for daily eggs.',
  },
  {
    id: 'extra_sheep',
    name: 'Ivory Sheep',
    cost: 420,
    tier: 2,
    kind: 'animal',
    summary: 'Adds a woolly Ivory Sheep to the paddock for fine fleece.',
  },
];

export function buildSeasonCalendar(rng) {
  const days = [];
  const fairFocusBySeason = ['wheat', 'melon', 'pumpkin'];
  for (let i = 0; i < TOTAL_CALENDAR_DAYS; i++) {
    const seasonIndex = Math.floor(i / DAYS_PER_SEASON);
    const dayInSeason = (i % DAYS_PER_SEASON) + 1;
    const isFair = dayInSeason === 6;
    const isRainy = !isFair && dayInSeason !== 1 && rng.chance(0.28);
    days.push({
      totalDay: i + 1,
      season: SEASONS[seasonIndex],
      seasonIndex,
      dayInSeason,
      weather: isRainy ? 'Rainy' : 'Sunny',
      isFair,
      fairCropId: fairFocusBySeason[seasonIndex],
    });
  }
  return days;
}

export function getDayForecast(calendar, totalDay) {
  const index = Math.max(0, Math.min(calendar.length - 1, totalDay - 1));
  return calendar[index];
}

export function getProducePrice(produceId, dayInfo, upgrades) {
  const item = PRODUCE_CATALOG[produceId];
  if (!item) return 0;
  let price = item.basePrice;
  if (dayInfo?.isFair && dayInfo.fairCropId === produceId) {
    price = Math.round(price * 1.45);
  }
  if (upgrades?.silver_scythe && getCropSpec(produceId)) {
    price = Math.round(price * 1.2);
  }
  return price;
}

export function getSeedPrice(cropId) {
  return getCropSpec(cropId)?.seedCost ?? 0;
}

export function calculateLedgerGrade(totalEarnings, terraceUnlocked, upgradesOwnedCount) {
  const score = totalEarnings + (terraceUnlocked ? 600 : 0) + upgradesOwnedCount * 350;
  if (score >= 6200) return 'Master Millstead · S';
  if (score >= 4200) return 'Golden Harvest · A';
  if (score >= 2200) return 'Prosperous Homestead · B';
  return 'Sprouting Valley · C';
}
