// World generation and simulation: planets, asteroids, the ship, fuel, scanning, landing, upgrades.
import { COSTS, DISCOVERY_LINES, GOAL, PLANET_KINDS, PLANET_NAMES, SHIP, WORLD } from './config.js';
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
      x = range(random, 220, WORLD.width - 220); y = range(random, 200, WORLD.height - 200);
      ok = Math.hypot(x - 260, y - 260) > 320 && planets.every((p) => Math.hypot(p.x - x, p.y - y) > 330);
    }
    planets.push({
      id: i, name, x, y, radius: range(random, 26, 46), def,
      scanned: false, landed: false, hazard: def.kind === 'lava' || def.kind === 'relic',
      moons: Math.floor(range(random, 0, 3)), detail: pick(random, DISCOVERY_LINES),
    });
  }
  const asteroids = [];
  for (let i = 0; i < 46; i += 1) {
    asteroids.push({
      x: range(random, 80, WORLD.width - 80), y: range(random, 80, WORLD.height - 80),
      r: range(random, 7, 20), vx: range(random, -16, 16), vy: range(random, -16, 16),
      spin: range(random, 0, 6.28), hitCooldown: 0,
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i += 1) stars.push({ x: random() * WORLD.width, y: random() * WORLD.height, s: range(random, 0.6, 2.2), tw: range(random, 0, 6.28) });
  const state = {
    seed, time: 0, screen: 'title',
    ship: { x: 260, y: 260, vx: 0, vy: 0, angle: -0.6, thrusting: false },
    fuel: SHIP.startFuel, fuelMax: SHIP.startFuel, hull: SHIP.startHull,
    cores: 0, discoveries: 0, scans: 0, landings: 0,
    scanRange: SHIP.scanRange, engineLevel: 1, tankLevel: 1, scannerLevel: 1,
    nearest: null, message: 'Chart the sector. Catalogue 10 discoveries before your fuel runs dry.',
    log: [
      { t: 0, text: 'Wayfinder launched from Port Serein. Tanks full, crew hopeful.' },
      { t: 0, text: 'Mission: catalogue 10 discoveries across 16 uncharted worlds.' },
    ],
    base: { x: 260, y: 260, name: 'Port Serein' },
    won: false, lost: false, loseReason: '',
  };
  return { state, planets, asteroids, stars, random };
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

export function tryScan(world) {
  const st = world.state; const near = nearestPlanet(world);
  if (!near || near.distance > st.scanRange) { st.message = 'No world inside scanner range. Fly closer.'; return EVENT_NONE; }
  const p = near.planet;
  if (p.scanned) { st.message = `${p.name} is already scanned — press F or click LAND to set down.`; return EVENT_NONE; }
  if (st.fuel < COSTS.scan) { st.message = 'Not enough fuel to power the scanner.'; return EVENT_NONE; }
  st.fuel -= COSTS.scan; p.scanned = true; st.scans += 1; st.discoveries += 1;
  logEvent(world, `SCAN ${p.name} (${p.def.label}): ${p.detail}. Sample: ${p.def.sample}.`);
  st.message = `Scanned ${p.name}: ${p.def.label}. ${p.def.cores} data cores waiting on the surface.`;
  return EVENT_SCAN | (st.discoveries >= GOAL.discoveries ? winGame(world) : EVENT_NONE);
}

export function tryLand(world) {
  const st = world.state; const near = nearestPlanet(world);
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
  st.fuel -= COSTS.land; p.landed = true; st.landings += 1; st.cores += p.def.cores;
  if (p.def.fuel) { p.scooped = true; st.fuel = Math.min(st.fuelMax, st.fuel + p.def.fuel); }
  logEvent(world, `LANDED ${p.name}: collected ${p.def.sample} (+${p.def.cores} cores)${p.def.fuel ? `, +${p.def.fuel} fuel scooped` : ''}.`);
  st.message = `Touchdown on ${p.name}! +${p.def.cores} data cores. Spend them at Port Serein (1/2/3).`;
  return EVENT_LAND;
}

export function tryUpgrade(world, slot) {
  const st = world.state;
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
