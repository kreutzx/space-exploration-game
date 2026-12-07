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
export const SURFACE = { samplesPerWorld: 3, width: 2600, ventDamage: 4, roverSpeed: 175 };
export const PLANET_KINDS = [
  { kind: 'verdant', label: 'Verdant World', color: '#39d98a', ring: '#8ff5bd', cores: 3, sample: 'photosynthetic mats', sky: ['#0d3b2e', '#7ddba8'] },
  { kind: 'desert', label: 'Dune World', color: '#e8a94c', ring: '#ffd88a', cores: 2, sample: 'glass sand', sky: ['#4a2408', '#f2b25c'] },
  { kind: 'ocean', label: 'Ocean World', color: '#3aa0ff', ring: '#8ac8ff', cores: 3, sample: 'plankton bloom', sky: ['#082f57', '#6fc3ff'] },
  { kind: 'ice', label: 'Ice World', color: '#bfe9ff', ring: '#ffffff', cores: 2, sample: 'cryo-crystals', sky: ['#123a52', '#cfeeff'] },
  { kind: 'lava', label: 'Ember World', color: '#ff6a3d', ring: '#ffb08a', cores: 4, sample: 'magma pearls', sky: ['#3d0d04', '#ff8a50'] },
  { kind: 'gas', label: 'Gas Giant', color: '#c99aff', ring: '#e6ccff', cores: 2, sample: 'storm helium', fuel: 26, sky: ['#2c1650', '#b78aff'] },
  { kind: 'relic', label: 'Relic World', color: '#ffd23d', ring: '#fff08a', cores: 5, sample: 'ancient data core', sky: ['#3a2c05', '#ffd23d'] },
  { kind: 'crystal', label: 'Crystal World', color: '#5ff2e0', ring: '#b8fff5', cores: 4, sample: 'resonant shards', sky: ['#063a36', '#5ff2e0'] },
  { kind: 'storm', label: 'Storm World', color: '#7a5cff', ring: '#c4b0ff', cores: 4, sample: 'ion storm cells', sky: ['#1d1042', '#9a7fff'] },
  { kind: 'fungal', label: 'Spore World', color: '#a3e635', ring: '#d9f99d', cores: 3, sample: 'glowcap spores', sky: ['#1e3305', '#bef264'] },
];
export const PLANET_NAMES = [
  'Vespera', 'Kallisto Minor', 'Brine', 'Ostara', 'Pyrrha', 'Thallo',
  'Umbral', 'Serein', 'Cinderfall', 'Aurelia Deep', 'Nix Hollow', 'Tessell',
  'Marisol', 'Quill', 'Halcyon', 'Vireo',
];
export const ANOMALIES = [
  { kind: 'derelict', label: 'Derelict Ark', cores: 4, line: 'a colony ark dead for nine centuries; its memory banks still warm' },
  { kind: 'gate', label: 'Ancient Gate', cores: 5, line: 'a ring gate older than the charts, humming at 41-second intervals' },
  { kind: 'rift', label: 'Signal Rift', cores: 3, line: 'a tear in local space repeating one word in a dead language' },
];
export const COMET = { label: 'Comet Vesper', period: 300 };
export const SUN = { x: 2920, y: 400, label: 'KESTREL PRIME · G2 STAR' };
export const DISCOVERY_LINES = [
  'charted a safe approach lane', 'found ruins older than the charts',
  'recorded a new species call', 'mapped a hidden canyon system',
  'traced a signal that repeats every 41 seconds', 'found water where none was charted',
  'logged a magnetic storm in a bottle', 'found footprints — six toes, fresh',
  'counted rings no telescope ever resolved', 'heard the dawn chorus of a crystal field',
  'found a forest growing in vacuum shadow', 'read weather written in the dunes',
];
