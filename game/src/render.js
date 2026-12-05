// Canvas rendering: star map, planets, ship with drift trail, HUD, captain's log, overlays.
import { GOAL, SHIP, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title', SCREEN_PLAY = 'play', SCREEN_WON = 'won', SCREEN_LOST = 'lost';
const MAP = { x: 16, y: 16, w: 948, h: 688 };
const PANEL = { x: 980, y: 16, w: 284, h: 688 };

export function cameraFor(ship) {
  return {
    x: Math.max(0, Math.min(WORLD.width - MAP.w, ship.x - MAP.w / 2)),
    y: Math.max(0, Math.min(WORLD.height - MAP.h, ship.y - MAP.h / 2)),
  };
}
export function viewToWorld(cam, vx, vy) { return { x: cam.x + (vx - MAP.x), y: cam.y + (vy - MAP.y) }; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function drawPlanet(ctx, p, sx, sy, t) {
  const pulse = 1 + Math.sin(t * 2 + p.id) * 0.03;
  const r = p.radius * pulse;
  const grad = ctx.createRadialGradient(sx - r * 0.4, sy - r * 0.4, r * 0.2, sx, sy, r);
  grad.addColorStop(0, p.def.ring); grad.addColorStop(1, p.def.color);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx - r * 0.25, sy - r * 0.1, r * 0.32, 0.4, 2.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(sx + r * 0.3, sy + r * 0.28, r * 0.22, 3.4, 5.4); ctx.stroke();
  for (let m = 0; m < p.moons; m += 1) {
    const a = t * 0.5 + m * 2.1 + p.id;
    ctx.fillStyle = '#cfd8e6';
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * (r + 16), sy + Math.sin(a) * (r + 16) * 0.55, 4, 0, 6.283); ctx.fill();
  }
  if (p.scanned) { ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, sy, r + 9, 0, 6.283); ctx.stroke(); }
  if (p.landed) {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center'; ctx.fillText('✓ CATALOGUED', sx, sy - r - 16);
  }
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(p.name, sx, sy + r + 40);
  ctx.fillStyle = p.scanned ? '#ffd88a' : '#8fa3c0'; ctx.font = '11px system-ui';
  ctx.fillText(p.scanned ? p.def.label : 'unscanned', sx, sy + r + 55);
}

