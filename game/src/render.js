// Canvas rendering: a dense star map (sun, comet, anomalies, ringed and banded worlds),
// walkable planet surfaces, the HUD with its star-chart strip, captain's log, and overlays.
import { COMET, GOAL, SHIP, SUN, SURFACE, VIEW, WORLD } from './config.js';
import { makeRandom, range } from './random.js';
import { cometAt, nearestAnomaly, terrainY } from './world.js';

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

function planetFeatures(ctx, p, sx, sy, r) {
  // Kind-specific surface detail, drawn clipped to the disc, seeded per planet so it never flickers.
  const rnd = makeRandom(p.seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.clip();
  const kind = p.def.kind;
  if (kind === 'gas' || kind === 'storm') {
    for (let b = 0; b < p.bands + 3; b += 1) {
      const by = sy - r + (b + 0.5) * (2 * r / (p.bands + 3));
      ctx.fillStyle = b % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(30,10,60,0.18)';
      ctx.fillRect(sx - r, by - r / (p.bands + 3) * 0.5, 2 * r, r / (p.bands + 3));
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx + r * 0.25, sy + r * 0.15, r * 0.28, 0.3, 2.4); ctx.stroke();
    if (kind === 'storm') {
      ctx.strokeStyle = 'rgba(230,220,255,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      let lx = sx - r * 0.3, ly = sy - r * 0.4;
      ctx.moveTo(lx, ly);
      for (let k = 0; k < 4; k += 1) { lx += r * 0.09; ly += r * 0.16; ctx.lineTo(lx, ly); lx += r * 0.07; ctx.lineTo(lx, ly); }
      ctx.stroke();
    }
  } else if (kind === 'ocean' || kind === 'verdant' || kind === 'fungal') {
    for (let b = 0; b < 7; b += 1) {
      const bx = sx + range(rnd, -0.7, 0.7) * r, by = sy + range(rnd, -0.7, 0.7) * r, br = range(rnd, 0.16, 0.34) * r;
      ctx.fillStyle = kind === 'ocean' ? 'rgba(255,255,255,0.20)' : 'rgba(0,60,20,0.22)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill();
    }
    if (kind === 'fungal') {
      ctx.fillStyle = 'rgba(240,255,190,0.85)';
      for (let d = 0; d < 12; d += 1) { ctx.beginPath(); ctx.arc(sx + range(rnd, -0.8, 0.8) * r, sy + range(rnd, -0.8, 0.8) * r, 1.8, 0, 6.283); ctx.fill(); }
    }
    if (kind === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(sx - r * 0.35, sy - r * 0.4, r * 0.22, r * 0.1, -0.6, 0, 6.283); ctx.fill();
    }
  } else if (kind === 'ice' || kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(sx, sy - r * 0.92, r * 0.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let d = 0; d < 14; d += 1) { ctx.fillRect(sx + range(rnd, -0.85, 0.85) * r, sy + range(rnd, -0.85, 0.85) * r, 2, 2); }
    if (kind === 'crystal') {
      ctx.fillStyle = p.def.ring;
      for (let sIdx = 0; sIdx < 6; sIdx += 1) {
        const a = rnd() * 6.28, bx = sx + Math.cos(a) * r * 0.92, by = sy + Math.sin(a) * r * 0.92;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * 12, by + Math.sin(a) * 12); ctx.lineTo(bx + Math.cos(a + 1.9) * 6, by + Math.sin(a + 1.9) * 6); ctx.closePath(); ctx.fill();
      }
    }
  } else if (kind === 'lava') {
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 1.8;
    for (let c = 0; c < 5; c += 1) {
      let px = sx + range(rnd, -0.7, 0.7) * r, py = sy + range(rnd, -0.7, 0.7) * r;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let k = 0; k < 4; k += 1) { px += range(rnd, -0.25, 0.25) * r; py += range(rnd, 0.05, 0.3) * r; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r);
    glow.addColorStop(0, 'rgba(255,120,40,0.25)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
  } else if (kind === 'desert') {
    ctx.strokeStyle = 'rgba(120,60,10,0.35)'; ctx.lineWidth = 2;
    for (let d = 0; d < 4; d += 1) { ctx.beginPath(); ctx.arc(sx + range(rnd, -0.5, 0.5) * r, sy + range(rnd, -0.4, 0.6) * r, range(rnd, 0.2, 0.45) * r, 0.2, 2.6); ctx.stroke(); }
  } else if (kind === 'relic') {
    ctx.strokeStyle = 'rgba(60,40,0,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, 0, 6.283); ctx.stroke();
    for (let gIdx = 0; gIdx < 8; gIdx += 1) {
      const a = gIdx / 8 * 6.283 + p.seed % 1;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * r * 0.68, sy + Math.sin(a) * r * 0.68);
      ctx.lineTo(sx + Math.cos(a) * r * 0.8, sy + Math.sin(a) * r * 0.8); ctx.stroke();
    }
  }
  // Terminator: the night side falls away from Kestrel Prime.
  const shade = ctx.createLinearGradient(sx - r, sy, sx + r, sy);
  shade.addColorStop(0, 'rgba(0,0,10,0)');
  shade.addColorStop(0.62, 'rgba(0,0,10,0.06)');
  shade.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = shade; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
  ctx.restore();
}

