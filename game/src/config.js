/**
 * Global configuration, grid coordinates, seasons, and visual palette constants
 * for Sunvale Millstead.
 */

export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_CALENDAR_DAYS = SEASONS.length * DAYS_PER_SEASON;

export const PLOT_SIZE = 1.62;
export const PLOT_GAP = 0.24;
export const PLOT_STEP = PLOT_SIZE + PLOT_GAP;

export const MAIN_GRID = {
  id: 'main',
  label: 'Valley Meadow',
  cols: 6,
  rows: 4,
  originX: -5.95,
  originZ: -1.45,
  elevation: 0.08,
};

export const TERRACE_GRID = {
  id: 'terrace',
  label: 'East Terrace',
  cols: 3,
  rows: 4,
  originX: 8.45,
  originZ: -1.45,
  elevation: 0.34,
};

export const FARMHOUSE_POS = { x: -7.1, z: -6.3 };
export const SHIPPING_BIN_POS = { x: -3.1, z: -4.4 };
export const ANVIL_BENCH_POS = { x: -0.1, z: -4.6 };
export const WATERMILL_POS = { x: 5.0, z: -5.1 };
export const BRIDGE_POS = { x: 5.85, z: 1.35 };
export const BARN_POS = { x: -10.8, z: 1.5 };

export const PASTURE_BOUNDS = {
  minX: -11.4,
  maxX: -7.5,
  minZ: 0.0,
  maxZ: 6.1,
};

export const WORLD_BOUNDS = {
  minX: -12.6,
  maxX: 13.8,
  minZ: -8.6,
  maxZ: 7.4,
};

export const START_GOLD = 260;
export const MAX_ENERGY = 100;
export const DAY_START_MINUTES = 7 * 60;
export const DAY_END_MINUTES = 22 * 60;
export const MINUTES_PER_REAL_SECOND = 4.5;

export const PALETTE = {
  skyMorning: '#92c7e8',
  skyNoon: '#7ec2e6',
  skyHorizonDay: '#f7dfa8',
  skySunsetTop: '#6c5a8f',
  skySunsetHorizon: '#f59856',
  fogDay: '#eed9ad',
  fogSunset: '#ea9d63',
  meadowLight: '#7cb553',
  meadowDeep: '#5b943e',
  soilDry: '#7b5234',
  soilFurrow: '#603d25',
  soilWet: '#3c2517',
  terracotta: '#c7613a',
  oakWood: '#875734',
  cedarDark: '#593722',
  creamPlaster: '#f5ead2',
  goldHighlight: '#f7c843',
  waterCyan: '#3ba5b5',
};