export function drawGame(ctx, world, screen) {
  const st = world.state; const t = st.time;
  ctx.fillStyle = '#040812'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = cameraFor(st.ship);
  ctx.save(); roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14); ctx.clip();
  ctx.fillStyle = '#071426'; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  // Nebula washes
  for (let i = 0; i < 5; i += 1) {
    const nx = MAP.x + ((i * 613 + 180 - cam.x * 0.4) % (MAP.w + 300)) - 120;
    const ny = MAP.y + ((i * 389 + 120 - cam.y * 0.4) % (MAP.h + 200)) - 80;
    const g = ctx.createRadialGradient(nx, ny, 10, nx, ny, 190);
    g.addColorStop(0, i % 2 ? 'rgba(90,50,160,0.20)' : 'rgba(20,110,140,0.20)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(nx - 200, ny - 200, 400, 400);
  }
  for (const s of world.stars) {
    const sx = MAP.x + s.x - cam.x, sy = MAP.y + s.y - cam.y;
    if (sx < MAP.x || sx > MAP.x + MAP.w || sy < MAP.y || sy > MAP.y + MAP.h) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t + s.tw));
    ctx.fillStyle = '#dfeaff'; ctx.fillRect(sx, sy, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  // Port Serein base
  const bx = MAP.x + st.base.x - cam.x, by = MAP.y + st.base.y - cam.y;
  ctx.strokeStyle = '#5ff2e0'; ctx.lineWidth = 2;
  ctx.strokeRect(bx - 20, by - 20, 40, 40);
  ctx.fillStyle = '#5ff2e0'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('⚓ PORT SEREIN', bx, by - 28);
  ctx.fillText('base · upgrades · refit', bx, by + 36);
  for (const a of world.asteroids) {
    const sx = MAP.x + a.x - cam.x, sy = MAP.y + a.y - cam.y;
    if (sx < -30 || sx > MAP.x + MAP.w + 30 || sy < -30 || sy > MAP.y + MAP.h + 30) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.spin);
    ctx.fillStyle = '#8a7a68'; ctx.beginPath();
    for (let k = 0; k < 7; k += 1) { const ang = k / 7 * 6.283; const rr = a.r * (0.75 + ((k * 37) % 10) / 28); ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  for (const p of world.planets) {
    const sx = MAP.x + p.x - cam.x, sy = MAP.y + p.y - cam.y;
    if (sx < -90 || sx > MAP.x + MAP.w + 90 || sy < -90 || sy > MAP.y + MAP.h + 90) continue;
    drawPlanet(ctx, p, sx, sy, t);
  }
  // Scan ring on nearest
  const near = st.nearest;
  if (near && near.distance < st.scanRange + 80) {
    const sx = MAP.x + near.planet.x - cam.x, sy = MAP.y + near.planet.y - cam.y;
    ctx.strokeStyle = near.distance <= SHIP.landRange ? '#7dff8a' : '#ffd23d';
    ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, near.planet.radius + 24 + Math.sin(t * 3) * 3, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  }
  // Ship: Wayfinder, a white-and-teal survey dart with a visible thrust flame and drift trail.
  const ship = st.ship; const sx = MAP.x + ship.x - cam.x, sy = MAP.y + ship.y - cam.y;
  ctx.strokeStyle = 'rgba(95,242,224,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx - ship.vx * 0.35, sy - ship.vy * 0.35); ctx.lineTo(sx, sy); ctx.stroke();
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347'; ctx.beginPath();
    ctx.moveTo(-14, -5); ctx.lineTo(-26 - Math.random() * 8, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-10, -10); ctx.lineTo(-5, 0); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14b8a6'; ctx.beginPath(); ctx.arc(5, 0, 4.5, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('▲ WAYFINDER (you)', sx, sy - 24);
  ctx.restore();
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_WON) drawEnd(ctx, world, true);
  if (screen === SCREEN_LOST) drawEnd(ctx, world, false);
}

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = '#16233c'; ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 16);
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + 12);
}