function drawPlanet(ctx, p, sx, sy, t) {
  const r = p.radius * (1 + Math.sin(t * 2 + p.id) * 0.02);
  // Atmosphere halo
  const halo = ctx.createRadialGradient(sx, sy, r * 0.9, sx, sy, r * 1.55);
  halo.addColorStop(0, 'rgba(0,0,0,0)'); halo.addColorStop(0.82, 'rgba(0,0,0,0)');
  halo.addColorStop(0.93, p.def.ring + '55'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, r * 1.55, 0, 6.283); ctx.fill();
  // Ring system (back half)
  if (p.ringed) {
    ctx.strokeStyle = p.def.ring + 'aa'; ctx.lineWidth = Math.max(3, r * 0.14);
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.7, r * 0.5, -0.35, Math.PI, 2 * Math.PI); ctx.stroke();
  }
  const grad = ctx.createRadialGradient(sx - r * 0.4, sy - r * 0.4, r * 0.2, sx, sy, r);
  grad.addColorStop(0, p.def.ring); grad.addColorStop(1, p.def.color);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.fill();
  planetFeatures(ctx, p, sx, sy, r);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx - r * 0.25, sy - r * 0.1, r * 0.3, 0.4, 2.2); ctx.stroke();
  if (p.ringed) {
    ctx.strokeStyle = p.def.ring + 'cc'; ctx.lineWidth = Math.max(3, r * 0.14);
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.7, r * 0.5, -0.35, 0, Math.PI); ctx.stroke();
  }
  for (let m = 0; m < p.moons; m += 1) {
    const a = t * 0.5 + m * 2.1 + p.id;
    const mx = sx + Math.cos(a) * (r + 18), my = sy + Math.sin(a) * (r + 18) * 0.55;
    const mg = ctx.createRadialGradient(mx - 2, my - 2, 1, mx, my, 6);
    mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, '#8fa3c0');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, 6.283); ctx.fill();
  }
  if (p.scanned) { ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, sy, r + 9, 0, 6.283); ctx.stroke(); }
  if (p.landed) {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center'; ctx.fillText('✓ CATALOGUED', sx, sy - r - 18);
  }
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(p.name, sx, sy + r + 42);
  ctx.fillStyle = p.scanned ? '#ffd88a' : '#8fa3c0'; ctx.font = '11px system-ui';
  ctx.fillText(p.scanned ? p.def.label : 'unscanned', sx, sy + r + 57);
}

function drawAnomaly(ctx, a, sx, sy, t) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.4 + a.id * 2);
  ctx.save(); ctx.translate(sx, sy);
  if (a.def.kind === 'derelict') {
    ctx.rotate(0.5 + Math.sin(t * 0.3 + a.id) * 0.05);
    ctx.fillStyle = '#7d8aa0'; ctx.fillRect(-34, -9, 68, 18);
    ctx.fillStyle = '#57637a'; ctx.fillRect(-10, -20, 22, 11); ctx.fillRect(-44, -5, 12, 10);
    ctx.fillStyle = '#ffd23d'; ctx.globalAlpha = pulse;
    ctx.fillRect(18, -3, 5, 5); ctx.fillRect(-30, 2, 4, 4); ctx.globalAlpha = 1;
  } else if (a.def.kind === 'gate') {
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 5;
    ctx.globalAlpha = 0.55 + 0.4 * pulse;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 22, t % 6.283, t % 6.283 + 4.2); ctx.stroke();
    ctx.fillStyle = '#8a6d1f'; ctx.fillRect(-38, -6, 8, 44); ctx.fillRect(30, -6, 8, 44);
  } else {
    ctx.strokeStyle = '#ff5ad2'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + 0.4 * pulse;
    ctx.beginPath();
    let px = -8, py = -34; ctx.moveTo(px, py);
    for (let k = 0; k < 6; k += 1) { px += (k % 2 ? -13 : 13); py += 12; ctx.lineTo(px, py); }
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,90,210,0.3)'; ctx.lineWidth = 8; ctx.stroke();
  }
  ctx.restore();
  if (a.scanned) { ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 6.283); ctx.stroke(); }
  ctx.fillStyle = '#ffb7ec'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('◆ ANOMALY', sx, sy - 52);
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 13px system-ui';
  ctx.fillText(a.def.label, sx, sy + 62);
  ctx.fillStyle = a.scanned ? '#ffd88a' : '#8fa3c0'; ctx.font = '11px system-ui';
  ctx.fillText(a.scanned ? 'catalogued' : 'unknown signal — scan it', sx, sy + 77);
}

