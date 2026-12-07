// World generation and simulation: planets, anomalies, a comet, the ship, fuel, scanning,
// surface landings with a drivable rover, upgrades, and the win/lose rules.
import { ANOMALIES, COMET, COSTS, DISCOVERY_LINES, GOAL, PLANET_KINDS, PLANET_NAMES, SHIP, SUN, SURFACE, WORLD } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0, EVENT_SCAN = 1, EVENT_LAND = 2, EVENT_HIT = 4, EVENT_WIN = 8, EVENT_LOSE = 16;

export function createWorld(seed = 7) {
  const random = makeRandom(seed * 7919 + 13);
  const planets = [];
  const usedNames = new Set();
  for (let i = 0; i < 16; i += 1) {
    let name = pick(random, PLANET_NAMES);
    while (usedNames.has(name)) name = pick(random, PLANET_NAMES);
    usedNames.add(name);
    const def = pick(random, PLANET_KINDS);
    let x = 0, y = 0, ok = false;
    while (!ok) {
      x = range(random, 240, WORLD.width - 240); y = range(random, 220, WORLD.height - 220);
      ok = Math.hypot(x - 260, y - 260) > 340 && Math.hypot(x - SUN.x, y - SUN.y) > 330
        && planets.every((p) => Math.hypot(p.x - x, p.y - y) > 330);
    }
    planets.push({
      id: i, name, x, y, radius: range(random, 34, 56), def,
      scanned: false, landed: false, hazard: def.kind === 'lava' || def.kind === 'relic',
      moons: Math.floor(range(random, 0, 3)), detail: pick(random, DISCOVERY_LINES),
      seed: Math.floor(random() * 1e9), ringed: def.kind === 'gas' || random() < 0.28,
      bands: 3 + Math.floor(random() * 4), scooped: false,
    });
  }
  const anomalies = [];
  ANOMALIES.forEach((def, i) => {
    let x = 0, y = 0, ok = false;
    while (!ok) {
      x = range(random, 500, WORLD.width - 300); y = range(random, 300, WORLD.height - 300);
      ok = planets.every((p) => Math.hypot(p.x - x, p.y - y) > 420)
        && anomalies.every((a) => Math.hypot(a.x - x, a.y - y) > 700);
    }
    anomalies.push({ id: i, x, y, def, scanned: false, seed: Math.floor(random() * 1e9) });
  });
  const asteroids = [];
  for (let i = 0; i < 46; i += 1) {
    asteroids.push({
      x: range(random, 80, WORLD.width - 80), y: range(random, 80, WORLD.height - 80),
      r: range(random, 7, 20), vx: range(random, -16, 16), vy: range(random, -16, 16),
      spin: range(random, 0, 6.28), hitCooldown: 0,
    });
  }
  const stars = [];
  const starColors = ['#dfeaff', '#ffffff', '#ffe9b8', '#bcd2ff'];
  for (let i = 0; i < 460; i += 1) stars.push({
    x: random() * WORLD.width, y: random() * WORLD.height,
    s: range(random, 0.6, 2.4), tw: range(random, 0, 6.28), color: pick(random, starColors),
  });
  const state = {
    seed, time: 0, screen: 'title', mode: 'space', surface: null, waypoint: null, particles: [],
    ship: { x: 260, y: 260, vx: 0, vy: 0, angle: -0.6, thrusting: false },
    fuel: SHIP.startFuel, fuelMax: SHIP.startFuel, hull: SHIP.startHull,
    cores: 0, discoveries: 0, scans: 0, landings: 0, anomaliesFound: 0,
    scanRange: SHIP.scanRange, engineLevel: 1, tankLevel: 1, scannerLevel: 1,
    nearest: null, message: 'Chart the sector. Catalogue 10 discoveries before your fuel runs dry.',
    log: [
      { t: 0, text: 'Wayfinder launched from Port Serein. Tanks full, crew hopeful.' },
      { t: 0, text: 'Mission: catalogue 10 discoveries across 16 uncharted worlds.' },
    ],
    base: { x: 260, y: 260, name: 'Port Serein' },
    won: false, lost: false, loseReason: '',
  };
  return { state, planets, anomalies, asteroids, stars, random };
}

export function cometAt(time) {
  // Comet Vesper crosses the whole sector on a long, slow, predictable arc.
  const f = (time % COMET.period) / COMET.period;
  return {
    x: -200 + f * (WORLD.width + 400),
    y: 300 + Math.sin(f * Math.PI) * 900 + f * 500,
    angle: Math.atan2(500 + 900 * Math.PI * Math.cos(f * Math.PI) / COMET.period * (COMET.period / (WORLD.width + 400)), 1),
  };
}

