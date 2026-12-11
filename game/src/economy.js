/**
 * Market pricing, Artisan Mill recipes, Fair Contracts, calendar, and upgrades.
 */

import { DAYS_PER_SEASON, SEASONS, TOTAL_CALENDAR_DAYS } from './config.js';
import { ANIMAL_SPECS } from './animals.js';
import { CROPS, getCropSpec } from './crops.js';

export const ARTISAN_RECIPES = [
  { id: 'flour', name: 'Artisan Flour', inputId: 'wheat', inputQty: 2, days: 1, sellPrice: 220 },
  { id: 'cloth', name: 'Fine Cloth', inputId: 'wool', inputQty: 1, days: 1, sellPrice: 280 },
  { id: 'jam', name: 'Crystal Jam', inputId: 'berry', inputQty: 2, days: 1, sellPrice: 340 },
];

export const PRODUCE_CATALOG = {
  turnip: { id: 'turnip', name: 'Sun-Turnip', basePrice: CROPS.turnip.sellPrice },
  wheat: { id: 'wheat', name: 'Golden Wheat', basePrice: CROPS.wheat.sellPrice },
  tomato: { id: 'tomato', name: 'Ember Tomato', basePrice: CROPS.tomato.sellPrice },
  pumpkin: { id: 'pumpkin', name: 'Honey Pumpkin', basePrice: CROPS.pumpkin.sellPrice },
  melon: { id: 'melon', name: 'Star-Melon', basePrice: CROPS.melon.sellPrice },
  berry: { id: 'berry', name: 'Frost-Berry', basePrice: CROPS.berry.sellPrice },
  eggs: { id: 'eggs', name: 'Fresh Eggs', basePrice: ANIMAL_SPECS.hen.productValue },
  wool: { id: 'wool', name: 'Ivory Wool', basePrice: ANIMAL_SPECS.sheep.productValue },
  flour: { id: 'flour', name: 'Artisan Flour', basePrice: 220 },
  cloth: { id: 'cloth', name: 'Fine Cloth', basePrice: 280 },
  jam: { id: 'jam', name: 'Crystal Jam', basePrice: 340 },
  honey: { id: 'honey', name: 'Clover Honey', basePrice: 260 },
};

export const CONTRACT_POOL = [
  { title: 'Fair Order', reqs: [{ id: 'flour', qty: 2 }, { id: 'wheat', qty: 4 }], bonusGold: 650 },
  { title: 'Millstead Gala', reqs: [{ id: 'melon', qty: 3 }, { id: 'eggs', qty: 2 }], bonusGold: 780 },
  { title: 'Autumn Harvest', reqs: [{ id: 'jam', qty: 2 }, { id: 'pumpkin', qty: 3 }], bonusGold: 920 },
  { title: 'Guild Charter', reqs: [{ id: 'cloth', qty: 2 }, { id: 'flour', qty: 2 }], bonusGold: 860 },
];

export const UPGRADE_CATALOG = [
  { id: 'copper_hoe', name: 'Copper Hoe', cost: 340, tier: 1, kind: 'tool', summary: 'Tills 2 adjacent tiles & cuts stamina cost.' },
  { id: 'brass_can', name: 'Brass Watering Can', cost: 460, tier: 1, kind: 'tool', summary: 'Waters 3 tiles per pour with light stamina.' },
  { id: 'brass_sprinkler', name: 'Brass Sprinklers', cost: 560, tier: 1, kind: 'tool', summary: 'Auto-waters core & terrace plot clusters daily.' },
  { id: 'silver_scythe', name: 'Silver Scythe', cost: 650, tier: 2, kind: 'tool', summary: 'Reaps 3 tiles at once & +20% crop value.' },
  { id: 'east_terrace', name: 'East Terrace Deed', cost: 900, tier: 2, kind: 'land', summary: 'Unlocks 12 fertile orchard terrace plots.' },
  { id: 'extra_hen', name: 'Golden Hen Pair', cost: 360, tier: 1, kind: 'animal', summary: 'Adds 2 Golden Hens for daily Fresh Eggs.' },
  { id: 'extra_sheep', name: 'Ivory Sheep', cost: 420, tier: 2, kind: 'animal', summary: 'Adds a woolly Ivory Sheep for Fine Cloth.' },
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
  return calendar[Math.max(0, Math.min(calendar.length - 1, totalDay - 1))];
}

export function getProducePrice(produceId, dayInfo, upgrades, isStar = false) {
  const item = PRODUCE_CATALOG[produceId];
  if (!item) return 0;
  let price = item.basePrice;
  if (dayInfo?.isFair && dayInfo.fairCropId === produceId) price = Math.round(price * 1.45);
  if (upgrades?.silver_scythe && getCropSpec(produceId)) price = Math.round(price * 1.2);
  if (isStar) price = Math.round(price * 1.25);
  return price;
}

export function getSeedPrice(cropId) {
  return getCropSpec(cropId)?.seedCost ?? 0;
}

export function calculateLedgerGrade(totalEarnings, terraceUnlocked, upgradesOwnedCount, contractsFilled = 0) {
  const score = totalEarnings + (terraceUnlocked ? 600 : 0) + upgradesOwnedCount * 320 + contractsFilled * 250;
  if (score >= 6400) return 'Master Millstead · S';
  if (score >= 4200) return 'Golden Harvest · A';
  if (score >= 2200) return 'Prosperous Homestead · B';
  return 'Sprouting Valley · C';
}
