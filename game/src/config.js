// Starward Atlas tuning: world size, ship physics, costs and the mission goal.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3400, height: 2200 };
export const SHIP = {
  radius: 13, thrust: 260, brake: 0.92, maxSpeed: 340,
  startFuel: 100, startHull: 100, scanRange: 150, landRange: 64,
};
export const COSTS = { thrustPerSecond: 1.15, scan: 3, land: 2, scoop: 0 };
export const GOAL = { discoveries: 10 };
export const STEP = 1 / 120;
export const PLANET_KINDS = [
  { kind: 'verdant', label: 'Verdant World', color: '#39d98a', ring: '#8ff5bd', cores: 3, sample: 'photosynthetic mats' },
  { kind: 'desert', label: 'Dune World', color: '#e8a94c', ring: '#ffd88a', cores: 2, sample: 'glass sand' },
  { kind: 'ocean', label: 'Ocean World', color: '#3aa0ff', ring: '#8ac8ff', cores: 3, sample: 'plankton bloom' },
  { kind: 'ice', label: 'Ice World', color: '#bfe9ff', ring: '#ffffff', cores: 2, sample: 'cryo-crystals' },
  { kind: 'lava', label: 'Ember World', color: '#ff6a3d', ring: '#ffb08a', cores: 4, sample: 'magma pearls' },
  { kind: 'gas', label: 'Gas Giant', color: '#c99aff', ring: '#e6ccff', cores: 2, sample: 'storm helium', fuel: 26 },
  { kind: 'relic', label: 'Relic World', color: '#ffd23d', ring: '#fff08a', cores: 5, sample: 'ancient data core' },
  { kind: 'crystal', label: 'Crystal World', color: '#5ff2e0', ring: '#b8fff5', cores: 4, sample: 'resonant shards' },
];
export const PLANET_NAMES = [
  'Vespera', 'Kallisto Minor', 'Brine', 'Ostara', 'Pyrrha', 'Thallo',
  'Umbral', 'Serein', 'Cinderfall', 'Aurelia Deep', 'Nix Hollow', 'Tessell',
  'Marisol', 'Quill', 'Halcyon', 'Vireo',
];
export const DISCOVERY_LINES = [
  'charted a safe approach lane', 'found ruins older than the charts',
  'recorded a new species call', 'mapped a hidden canyon system',
  'traced a signal that repeats every 41 seconds', 'found water where none was charted',
  'logged a magnetic storm in a bottle', 'found footprints — six toes, fresh',
];