export function logEvent(world, text) {
  world.state.log.unshift({ t: world.state.time, text });
  if (world.state.log.length > 7) world.state.log.pop();
}

export function nearestPlanet(world) {
  const s = world.state.ship; let best = null; let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - s.x, p.y - s.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  world.state.nearest = best ? { planet: best, distance: bestD } : null;
  return world.state.nearest;
}

export function nearestAnomaly(world) {
  const s = world.state.ship; let best = null; let bestD = Infinity;
  for (const a of world.anomalies) {
    const d = Math.hypot(a.x - s.x, a.y - s.y);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best ? { anomaly: best, distance: bestD } : null;
}

export function tryScan(world) {
  const st = world.state;
  if (st.mode === 'surface') { st.message = 'The scanner is a space instrument — lift off first (F).'; return EVENT_NONE; }
  const nearA = nearestAnomaly(world);
  const near = nearestPlanet(world);
  if (nearA && nearA.distance < st.scanRange && (!near || nearA.distance < near.distance + 40)) {
    const a = nearA.anomaly;
    if (a.scanned) { st.message = `${a.def.label} is already catalogued. Its story is in the log.`; return EVENT_NONE; }
    if (st.fuel < COSTS.scan) { st.message = 'Not enough fuel to power the scanner.'; return EVENT_NONE; }
    st.fuel -= COSTS.scan; a.scanned = true; st.scans += 1; st.discoveries += 1; st.anomaliesFound += 1; st.cores += a.def.cores;
    logEvent(world, `ANOMALY ${a.def.label}: ${a.def.line} (+${a.def.cores} cores recovered).`);
    st.message = `Anomaly catalogued: ${a.def.label}. +${a.def.cores} data cores recovered from the site.`;
    return EVENT_SCAN | (st.discoveries >= GOAL.discoveries ? winGame(world) : EVENT_NONE);
  }
  if (!near || near.distance > st.scanRange) { st.message = 'No world inside scanner range. Fly closer.'; return EVENT_NONE; }
  const p = near.planet;
  if (p.scanned) { st.message = `${p.name} is already scanned — press F or click LAND to set down.`; return EVENT_NONE; }
  if (st.fuel < COSTS.scan) { st.message = 'Not enough fuel to power the scanner.'; return EVENT_NONE; }
  st.fuel -= COSTS.scan; p.scanned = true; st.scans += 1; st.discoveries += 1;
  logEvent(world, `SCAN ${p.name} (${p.def.label}): ${p.detail}. Sample: ${p.def.sample}.`);
  st.message = `Scanned ${p.name}: ${p.def.label}. ${p.def.cores} data cores waiting on the surface.`;
  return EVENT_SCAN | (st.discoveries >= GOAL.discoveries ? winGame(world) : EVENT_NONE);
}

// --- Surface mode: every scanned world can be walked. ---

export function buildSurface(world, planet) {
  const rnd = makeRandom(planet.seed ^ 0x5eed);
  const terrain = [];
  const n = 26;
  for (let i = 0; i <= n; i += 1) {
    terrain.push({ x: (i / n) * SURFACE.width, y: 470 + Math.sin(i * 1.7 + planet.seed % 7) * 26 + range(rnd, -16, 16) });
  }
  const samples = [];
  for (let i = 0; i < SURFACE.samplesPerWorld; i += 1) {
    samples.push({ x: 560 + i * 520 + range(rnd, -80, 80), got: false });
  }
  const vents = [];
  for (let i = 0; i < 3; i += 1) vents.push({ x: 430 + i * 700 + range(rnd, -110, 110), phase: range(rnd, 0, 6), hurt: false });
  return {
    planet, terrain, samples, vents, roverX: 330, roverDir: 1, time: 0,
    coresBanked: 0, shipX: 300, seed: planet.seed,
  };
}

export function terrainY(surface, x) {
  const pts = surface.terrain;
  for (let i = 0; i < pts.length - 1; i += 1) {
    if (x >= pts[i].x && x <= pts[i + 1].x) {
      const f = (x - pts[i].x) / (pts[i + 1].x - pts[i].x || 1);
      return pts[i].y + (pts[i + 1].y - pts[i].y) * f;
    }
  }
  return pts[pts.length - 1].y;
}

export function tryLand(world) {
  const st = world.state;
  if (st.mode === 'surface') return tryLiftoff(world);
  const near = nearestPlanet(world);
  if (!near || near.distance > SHIP.landRange) { st.message = 'Too far to land. Ease inside the gold ring.'; return EVENT_NONE; }
  const p = near.planet;
  if (!p.scanned) { st.message = 'Scan first (E) — landing blind is how ships become landmarks.'; return EVENT_NONE; }
  if (p.landed) {
    if (p.def.fuel && !p.scooped) {
      p.scooped = true; st.fuel = Math.min(st.fuelMax, st.fuel + p.def.fuel);
      logEvent(world, `SCOOPED ${p.def.fuel} fuel from ${p.name}'s storm bands.`);
      st.message = `Scooped +${p.def.fuel} fuel from ${p.name}.`; return EVENT_SCAN;
    }
    st.message = `${p.name} is fully catalogued. Pick a new heading.`; return EVENT_NONE;
  }
  if (st.fuel < COSTS.land) { st.message = 'Not enough fuel for a landing burn.'; return EVENT_NONE; }
  st.fuel -= COSTS.land;
  st.mode = 'surface';
  st.surface = buildSurface(world, p);
  logEvent(world, `TOUCHDOWN ${p.name} (${p.def.label}): rover away — collect ${SURFACE.samplesPerWorld} ${p.def.sample} sites.`);
  st.message = `Touchdown on ${p.name}! Drive the rover with A/D, gather the ${p.def.sample}, mind the vents, F to lift off.`;
  return EVENT_LAND;
}

export function tryLiftoff(world) {
  const st = world.state;
  if (st.mode !== 'surface' || !st.surface) return EVENT_NONE;
  const surf = st.surface; const p = surf.planet;
  const got = surf.samples.filter((s) => s.got).length;
  p.landed = true; st.landings += 1;
  if (p.def.fuel && !p.scooped) { p.scooped = true; st.fuel = Math.min(st.fuelMax, st.fuel + p.def.fuel); }
  logEvent(world, `LANDED ${p.name}: rover recovered ${got}/${SURFACE.samplesPerWorld} ${p.def.sample} sites (+${surf.coresBanked} cores)${p.def.fuel ? `, +${p.def.fuel} fuel scooped` : ''}.`);
  st.message = got === SURFACE.samplesPerWorld
    ? `${p.name} fully surveyed! +${surf.coresBanked} data cores. Spend them at Port Serein (1/2/3).`
    : `Lift-off from ${p.name} with ${got}/${SURFACE.samplesPerWorld} sample sites (+${surf.coresBanked} cores).`;
  st.ship.x = p.x + p.radius + 46; st.ship.y = p.y;
  st.ship.vx = 30; st.ship.vy = 0; st.ship.angle = 0;
  st.mode = 'space'; st.surface = null;
  nearestPlanet(world);
  return EVENT_LAND;
}

function stepSurface(world, dt, input) {
  const st = world.state; const surf = st.surface; let events = EVENT_NONE;
  surf.time += dt;
  const dir = input.turn || 0;
  if (dir !== 0) {
    surf.roverDir = dir;
    surf.roverX = Math.max(60, Math.min(SURFACE.width - 60, surf.roverX + dir * SURFACE.roverSpeed * dt));
  }
  const perSample = Math.max(1, Math.round(surf.planet.def.cores / SURFACE.samplesPerWorld));
  for (const s of surf.samples) {
    if (!s.got && Math.abs(s.x - surf.roverX) < 30) {
      s.got = true; surf.coresBanked += perSample; st.cores += perSample;
      const left = surf.samples.filter((q) => !q.got).length;
      logEvent(world, `SAMPLE ${surf.planet.name}: ${surf.planet.def.sample} secured (+${perSample} cores)${left ? ` — ${left} site${left > 1 ? 's' : ''} left` : ' — surface survey complete'}.`);
      st.message = left ? `Sample secured. ${left} site${left > 1 ? 's' : ''} left on ${surf.planet.name}.` : `Survey complete on ${surf.planet.name}! Press F to lift off.`;
      events |= EVENT_SCAN;
    }
  }
  for (const v of surf.vents) {
    const erupting = Math.sin(surf.time * 1.4 + v.phase) > 0.86;
    if (erupting && Math.abs(v.x - surf.roverX) < 34 && !v.hurt) {
      v.hurt = true; st.hull -= SURFACE.ventDamage;
      logEvent(world, `VENT BURST on ${surf.planet.name}: rover scorched — hull at ${Math.max(0, Math.round(st.hull))}%.`);
      st.message = 'Vent burst! The rover is scorched — time your crossings between eruptions.';
      events |= EVENT_HIT;
    }
    if (!erupting) v.hurt = false;
  }
  if (st.hull <= 0) events |= loseGame(world, 'the rover burned on the surface of ' + surf.planet.name + '.');
  return events;
}

export function tryUpgrade(world, slot) {
  const st = world.state;
  if (st.mode === 'surface') { st.message = 'Upgrades are fitted at Port Serein — lift off and fly home first.'; return; }
  const atBase = Math.hypot(st.ship.x - st.base.x, st.ship.y - st.base.y) < 190;
  if (!atBase) { st.message = 'Upgrades are fitted at Port Serein — fly home first.'; return; }
  if (slot === 1 && st.cores >= 3 && st.tankLevel < 3) {
    st.cores -= 3; st.tankLevel += 1; st.fuelMax += 35; st.fuel = Math.min(st.fuelMax, st.fuel + 35);
    logEvent(world, `UPGRADE: auxiliary tanks fitted (fuel max ${st.fuelMax}).`);
  } else if (slot === 2 && st.cores >= 3 && st.scannerLevel < 3) {
    st.cores -= 3; st.scannerLevel += 1; st.scanRange += 55;
    logEvent(world, `UPGRADE: deep scanner fitted (range ${st.scanRange}).`);
  } else if (slot === 3 && st.cores >= 4 && st.engineLevel < 3) {
    st.cores -= 4; st.engineLevel += 1;
    logEvent(world, `UPGRADE: ion engine tuned (level ${st.engineLevel}, thriftier burns).`);
  } else { st.message = 'Upgrade unavailable: needs 3–4 cores and a free slot at Port Serein.'; return; }
  st.message = 'Upgrade fitted at Port Serein. The Atlas grows.';
}

function winGame(world) {
  const st = world.state;
  if (!st.won && !st.lost) { st.won = true; st.screen = 'won'; logEvent(world, `ATLAS COMPLETE: ${st.discoveries} discoveries catalogued. The sector has a map now — yours.`); }
  return EVENT_WIN;
}
function loseGame(world, reason) {
  const st = world.state;
  if (!st.lost && !st.won) { st.lost = true; st.screen = 'lost'; st.loseReason = reason; logEvent(world, `SIGNAL LOST: ${reason}`); }
  return EVENT_LOSE;
}

export function stepWorld(world, dt, input) {
  const st = world.state; let events = EVENT_NONE;
  if (st.won || st.lost) return events;
  st.time += dt;
  if (st.mode === 'surface') { events |= stepSurface(world, dt, input); return events; }
  const ship = st.ship;
  const thrustPower = SHIP.thrust * (1 + (st.engineLevel - 1) * 0.25);
  ship.thrusting = false;
  if (input.turn) ship.angle += input.turn * 2.6 * dt;
  if (input.thrust) {
    const cost = COSTS.thrustPerSecond * dt / st.engineLevel;
    if (st.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * thrustPower * dt;
      ship.vy += Math.sin(ship.angle) * thrustPower * dt;
      st.fuel = Math.max(0, st.fuel - cost); ship.thrusting = true;
    }
  }
  if (input.brake) { ship.vx *= SHIP.brake; ship.vy *= SHIP.brake; }
  if (input.waypoint) {
    const dx = input.waypoint.x - ship.x, dy = input.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      ship.angle = Math.atan2(dy, dx);
      if (st.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * thrustPower * 0.8 * dt;
        ship.vy += Math.sin(ship.angle) * thrustPower * 0.8 * dt;
        st.fuel = Math.max(0, st.fuel - COSTS.thrustPerSecond * 0.8 * dt / st.engineLevel);
        ship.thrusting = true;
      }
    }
  }
  // Engine exhaust: a short-lived particle trail while the drive burns.
  if (ship.thrusting) {
    st.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
      vx: -ship.vx * 0.25 + range(world.random, -9, 9), vy: -ship.vy * 0.25 + range(world.random, -9, 9),
      life: 0.55,
    });
    if (st.particles.length > 90) st.particles.splice(0, st.particles.length - 90);
  }
  for (let i = st.particles.length - 1; i >= 0; i -= 1) {
    const pt = st.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
    if (pt.life <= 0) st.particles.splice(i, 1);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) { ship.vx = ship.vx / speed * SHIP.maxSpeed; ship.vy = ship.vy / speed * SHIP.maxSpeed; }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.spin += dt * 0.4; a.hitCooldown = Math.max(0, a.hitCooldown - dt);
    if (a.x < 20 || a.x > WORLD.width - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD.height - 20) a.vy *= -1;
    if (a.hitCooldown === 0 && Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + SHIP.radius) {
      a.hitCooldown = 1.2; st.hull -= 9; ship.vx = -ship.vx * 0.5; ship.vy = -ship.vy * 0.5;
      logEvent(world, `IMPACT: asteroid strike near ${nearestPlanet(world)?.planet.name ?? 'deep space'} — hull at ${Math.max(0, Math.round(st.hull))}%.`);
      st.message = 'Asteroid impact! Hull damaged — give the belt a wider berth.';
      events |= EVENT_HIT;
    }
  }
  nearestPlanet(world);
  if (st.hull <= 0) events |= loseGame(world, 'hull breached by asteroid strikes.');
  if (st.fuel <= 0 && speed < 4) events |= loseGame(world, 'tanks dry, drifting beyond rescue range.');
  return events;
}
