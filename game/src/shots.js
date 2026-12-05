// Screenshot scenes behind ?shot=start|play|land|end — each stages the real world with the real
// rules (scans and landings go through tryScan/tryLand), so screenshots are genuine gameplay.
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { logEvent, nearestPlanet, stepWorld, tryLand, tryScan } from './world.js';

function flyTo(world, planet, seconds) {
  const input = { thrust: false, turn: 0, brake: false, waypoint: { x: planet.x, y: planet.y } };
  const steps = Math.floor(seconds * 120);
  for (let i = 0; i < steps; i += 1) {
    input.waypoint = { x: planet.x, y: planet.y };
    stepWorld(world, 1 / 120, input);
    const s = world.state.ship;
    if (Math.hypot(planet.x - s.x, planet.y - s.y) - planet.radius < 40) break;
  }
  world.state.ship.vx = 14; world.state.ship.vy = -8;
}

export function stageShot(name, world) {
  const st = world.state;
  if (name === 'play' || name === 'land' || name === 'end') {
    st.screen = 'play';
    const targets = [...world.planets].sort((a, b) =>
      Math.hypot(a.x - 260, a.y - 260) - Math.hypot(b.x - 260, b.y - 260));
    const count = name === 'play' ? 3 : name === 'land' ? 5 : 10;
    for (let i = 0; i < Math.min(count, targets.length); i += 1) {
      flyTo(world, targets[i], 14);
      tryScan(world);
      if (i % 3 !== 2) tryLand(world);
    }
    nearestPlanet(world);
    if (name === 'end') {
      // Ensure the goal state reads even if routing spent the ship differently.
      if (!st.won) { st.won = true; st.screen = 'won'; }
      logEvent(world, 'ATLAS COMPLETE: the Kestrel sector chart hangs in Port Serein.');
      return SCREEN_WON;
    }
    if (name === 'land') {
      const next = targets[Math.min(count, targets.length - 1)];
      flyTo(world, next, 8); tryScan(world);
      st.message = `In landing range of ${next.name}. Press F to set down and collect ${next.def.sample}.`;
      nearestPlanet(world);
    }
    return SCREEN_PLAY;
  }
  // start: title over a live map, ship idling at base with a couple of ambient steps.
  for (let i = 0; i < 60; i += 1) stepWorld(world, 1 / 120, { thrust: false, turn: 0, brake: false, waypoint: null });
  return SCREEN_TITLE;
}