function drawSpace(ctx, world, screen) {
  const st = world.state; const t = st.time;
  const cam = cameraFor(st.ship);
  ctx.save(); roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14); ctx.clip();
  ctx.fillStyle = '#071426'; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  // Layered nebulae in teal, violet, magenta and ember.
  const nebulae = [
    [180, 120, 210, 'rgba(20,110,140,0.22)'], [613, 260, 240, 'rgba(90,50,160,0.22)'],
    [1050, 90, 190, 'rgba(190,60,140,0.15)'], [300, 480, 220, 'rgba(200,110,40,0.13)'],
    [820, 520, 230, 'rgba(30,140,120,0.18)'], [130, 640, 180, 'rgba(70,60,190,0.18)'],
    [1150, 430, 200, 'rgba(120,40,160,0.16)'], [560, 130, 170, 'rgba(40,90,190,0.16)'],
  ];
  for (const [ox, oy, rad, color] of nebulae) {
    const nx = MAP.x + ((ox - cam.x * 0.4) % (MAP.w + 340)) - 140;
    const ny = MAP.y + ((oy - cam.y * 0.4) % (MAP.h + 240)) - 100;
    const g = ctx.createRadialGradient(nx, ny, 10, nx, ny, rad);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(nx - rad - 20, ny - rad - 20, 2 * rad + 40, 2 * rad + 40);
  }
  for (const s of world.stars) {
    const sx = MAP.x + s.x - cam.x, sy = MAP.y + s.y - cam.y;
    if (sx < MAP.x || sx > MAP.x + MAP.w || sy < MAP.y || sy > MAP.y + MAP.h) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t + s.tw));
    ctx.fillStyle = s.color; ctx.fillRect(sx, sy, s.s, s.s);
    if (s.s > 2) { ctx.fillRect(sx - 2.5, sy + 0.7, s.s + 5, 0.8); ctx.fillRect(sx + 0.7, sy - 2.5, 0.8, s.s + 5); }
  }
  ctx.globalAlpha = 1;
  // Kestrel Prime, the sector star.
  {
    const sx = MAP.x + SUN.x - cam.x, sy = MAP.y + SUN.y - cam.y;
    if (sx > -260 && sx < MAP.x + MAP.w + 260 && sy > -260 && sy < MAP.y + MAP.h + 260) {
      const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
      g.addColorStop(0, 'rgba(255,236,170,0.85)'); g.addColorStop(0.18, 'rgba(255,190,80,0.4)'); g.addColorStop(1, 'rgba(255,160,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 190, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(SUN.label, sx, sy + 58);
    }
  }
  // Comet Vesper on its long crossing.
  {
    const c = cometAt(t);
    const sx = MAP.x + c.x - cam.x, sy = MAP.y + c.y - cam.y;
    if (sx > -320 && sx < MAP.x + MAP.w + 60 && sy > -80 && sy < MAP.y + MAP.h + 80) {
      const tail = ctx.createLinearGradient(sx, sy, sx - 190, sy - 52);
      tail.addColorStop(0, 'rgba(190,240,255,0.75)'); tail.addColorStop(1, 'rgba(190,240,255,0)');
      ctx.strokeStyle = tail; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 190, sy - 52); ctx.stroke();
      ctx.fillStyle = '#eafcff'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#bfeaff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(COMET.label.toUpperCase(), sx, sy - 18);
    }
  }
  // Port Serein base: a proper little station now, ring, dock arms and a beacon.
  const bx = MAP.x + st.base.x - cam.x, by = MAP.y + st.base.y - cam.y;
  ctx.save(); ctx.translate(bx, by);
  ctx.strokeStyle = '#5ff2e0'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(95,242,224,0.55)';
  ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(t * 2) * 2, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#123a36'; ctx.fillRect(-7, -7, 14, 14);
  ctx.fillStyle = '#5ff2e0'; ctx.fillRect(-26, -2, 10, 4); ctx.fillRect(16, -2, 10, 4); ctx.fillRect(-2, -26, 4, 10); ctx.fillRect(-2, 16, 4, 10);
  ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ffd23d' : '#7a5c00'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5ff2e0'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('⚓ PORT SEREIN', bx, by - 46);
  ctx.fillStyle = '#8fd8cf'; ctx.font = '11px system-ui';
  ctx.fillText('base · upgrades · refit', bx, by + 54);
  for (const a of world.asteroids) {
    const sx = MAP.x + a.x - cam.x, sy = MAP.y + a.y - cam.y;
    if (sx < -30 || sx > MAP.x + MAP.w + 30 || sy < -30 || sy > MAP.y + MAP.h + 30) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.spin);
    const ag = ctx.createRadialGradient(-a.r * 0.3, -a.r * 0.3, 2, 0, 0, a.r * 1.2);
    ag.addColorStop(0, '#b39d83'); ag.addColorStop(1, '#6e5c49');
    ctx.fillStyle = ag; ctx.beginPath();
    for (let k = 0; k < 7; k += 1) { const ang = k / 7 * 6.283; const rr = a.r * (0.75 + ((k * 37) % 10) / 28); ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  for (const a of world.anomalies) {
    const sx = MAP.x + a.x - cam.x, sy = MAP.y + a.y - cam.y;
    if (sx < -90 || sx > MAP.x + MAP.w + 90 || sy < -90 || sy > MAP.y + MAP.h + 90) continue;
    drawAnomaly(ctx, a, sx, sy, t);
  }
  for (const p of world.planets) {
    const sx = MAP.x + p.x - cam.x, sy = MAP.y + p.y - cam.y;
    if (sx < -110 || sx > MAP.x + MAP.w + 110 || sy < -110 || sy > MAP.y + MAP.h + 110) continue;
    drawPlanet(ctx, p, sx, sy, t);
  }
  // Scanner sweep + range ring on the nearest unscanned world.
  const near = st.nearest;
  if (near && near.distance < st.scanRange + 80) {
    const sx = MAP.x + near.planet.x - cam.x, sy = MAP.y + near.planet.y - cam.y;
    const shipSx = MAP.x + st.ship.x - cam.x, shipSy = MAP.y + st.ship.y - cam.y;
    if (!near.planet.scanned) {
      const ang = Math.atan2(sy - shipSy, sx - shipSx);
      const sweep = (t * 1.6) % 1.2 - 0.6;
      ctx.fillStyle = 'rgba(95,242,224,0.13)';
      ctx.beginPath(); ctx.moveTo(shipSx, shipSy);
      ctx.arc(shipSx, shipSy, st.scanRange + near.planet.radius, ang + sweep - 0.22, ang + sweep + 0.22);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = near.distance <= SHIP.landRange ? '#7dff8a' : '#ffd23d';
    ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, near.planet.radius + 24 + Math.sin(t * 3) * 3, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  }
  // Autopilot route line to the clicked waypoint.
  const ship = st.ship; const sx = MAP.x + ship.x - cam.x, sy = MAP.y + ship.y - cam.y;
  if (st.waypoint) {
    const wx = MAP.x + st.waypoint.x - cam.x, wy = MAP.y + st.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(56,189,248,0.65)'; ctx.setLineDash([4, 7]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(wx, wy); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(wx - 7, wy - 7); ctx.lineTo(wx + 7, wy + 7); ctx.moveTo(wx + 7, wy - 7); ctx.lineTo(wx - 7, wy + 7); ctx.stroke();
  }
  // Shooting stars: brief deterministic streaks on a slow cycle, pure theatre.
  for (let k = 0; k < 2; k += 1) {
    const cycle = (t + k * 37) % 23;
    if (cycle < 0.9) {
      const hx = MAP.x + ((k * 431 + 140 - cam.x * 0.6) % (MAP.w - 160)) + 60;
      const hy = MAP.y + ((k * 197 + 70 - cam.y * 0.6) % 260) + 20;
      const prog = cycle / 0.9;
      ctx.strokeStyle = `rgba(220,240,255,${0.7 * (1 - prog)})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx + prog * 130, hy + prog * 44);
      ctx.lineTo(hx + prog * 130 - 34, hy + prog * 44 - 12); ctx.stroke();
    }
  }
  // Engine exhaust particles behind the ship.
  for (const pt of st.particles) {
    const px = MAP.x + pt.x - cam.x, py = MAP.y + pt.y - cam.y;
    ctx.fillStyle = pt.life > 0.3 ? 'rgba(255,179,71,0.8)' : 'rgba(95,242,224,0.55)';
    ctx.beginPath(); ctx.arc(px, py, 1.4 + pt.life * 2.6, 0, 6.283); ctx.fill();
  }
  // The Wayfinder herself: white-and-teal survey dart, thrust flame, drift trail.
  ctx.strokeStyle = 'rgba(95,242,224,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx - ship.vx * 0.35, sy - ship.vy * 0.35); ctx.lineTo(sx, sy); ctx.stroke();
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347'; ctx.beginPath();
    ctx.moveTo(-14, -5); ctx.lineTo(-26 - Math.random() * 8, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath();
    ctx.moveTo(-13, -2.5); ctx.lineTo(-19 - Math.random() * 4, 0); ctx.lineTo(-13, 2.5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-10, -10); ctx.lineTo(-5, 0); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14b8a6'; ctx.beginPath(); ctx.arc(5, 0, 4.5, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('▲ WAYFINDER (you)', sx, sy - 24);
  drawMinimap(ctx, world, cam);
  ctx.restore();
}

function drawMinimap(ctx, world, cam) {
  // The whole sector at a glance, bottom-left of the map: worlds as coloured dots
  // (bright once surveyed), anomalies as pink diamonds, the ship as a white pip,
  // and a rectangle showing exactly what the main camera is looking at.
  const st = world.state;
  const mw = 188, mh = 122, mx = MAP.x + 14, my = MAP.y + MAP.h - mh - 14;
  const kx = mw / WORLD.width, ky = mh / WORLD.height;
  ctx.fillStyle = 'rgba(4,10,24,0.82)'; roundRect(ctx, mx, my, mw, mh, 8); ctx.fill();
  ctx.strokeStyle = '#2c4a7d'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#9fb4d8'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('SECTOR CHART', mx + 8, my + 13);
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(mx + SUN.x * kx, my + SUN.y * ky, 3, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#5ff2e0'; ctx.fillRect(mx + st.base.x * kx - 2.5, my + st.base.y * ky - 2.5, 5, 5);
  for (const a of world.anomalies) {
    const ax = mx + a.x * kx, ay = my + a.y * ky;
    ctx.fillStyle = a.scanned ? '#ffd23d' : '#ff5ad2';
    ctx.beginPath(); ctx.moveTo(ax, ay - 3.4); ctx.lineTo(ax + 3.4, ay); ctx.lineTo(ax, ay + 3.4); ctx.lineTo(ax - 3.4, ay); ctx.closePath(); ctx.fill();
  }
  for (const p of world.planets) {
    ctx.fillStyle = p.landed ? '#ffffff' : p.scanned ? p.def.ring : p.def.color + '99';
    ctx.beginPath(); ctx.arc(mx + p.x * kx, my + p.y * ky, p.landed ? 3 : 2.3, 0, 6.283); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(mx + cam.x * kx, my + cam.y * ky, MAP.w * kx, MAP.h * ky);
  const hx = mx + st.ship.x * kx, hy = my + st.ship.y * ky;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(hx, hy - 4.6); ctx.lineTo(hx + 3.4, hy + 3); ctx.lineTo(hx - 3.4, hy + 3); ctx.closePath(); ctx.fill();
}

function drawSurface(ctx, world) {
  const st = world.state; const surf = st.surface; const p = surf.planet;
  const camX = Math.max(0, Math.min(SURFACE.width - MAP.w, surf.roverX - MAP.w / 2));
  ctx.save(); roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14); ctx.clip();
  // Sky in the world's own palette, a low sun and the home star's glare.
  const sky = ctx.createLinearGradient(0, MAP.y, 0, MAP.y + MAP.h);
  sky.addColorStop(0, p.def.sky[0]); sky.addColorStop(0.75, p.def.sky[1] + '33'); sky.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = sky; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  const rndSky = makeRandom(surf.seed + 11);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i += 1) {
    const sx = MAP.x + ((rndSky() * SURFACE.width - camX * 0.3) % MAP.w + MAP.w) % MAP.w;
    ctx.globalAlpha = 0.25 + rndSky() * 0.5; ctx.fillRect(sx, MAP.y + rndSky() * 210, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  // The parent star low over the ridge, tinted by the world's sky.
  const sunX = MAP.x + 690 - camX * 0.25, sunY = MAP.y + 128;
  const sg = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 130);
  sg.addColorStop(0, p.def.sky[1]); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.8; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff7dd'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 6.283); ctx.fill();
  // A ringed sibling world hanging in the sky.
  ctx.fillStyle = p.def.ring + '66'; ctx.beginPath(); ctx.arc(MAP.x + 190 - camX * 0.2, MAP.y + 92, 30, 0, 6.283); ctx.fill();
  ctx.strokeStyle = p.def.ring + '88'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(MAP.x + 190 - camX * 0.2, MAP.y + 92, 52, 14, -0.3, 0, 6.283); ctx.stroke();
  // Parallax ridges in the world's colours.
  for (const [par, lift, alpha] of [[0.45, 150, 0.35], [0.7, 96, 0.55]]) {
    ctx.fillStyle = p.def.color; ctx.globalAlpha = alpha; ctx.beginPath();
    ctx.moveTo(MAP.x, MAP.y + MAP.h);
    const rr = makeRandom(surf.seed + (par === 0.45 ? 21 : 31));
    for (let x = 0; x <= MAP.w; x += 60) {
      const wx = x + camX * par;
      ctx.lineTo(MAP.x + x, MAP.y + 430 - lift - Math.abs(Math.sin(wx * 0.011 + rr() * 0)) * 60 - rr() * 26);
    }
    ctx.lineTo(MAP.x + MAP.w, MAP.y + MAP.h); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  // Terrain.
  ctx.beginPath(); ctx.moveTo(MAP.x, MAP.y + MAP.h);
  for (let x = 0; x <= MAP.w; x += 16) ctx.lineTo(MAP.x + x, MAP.y + terrainY(surf, x + camX));
  ctx.lineTo(MAP.x + MAP.w, MAP.y + MAP.h); ctx.closePath();
  const tg = ctx.createLinearGradient(0, MAP.y + 380, 0, MAP.y + MAP.h);
  tg.addColorStop(0, p.def.color); tg.addColorStop(1, '#101827');
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = p.def.ring; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= MAP.w; x += 16) { const y = MAP.y + terrainY(surf, x + camX); if (x === 0) ctx.moveTo(MAP.x + x, y); else ctx.lineTo(MAP.x + x, y); }
  ctx.stroke();
  const rndTex = makeRandom(surf.seed + 41);
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 130; i += 1) {
    const wx = rndTex() * SURFACE.width;
    const sx = MAP.x + wx - camX; if (sx < MAP.x || sx > MAP.x + MAP.w) continue;
    ctx.fillRect(sx, MAP.y + terrainY(surf, wx) + 8 + rndTex() * 150, 2.4, 2.4);
  }
  // Vents with timed plumes.
  for (const v of surf.vents) {
    const vx = MAP.x + v.x - camX; if (vx < MAP.x - 60 || vx > MAP.x + MAP.w + 60) continue;
    const vy = MAP.y + terrainY(surf, v.x);
    const erupting = Math.sin(surf.time * 1.4 + v.phase) > 0.86;
    ctx.fillStyle = '#2b3448'; ctx.beginPath();
    ctx.moveTo(vx - 15, vy + 2); ctx.lineTo(vx - 5, vy - 16); ctx.lineTo(vx + 5, vy - 16); ctx.lineTo(vx + 15, vy + 2); ctx.closePath(); ctx.fill();
    if (erupting) {
      const pg = ctx.createLinearGradient(0, vy - 16, 0, vy - 120);
      pg.addColorStop(0, p.def.ring); pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(vx - 6, vy - 14); ctx.lineTo(vx, vy - 118); ctx.lineTo(vx + 6, vy - 14); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  // Sample sites: glowing growths of the world's sample, pulsing until collected.
  for (const s of surf.samples) {
    const sx = MAP.x + s.x - camX; if (sx < MAP.x - 40 || sx > MAP.x + MAP.w + 40) continue;
    const sy = MAP.y + terrainY(surf, s.x);
    if (s.got) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 6, sy - 14); ctx.lineTo(sx + 6, sy - 2); ctx.moveTo(sx + 6, sy - 14); ctx.lineTo(sx - 6, sy - 2); ctx.stroke();
      continue;
    }
    const pulse = 1 + Math.sin(surf.time * 3 + s.x) * 0.15;
    const gg = ctx.createRadialGradient(sx, sy - 14, 2, sx, sy - 14, 30 * pulse);
    gg.addColorStop(0, p.def.ring); gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.arc(sx, sy - 14, 30 * pulse, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = p.def.ring;
    ctx.beginPath(); ctx.moveTo(sx, sy - 30 * pulse); ctx.lineTo(sx + 8, sy - 8); ctx.lineTo(sx, sy - 2); ctx.lineTo(sx - 8, sy - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SAMPLE', sx, sy - 40 * pulse);
  }
  // The landed Wayfinder, legs down, beacon blinking, ramp out.
  {
    const lx = MAP.x + surf.shipX - camX, ly = MAP.y + terrainY(surf, surf.shipX);
    ctx.strokeStyle = '#9fb4d8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx - 12, ly - 22); ctx.lineTo(lx - 22, ly); ctx.moveTo(lx + 12, ly - 22); ctx.lineTo(lx + 22, ly); ctx.stroke();
    ctx.fillStyle = '#f4f8ff'; ctx.beginPath();
    ctx.moveTo(lx + 30, ly - 26); ctx.lineTo(lx - 18, ly - 38); ctx.lineTo(lx - 12, ly - 26); ctx.lineTo(lx - 18, ly - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14b8a6'; ctx.beginPath(); ctx.arc(lx + 6, ly - 26, 5, 0, 6.283); ctx.fill();
    ctx.fillStyle = Math.sin(surf.time * 5) > 0 ? '#ffd23d' : '#6b5410';
    ctx.beginPath(); ctx.arc(lx - 14, ly - 40, 3, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('WAYFINDER', lx, ly - 48);
  }
  // The rover: six-wheel sampler with a headlight cone in the drive direction.
  {
    const rx = MAP.x + surf.roverX - camX, ry = MAP.y + terrainY(surf, surf.roverX);
    const cone = ctx.createLinearGradient(rx, ry - 16, rx + surf.roverDir * 90, ry - 6);
    cone.addColorStop(0, 'rgba(255,240,180,0.35)'); cone.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = cone; ctx.beginPath();
    ctx.moveTo(rx + surf.roverDir * 10, ry - 18); ctx.lineTo(rx + surf.roverDir * 95, ry - 26); ctx.lineTo(rx + surf.roverDir * 95, ry + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8eefc'; roundRect(ctx, rx - 16, ry - 24, 32, 13, 4); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(rx - 3, ry - 31, 7, 8);
    ctx.strokeStyle = '#e8eefc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx + 6, ry - 30); ctx.lineTo(rx + 13, ry - 38); ctx.stroke();
    ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(rx + 14, ry - 39, 2.6, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#1c2740';
    for (const wx of [-11, 0, 11]) { ctx.beginPath(); ctx.arc(rx + wx, ry - 8, 5.5, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('▼ ROVER', rx, ry - 48);
  }
  // Surface banner: where you are, what to do, how the survey stands.
  const got = surf.samples.filter((s) => s.got).length;
  ctx.fillStyle = 'rgba(4,10,24,0.78)'; roundRect(ctx, MAP.x + 14, MAP.y + 14, 560, 64, 10); ctx.fill();
  ctx.fillStyle = p.def.ring; ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`SURFACE — ${p.name.toUpperCase()} · ${p.def.label.toUpperCase()}`, MAP.x + 28, MAP.y + 40);
  ctx.fillStyle = '#eaf2ff'; ctx.font = '13px system-ui';
  ctx.fillText(`Samples ${got}/${SURFACE.samplesPerWorld} · ${p.def.sample} · A/D drive · F lift off · vents scorch the rover`, MAP.x + 28, MAP.y + 63);
  ctx.restore();
}

export function drawGame(ctx, world, screen) {
  const st = world.state;
  ctx.fillStyle = '#040812'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (st.mode === 'surface' && st.surface) drawSurface(ctx, world);
  else drawSpace(ctx, world, screen);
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

function drawChart(ctx, world, x, y, w) {
  const st = world.state;
  ctx.fillStyle = '#9fb4d8'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`STAR CHART — ${world.planets.filter((p) => p.landed).length}/16 SURVEYED · ${st.anomaliesFound}/3 ANOMALIES`, x, y);
  y += 8;
  world.planets.forEach((p, i) => {
    const cx = x + (i % 8) * ((w - 8) / 8) + 12, cy = y + Math.floor(i / 8) * 27 + 12;
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 6.283);
    if (p.landed) { ctx.fillStyle = p.def.color; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke(); }
    else if (p.scanned) { ctx.fillStyle = p.def.color + '88'; ctx.fill(); ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 1.6; ctx.stroke(); }
    else { ctx.fillStyle = '#1a2742'; ctx.fill(); ctx.strokeStyle = '#3b517a'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = p.landed || p.scanned ? '#0b1526' : '#5f779e'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(p.landed ? '✓' : p.name[0], cx, cy + 3.5);
  });
  ctx.textAlign = 'left';
  // Discovery progress pips toward the goal of 10.
  const py = y + 62;
  for (let i = 0; i < GOAL.discoveries; i += 1) {
    ctx.fillStyle = i < st.discoveries ? '#7dff8a' : '#22345a';
    roundRect(ctx, x + i * ((w - 6) / GOAL.discoveries), py, (w - 6) / GOAL.discoveries - 5, 8, 3); ctx.fill();
  }
  return py + 16;
}

export function drawHud(ctx, world) {
  const st = world.state;
  ctx.fillStyle = '#0b1526'; roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14); ctx.fill();
  ctx.strokeStyle = '#233656'; ctx.stroke();
  let y = PANEL.y + 32;
  ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('STARWARD ATLAS', PANEL.x + 16, y); y += 20;
  ctx.fillStyle = '#9fb4d8'; ctx.font = '12px system-ui';
  ctx.fillText('Survey ship Wayfinder · Sector Kestrel', PANEL.x + 16, y); y += 22;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 29px system-ui';
  ctx.fillText(`FUEL ${Math.ceil(st.fuel)}`, PANEL.x + 16, y); y += 7;
  bar(ctx, PANEL.x + 16, y, PANEL.w - 32, st.fuel / st.fuelMax, st.fuel < 25 ? '#ff5a5a' : '#38bdf8', `fuel ${Math.ceil(st.fuel)} / ${st.fuelMax}`); y += 26;
  bar(ctx, PANEL.x + 16, y, PANEL.w - 32, st.hull / 100, '#7dff8a', `hull ${Math.max(0, Math.round(st.hull))}%`); y += 28;
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`◆ Data cores: ${st.cores}`, PANEL.x + 16, y); y += 20;
  ctx.fillText(`◎ Discoveries: ${st.discoveries} / ${GOAL.discoveries}`, PANEL.x + 16, y); y += 14;
  y = drawChart(ctx, world, PANEL.x + 16, y, PANEL.w - 32);
  ctx.font = '12px system-ui'; ctx.fillStyle = '#9fb4d8';
  ctx.fillText(`Scans ${st.scans} · Landings ${st.landings} · Day ${Math.floor(st.time / 30) + 1}`, PANEL.x + 16, y); y += 19;
  const near = st.nearest;
  if (near && st.mode === 'space') {
    ctx.fillStyle = near.planet.scanned ? '#ffd88a' : '#cfe0ff'; ctx.font = 'bold 13px system-ui';
    ctx.fillText(`Nearest: ${near.planet.name} — ${Math.round(near.distance)}m`, PANEL.x + 16, y); y += 17;
    ctx.font = '12px system-ui'; ctx.fillStyle = '#9fb4d8';
    const na = nearestAnomaly(world);
    const anomalyHint = na && !na.anomaly.scanned && na.distance < 190 ? ` · ◆ ${na.anomaly.def.label} ${Math.round(na.distance)}m` : '';
    ctx.fillText((near.planet.scanned ? `${near.planet.def.label} · ${near.planet.def.sample}` : 'Unscanned — press E inside the ring') + anomalyHint, PANEL.x + 16, y); y += 20;
  }
  const buttons = st.mode === 'surface'
    ? [['DRIVE  [A/D]  — rover', '#0f766e'], ['LIFT OFF  [F]  — return to orbit', '#1d4ed8'], ['SAMPLES ARE THE CORES: gather all 3', '#6d28d9']]
    : [['SCAN  [E]  — 3 fuel', '#1d4ed8'], ['LAND  [F]  — 2 fuel · walk the surface', '#0f766e'], ['UPGRADES: 1 Tank · 2 Scanner · 3 Engine', '#6d28d9']];
  for (const [label, color] of buttons) {
    ctx.fillStyle = color; roundRect(ctx, PANEL.x + 16, y, PANEL.w - 32, 25, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui';
    ctx.fillText(label, PANEL.x + 24, y + 16); y += 32;
  }
  ctx.fillStyle = '#ffd88a'; ctx.font = '12px system-ui';
  y += 5;
  const msgLines = wrap(st.message, 38);
  for (const line of msgLines.slice(0, 2)) { ctx.fillText(line, PANEL.x + 16, y); y += 15; }
  y += 6;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px system-ui';
  ctx.fillText("📖 CAPTAIN'S LOG — DISCOVERIES", PANEL.x + 16, y); y += 5;
  ctx.strokeStyle = '#233656'; ctx.beginPath(); ctx.moveTo(PANEL.x + 16, y); ctx.lineTo(PANEL.x + PANEL.w - 16, y); ctx.stroke(); y += 16;
  ctx.font = '11px system-ui';
  for (const entry of st.log) {
    const lines = wrap(`• ${entry.text}`, 40);
    ctx.fillStyle = '#cfe0ff';
    for (const line of lines.slice(0, 2)) { ctx.fillText(line, PANEL.x + 16, y); y += 13; }
    y += 4;
    if (y > PANEL.y + PANEL.h - 58) break;
  }
  ctx.fillStyle = '#7e93b8'; ctx.font = '11px system-ui';
  ctx.fillText(st.mode === 'surface' ? 'A/D drive rover · F lift off' : 'W/↑ thrust · A/D turn · S brake', PANEL.x + 16, PANEL.y + PANEL.h - 22);
  ctx.fillText(st.mode === 'surface' ? 'Gather every sample before you leave' : 'Click map = autopilot waypoint', PANEL.x + 16, PANEL.y + PANEL.h - 9);
}

function wrap(text, width) {
  const words = String(text).split(' '); const lines = []; let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > width) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2,6,18,0.55)'; ctx.fillRect(16, 16, 948, 688);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 60px system-ui';
  ctx.fillText('STARWARD ATLAS', 490, 238);
  ctx.fillStyle = '#5ff2e0'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('· DEEP CHART EDITION ·', 490, 268);
  ctx.fillStyle = '#eaf2ff'; ctx.font = '20px system-ui';
  ctx.fillText('Sixteen uncharted worlds. One small ship. A blank map.', 490, 306);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd2f5';
  ctx.fillText('16 worlds · 10 biomes · ringed giants · 3 anomalies · a comet · walkable surfaces', 490, 348);
  ctx.fillText('Fly with W A S D or click the map · Scan with E · Land with F and drive the rover', 490, 376);
  ctx.fillText('Catalogue 10 discoveries before fuel or hull runs out.', 490, 404);
  ctx.fillText('Gas giants give fuel. Relic worlds hide rich data cores. Asteroids bite.', 490, 432);
  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 19px system-ui';
  ctx.fillText('— Press any key or click to launch the Wayfinder —', 490, 486);
  ctx.textAlign = 'left';
}
function drawEnd(ctx, world, won) {
  const st = world.state;
  ctx.fillStyle = 'rgba(2,6,18,0.72)'; ctx.fillRect(16, 16, 948, 688);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dff8a' : '#ff7a7a'; ctx.font = 'bold 46px system-ui';
  ctx.fillText(won ? 'ATLAS COMPLETE!' : 'SIGNAL LOST', 490, 252);
  ctx.fillStyle = '#eaf2ff'; ctx.font = '18px system-ui';
  ctx.fillText(won ? `You catalogued ${st.discoveries} discoveries and mapped Sector Kestrel.` : st.loseReason, 490, 298);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd2f5';
  ctx.fillText(`Worlds surveyed ${world.planets.filter((p) => p.landed).length} · Anomalies ${st.anomaliesFound} · Landings ${st.landings} · Scans ${st.scans}`, 490, 336);
  ctx.fillText(`Data cores banked ${st.cores} · Fuel left ${Math.ceil(st.fuel)} · Hull ${Math.max(0, Math.round(st.hull))}%`, 490, 364);
  ctx.fillText('Refresh the page to fly a new sector.', 490, 400);
  ctx.textAlign = 'left';
}