export function drawHud(ctx, world) {
  const st = world.state;
  ctx.fillStyle = '#0b1526'; roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14); ctx.fill();
  ctx.strokeStyle = '#233656'; ctx.stroke();
  let y = PANEL.y + 34;
  ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('STARWARD ATLAS', PANEL.x + 16, y); y += 22;
  ctx.fillStyle = '#9fb4d8'; ctx.font = '12px system-ui';
  ctx.fillText('Survey ship Wayfinder · Sector Kestrel', PANEL.x + 16, y); y += 24;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px system-ui';
  ctx.fillText(`FUEL ${Math.ceil(st.fuel)}`, PANEL.x + 16, y); y += 8;
  bar(ctx, PANEL.x + 16, y, PANEL.w - 32, st.fuel / st.fuelMax, st.fuel < 25 ? '#ff5a5a' : '#38bdf8', `fuel ${Math.ceil(st.fuel)} / ${st.fuelMax}`); y += 28;
  bar(ctx, PANEL.x + 16, y, PANEL.w - 32, st.hull / 100, '#7dff8a', `hull ${Math.max(0, Math.round(st.hull))}%`); y += 30;
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(`◆ Data cores: ${st.cores}`, PANEL.x + 16, y); y += 22;
  ctx.fillText(`◎ Discoveries: ${st.discoveries} / ${GOAL.discoveries}`, PANEL.x + 16, y); y += 22;
  ctx.font = '12px system-ui'; ctx.fillStyle = '#9fb4d8';
  ctx.fillText(`Scans ${st.scans} · Landings ${st.landings} · Day ${Math.floor(st.time / 30) + 1}`, PANEL.x + 16, y); y += 20;
  const near = st.nearest;
  if (near) {
    ctx.fillStyle = near.planet.scanned ? '#ffd88a' : '#cfe0ff'; ctx.font = 'bold 13px system-ui';
    ctx.fillText(`Nearest: ${near.planet.name} — ${Math.round(near.distance)}m`, PANEL.x + 16, y); y += 18;
    ctx.font = '12px system-ui'; ctx.fillStyle = '#9fb4d8';
    ctx.fillText(near.planet.scanned ? `${near.planet.def.label} · ${near.planet.def.sample}` : 'Unscanned — press E inside the ring', PANEL.x + 16, y); y += 22;
  }
  // Buttons (also clickable)
  const buttons = [
    ['SCAN  [E]  — 3 fuel', '#1d4ed8'], ['LAND  [F]  — 2 fuel', '#0f766e'],
    ['UPGRADES AT BASE: 1 Tank · 2 Scanner · 3 Engine', '#6d28d9'],
  ];
  for (const [label, color] of buttons) {
    ctx.fillStyle = color; roundRect(ctx, PANEL.x + 16, y, PANEL.w - 32, 26, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui';
    ctx.fillText(label, PANEL.x + 24, y + 17); y += 34;
  }
  ctx.fillStyle = '#ffd88a'; ctx.font = '12px system-ui';
  const msgLines = wrap(st.message, 38);
  for (const line of msgLines.slice(0, 3)) { ctx.fillText(line, PANEL.x + 16, y); y += 16; }
  y += 8;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px system-ui';
  ctx.fillText("📖 CAPTAIN'S LOG — DISCOVERIES", PANEL.x + 16, y); y += 6;
  ctx.strokeStyle = '#233656'; ctx.beginPath(); ctx.moveTo(PANEL.x + 16, y); ctx.lineTo(PANEL.x + PANEL.w - 16, y); ctx.stroke(); y += 18;
  ctx.font = '11px system-ui';
  for (const entry of st.log) {
    const lines = wrap(`• ${entry.text}`, 40);
    ctx.fillStyle = '#cfe0ff';
    for (const line of lines.slice(0, 3)) { ctx.fillText(line, PANEL.x + 16, y); y += 14; }
    y += 5;
    if (y > PANEL.y + PANEL.h - 44) break;
  }
  ctx.fillStyle = '#7e93b8'; ctx.font = '11px system-ui';
  ctx.fillText('W/↑ thrust · A/D turn · S brake', PANEL.x + 16, PANEL.y + PANEL.h - 24);
  ctx.fillText('Click map = autopilot waypoint', PANEL.x + 16, PANEL.y + PANEL.h - 10);
}

function wrap(text, width) {
  const words = String(text).split(' '); const lines = []; let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > width) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2,6,18,0.72)'; ctx.fillRect(16, 16, 948, 688);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 58px system-ui';
  ctx.fillText('STARWARD ATLAS', 490, 250);
  ctx.fillStyle = '#eaf2ff'; ctx.font = '20px system-ui';
  ctx.fillText('Sixteen uncharted worlds. One small ship. A blank map.', 490, 292);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd2f5';
  ctx.fillText('Fly with W A S D or click the map · Scan with E · Land with F', 490, 340);
  ctx.fillText('Catalogue 10 discoveries before fuel or hull runs out.', 490, 368);
  ctx.fillText('Gas giants give fuel. Relic worlds hide rich data cores. Asteroids bite.', 490, 396);
  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 19px system-ui';
  ctx.fillText('— Press any key or click to launch the Wayfinder —', 490, 452);
  ctx.textAlign = 'left';
}
function drawEnd(ctx, world, won) {
  const st = world.state;
  ctx.fillStyle = 'rgba(2,6,18,0.78)'; ctx.fillRect(16, 16, 948, 688);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dff8a' : '#ff7a7a'; ctx.font = 'bold 46px system-ui';
  ctx.fillText(won ? 'ATLAS COMPLETE!' : 'SIGNAL LOST', 490, 260);
  ctx.fillStyle = '#eaf2ff'; ctx.font = '18px system-ui';
  ctx.fillText(won ? `You catalogued ${st.discoveries} discoveries and mapped Sector Kestrel.` : st.loseReason, 490, 306);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd2f5';
  ctx.fillText(`Landings ${st.landings} · Scans ${st.scans} · Data cores banked ${st.cores} · Fuel left ${Math.ceil(st.fuel)}`, 490, 344);
  ctx.fillText('Refresh the page to fly a new sector.', 490, 380);
  ctx.textAlign = 'left';
}
