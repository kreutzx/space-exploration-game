// Starward Atlas entry point: wires input, simulation and rendering; handles ?shot= scenes.
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { cameraFor, drawGame, SCREEN_PLAY, SCREEN_TITLE, viewToWorld } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld, tryLand, tryScan, tryUpgrade } from './world.js';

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
input.onScan = () => { tryScan(world); };
input.onLand = () => { tryLand(world); };
input.onUpgrade = (slot) => { tryUpgrade(world, slot); };
input.onAnyKey = () => { if (screen === SCREEN_TITLE && !params.get('shot')) screen = SCREEN_PLAY; };
input.onHudClick = (x, y) => {
  // HUD buttons live in the right panel below the star-chart strip (render.js drawHud):
  // SCAN around y 334–359, LAND / LIFT OFF around y 366–391. In surface mode the LAND
  // button lifts off, which tryLand already routes to tryLiftoff.
  if (y > 328 && y < 362) tryScan(world);
  else if (y >= 362 && y < 396) tryLand(world);
};
input.attach();

let last = performance.now(); let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000); last = now;
  if (screen === SCREEN_PLAY && !world.state.won && !world.state.lost) {
    accumulator += elapsed;
    const controls = input.poll();
    while (accumulator >= STEP) {
      stepWorld(world, STEP, { ...controls, waypoint: input.waypoint });
      input.clearWaypointIfClose(world.state.ship);
      accumulator -= STEP;
    }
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
