// Starward Atlas entry point: wires input, simulation, sound and rendering; handles ?shot= scenes.
import { initAudio, SFX, toggleMute } from './audio.js';
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { cameraFor, drawGame, SCREEN_PLAY, SCREEN_TITLE, viewToWorld } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EVENT_HIT, EVENT_LAND, EVENT_LOSE, EVENT_SCAN, EVENT_WIN, stepWorld, tryLand, tryScan, tryUpgrade } from './world.js';

function playEvents(events, wasSurface) {
  // Translate the simulation's event bitmask into the synth's vocabulary.
  if (events & EVENT_WIN) SFX.win();
  else if (events & EVENT_LOSE) SFX.lose();
  if (events & EVENT_HIT) SFX.hit();
  if (events & EVENT_LAND) SFX.land();
  if (events & EVENT_SCAN) { if (wasSurface) SFX.sample(); else SFX.scan(); }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const world = createWorld(seed);
let screen = SCREEN_TITLE;
if (params.get('shot')) screen = stageShot(params.get('shot'), world);

let cam = cameraFor(world.state.ship);
const input = createInput(canvas, (vx, vy) => viewToWorld(cam, vx, vy));
input.onScan = () => { playEvents(tryScan(world), world.state.mode === 'surface'); };
input.onLand = () => { playEvents(tryLand(world), false); };
input.onUpgrade = (slot) => { const before = world.state.cores; tryUpgrade(world, slot); if (world.state.cores !== before) SFX.upgrade(); };
input.onAnyKey = () => {
  initAudio();
  if (screen === SCREEN_TITLE && !params.get('shot')) screen = SCREEN_PLAY;
};
input.onHudClick = (x, y) => {
  // HUD buttons live in the right panel below the star-chart strip (render.js drawHud):
  // SCAN around y 334–359, LAND / LIFT OFF around y 366–391. In surface mode the LAND
  // button lifts off, which tryLand already routes to tryLiftoff.
  initAudio();
  if (y > 328 && y < 362) input.onScan();
  else if (y >= 362 && y < 396) input.onLand();
  else SFX.click();
};
input.attach();
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') world.state.message = toggleMute() ? 'Sound muted (M to unmute).' : 'Sound on (M to mute).';
});

let last = performance.now(); let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000); last = now;
  if (screen === SCREEN_PLAY && !world.state.won && !world.state.lost) {
    accumulator += elapsed;
    const controls = input.poll();
    let events = 0;
    while (accumulator >= STEP) {
      events |= stepWorld(world, STEP, { ...controls, waypoint: input.waypoint });
      input.clearWaypointIfClose(world.state.ship);
      accumulator -= STEP;
    }
    if (events) playEvents(events, world.state.mode === 'surface');
    // The renderer draws the autopilot route line from state, so mirror the live waypoint in.
    world.state.waypoint = input.waypoint;
  }
  cam = cameraFor(world.state.ship);
  const active = world.state.won ? 'won' : world.state.lost ? 'lost' : screen;
  drawGame(ctx, world, active);
  if (status) status.textContent = world.state.message;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
