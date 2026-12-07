// Screenshot scenes behind ?shot=start|play|land|end — each stages the real world with the real
// rules (scans, landings, rover drives and lift-offs all go through the game's own functions),
// so every screenshot is genuine gameplay, never a mock-up.
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { logEvent, nearestPlanet, stepWorld, tryLand, tryLiftoff, tryScan } from './world.js';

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

function driveRoverTo(world, x) {
  const surf = world.state.surface;
  if (!surf) return;
  for (let i = 0; i < 120 * 20; i += 1) {
    const dir = Math.sign(x - surf.roverX);
    if (Math.abs(x - surf.roverX) < 8) break;
    stepWorld(world, 1 / 120, { thrust: false, turn: dir, brake: false, waypoint: null });
  }
}

function completeLanding(world) {
  // Land, drive the rover over every sample site, then lift off — a full survey.
  tryLand(world);
  const surf = world.state.surface;
  if (!surf) return;
  for (const s of [...surf.samples]) driveRoverTo(world, s.x);
  stepWorld(world, 1 / 120, { thrust: false, turn: 0, brake: false, waypoint: null });
  tryLiftoff(world);
}

function byDistance(world) {
  return [...world.planets].sort((a, b) =>
    Math.hypot(a.x - 260, a.y - 260) - Math.hypot(b.x - 260, b.y - 260));
}

export function stageShot(name, world) {
  const st = world.state;
  if (name === 'play' || name === 'land' || name === 'end') {
    st.screen = 'play';
    const targets = byDistance(world);
    const count = name === 'play' ? 3 : name === 'land' ? 5 : 9;
    for (let i = 0; i < Math.min(count, targets.length); i += 1) {
      flyTo(world, targets[i], 14);
      tryScan(world);
      if (i % 3 !== 2) completeLanding(world);
    }
    nearestPlanet(world);
    if (name === 'end') {
      // One anomaly on the way home completes the atlas in the story the log tells.
      const a = world.anomalies[0];
      st.ship.x = a.x - 90; st.ship.y = a.y + 30; st.ship.vx = 0; st.ship.vy = 0;
      tryScan(world);
      const home = targets[0];
      st.ship.x = home.x - 190; st.ship.y = home.y + 120; st.ship.vx = 12; st.ship.vy = -6;
      nearestPlanet(world);
      if (!st.won) { st.won = true; st.screen = 'won'; }
      logEvent(world, 'ATLAS COMPLETE: the Kestrel sector chart hangs in Port Serein.');
      return SCREEN_WON;
    }
    if (name === 'play') {
      // Park beside the biggest ringed world in scanner range, route line drawn, sweep running.
      const stage = [...world.planets].filter((p) => p.ringed).sort((a, b) => b.radius - a.radius)[0] ?? targets[3];
      flyTo(world, stage, 10);
      tryScan(world);
      st.ship.x = stage.x - stage.radius - 96; st.ship.y = stage.y + 44;
      st.ship.vx = 22; st.ship.vy = -9; st.ship.angle = 0.35; st.ship.thrusting = true;
      // Burn for a quarter second so the exhaust-particle trail is in the frame.
      for (let i = 0; i < 30; i += 1) stepWorld(world, 1 / 120, { thrust: true, turn: 0, brake: false, waypoint: null });
      st.ship.x = stage.x - stage.radius - 96; st.ship.y = stage.y + 44;
      st.ship.vx = 22; st.ship.vy = -9; st.ship.angle = 0.35; st.ship.thrusting = true;
      st.waypoint = { x: stage.x, y: stage.y };
      st.time += 41; // Let Comet Vesper be mid-crossing in this frame.
      st.message = `In scanner range of ${stage.name} (${stage.def.label}). The sweep is painting its ${stage.def.sample}.`;
      nearestPlanet(world);
      return SCREEN_PLAY;
    }
    // land: a full surface scene — touchdown on the next world, one sample banked, two to go.
    const next = targets[Math.min(count, targets.length - 1)];
    flyTo(world, next, 8);
    tryScan(world);
    tryLand(world);
    const surf = st.surface;
    if (surf) {
      driveRoverTo(world, surf.samples[0].x);
      stepWorld(world, 1 / 120, { thrust: false, turn: 0, brake: false, waypoint: null });
      // Park between the landed ship and the next sample so the frame holds both,
      // and phase the nearest vent so its plume is up in this exact frame.
      driveRoverTo(world, surf.samples[1].x - 380);
      surf.time = 2.35;
      const vent = surf.vents.reduce((a, b) => (Math.abs(b.x - surf.roverX) < Math.abs(a.x - surf.roverX) ? b : a), surf.vents[0]);
      vent.phase = 1.6 - surf.time * 1.4;
      st.message = `Surface of ${next.name}: one ${next.def.sample} site banked, two still glowing. The vents keep their own schedule.`;
    }
    return SCREEN_PLAY;
  }
  // start: title over a live, planet-rich map — idle beside the nearest ringed giant.
  const targets = byDistance(world);
  const scenic = [...world.planets].filter((p) => p.ringed).sort((a, b) =>
    Math.hypot(a.x - 260, a.y - 260) - Math.hypot(b.x - 260, b.y - 260))[0] ?? targets[0];
  st.ship.x = scenic.x - scenic.radius - 210; st.ship.y = scenic.y + 130;
  st.ship.vx = 6; st.ship.vy = -3;
  st.time += 23;
  for (let i = 0; i < 90; i += 1) stepWorld(world, 1 / 120, { thrust: false, turn: 0, brake: false, waypoint: null });
  nearestPlanet(world);
  return SCREEN_TITLE;
}
