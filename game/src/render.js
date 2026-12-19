// Scene renderer: perspective projection of the procedural valley,
// the runway, target rings and the aircraft (chase and cockpit views).

import { WORLD } from './config.js';
import { terrainHeight, groundColour, shade, hash2 } from './terrain.js';

export function makeCamera(plane, view, w, h) {
  const back = view === 'cockpit' ? 2 : 42;
  const lift = view === 'cockpit' ? 2.6 : 14;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    z: plane.z - Math.cos(plane.heading) * back,
    alt: plane.alt + lift,
    heading: plane.heading,
    pitch: plane.pitch * 0.82,
    roll: plane.roll * 0.86,
    cx: w / 2, cy: h * 0.46,
    focal: h * 1.02, w, h,
  };
}

export function project(cam, x, z, alt) {
  const dx = x - cam.x, dz = z - cam.z, up = alt - cam.alt;
  const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
  const forward = dx * sinH + dz * cosH;
  const right = dx * cosH - dz * sinH;
  const cosP = Math.cos(cam.pitch), sinP = Math.sin(cam.pitch);
  const depth = forward * cosP + up * sinP;
  if (depth < 9) return null;
  const upCam = up * cosP - forward * sinP;
  let sx = cam.cx + cam.focal * right / depth;
  let sy = cam.cy - cam.focal * upCam / depth;
  // Bank: the world rolls the other way around the flight-path marker.
  const cosR = Math.cos(-cam.roll), sinR = Math.sin(-cam.roll);
  const ox = sx - cam.cx, oy = sy - cam.cy;
  sx = cam.cx + ox * cosR - oy * sinR;
  sy = cam.cy + ox * sinR + oy * cosR;
  return { x: sx, y: sy, depth, scale: cam.focal / depth };
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, a, b, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function drawSky(ctx, cam, palette, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, cam.h * 0.72);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cam.w, cam.h);

  // Sun, placed by relative bearing so turns swing it across the sky.
  const sunBearing = 2.35 - cam.heading;
  const sunX = cam.cx + Math.sin(sunBearing) * cam.w * 0.85;
  const sunY = cam.h * 0.2 + Math.sin(cam.pitch) * cam.h * 0.4;
  if (Math.cos(sunBearing) > -0.25) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, cam.h * 0.34);
    glow.addColorStop(0, palette.sun);
    glow.addColorStop(0.12, 'rgba(255,240,190,0.85)');
    glow.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - cam.h * 0.34, sunY - cam.h * 0.34, cam.h * 0.68, cam.h * 0.68);
    ctx.beginPath();
    ctx.arc(sunX, sunY, cam.h * 0.032, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8dc';
    ctx.fill();
  }

  // Far ridge silhouette, scrolling with heading for parallax.
  ctx.beginPath();
  const horizon = cam.cy + Math.sin(cam.pitch) * cam.h * 0.55;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = cam.heading + (t - 0.5) * 1.9;
    const peak = Math.abs(Math.sin(a * 3.1)) * 0.1 + Math.abs(Math.sin(a * 7.7 + 2)) * 0.055;
    const y = horizon - cam.h * (0.045 + peak) + (t - 0.5) * Math.sin(-cam.roll) * cam.h * 0.5;
    const x = t * cam.w;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.lineTo(cam.w, cam.h);
  ctx.lineTo(0, cam.h);
  ctx.closePath();
  ctx.fillStyle = palette.haze;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Drifting cumulus billboards, wrapped around the aircraft.
  for (let i = 0; i < 26; i++) {
    const seed = hash2(i, 77);
    const wx = ((i * 613 + seed * 900 - cam.x) % 5200 + 5200) % 5200 - 2600 + cam.x;
    const wz = ((i * 947 + seed * 700 - cam.z) % 5200 + 5200) % 5200 - 2600 + cam.z;
    const p = project(cam, wx, wz, 980 + seed * 420);
    if (!p || p.depth > 4200) continue;
    const s = Math.min(190, p.scale * (90 + seed * 110));
    if (s < 7) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.62, 0.14, 0.66], [0.62, 0.12, 0.72], [0.1, -0.3, 0.62]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.42, s * r, s * r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,205,230,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + s * 0.2, s * 0.95, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
}

const ROWS = [-260, -90, 60, 210, 380, 580, 820, 1120, 1490, 1950, 2520, 3220, 4100];
const COLS = [-3000, -2200, -1620, -1180, -850, -590, -390, -230, -110, 0, 110, 230, 390, 590, 850, 1180, 1620, 2200, 3000];

export function drawTerrain(ctx, cam, plane, palette) {
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  const pointAt = (forward, lateral) => {
    const x = plane.x + sinH * forward + cosH * lateral;
    const z = plane.z + cosH * forward - sinH * lateral;
    return { x, z, h: terrainHeight(x, z) };
  };
  // Far rows first (painter's algorithm).
  for (let r = ROWS.length - 2; r >= 0; r--) {
    for (let c = 0; c < COLS.length - 1; c++) {
      const corners = [
        pointAt(ROWS[r], COLS[c]), pointAt(ROWS[r], COLS[c + 1]),
        pointAt(ROWS[r + 1], COLS[c + 1]), pointAt(ROWS[r + 1], COLS[c]),
      ];
      const projected = corners.map((p) => project(cam, p.x, p.z, p.h));
      if (projected.some((p) => !p)) continue;
      const mid = corners.reduce((a, p) => ({ x: a.x + p.x / 4, z: a.z + p.z / 4, h: a.h + p.h / 4 }), { x: 0, z: 0, h: 0 });
      const steep = Math.max(...corners.map((p) => p.h)) - Math.min(...corners.map((p) => p.h));
      const base = groundColour(mid.x, mid.z, mid.h, steep / 190, palette);
      // Sun shading from the quad's east-west tilt.
      const tilt = (corners[1].h + corners[2].h - corners[0].h - corners[3].h) / 260;
      poly(ctx, projected, shade(base, 0.92 + Math.max(-0.3, Math.min(0.34, tilt))));
      const depth = projected.reduce((a, p) => a + p.depth, 0) / 4;
      const fog = Math.min(0.78, Math.max(0, (depth - 900) / 3400));
      if (fog > 0.02) poly(ctx, projected, `${palette.fog}${fog})`);
    }
  }
}

export function drawTrees(ctx, cam, plane) {
  const cell = 95;
  const range = 1500;
  const startX = Math.floor((plane.x - range) / cell), endX = Math.floor((plane.x + range) / cell);
  const startZ = Math.floor((plane.z - range) / cell), endZ = Math.floor((plane.z + range) / cell);
  const trees = [];
  for (let ix = startX; ix <= endX; ix++) {
    for (let iz = startZ; iz <= endZ; iz++) {
      const density = hash2(ix, iz);
      if (density < 0.58) continue;
      const x = ix * cell + hash2(ix, iz + 40) * cell;
      const z = iz * cell + hash2(ix + 40, iz) * cell;
      const h = terrainHeight(x, z);
      if (h < 52 || h > 540) continue;
      if (Math.abs(x) < 190 && z > 2050 && z < 3450) continue; // airfield clear
      const p = project(cam, x, z, h);
      if (!p || p.depth < 55 || p.depth > 1750) continue;
      trees.push({ p, size: 11 + density * 9 });
    }
  }
  trees.sort((a, b) => b.p.depth - a.p.depth);
  for (const { p, size } of trees) {
    const s = Math.min(64, p.scale * size);
    if (s < 2.4) continue;
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(p.x - s * 0.045, p.y - s * 0.22, s * 0.09, s * 0.22);
    for (let tier = 0; tier < 3; tier++) {
      const wdt = s * (0.52 - tier * 0.13);
      const yBase = p.y - s * (0.16 + tier * 0.27);
      const yTop = yBase - s * 0.42;
      ctx.beginPath();
      ctx.moveTo(p.x - wdt, yBase);
      ctx.lineTo(p.x, yTop);
      ctx.lineTo(p.x + wdt, yBase);
      ctx.closePath();
      ctx.fillStyle = tier % 2 ? '#2e5d3a' : '#356b42';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x, yTop);
      ctx.lineTo(p.x + wdt, yBase);
      ctx.lineTo(p.x, yBase);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,240,190,0.16)';
      ctx.fill();
    }
  }
}

function box(ctx, cam, x, z, wdt, dep, height, wall, roof) {
  const ground = terrainHeight(x, z);
  const corners = [[-wdt / 2, -dep / 2], [wdt / 2, -dep / 2], [wdt / 2, dep / 2], [-wdt / 2, dep / 2]];
  const base = corners.map(([ox, oz]) => project(cam, x + ox, z + oz, ground));
  const top = corners.map(([ox, oz]) => project(cam, x + ox, z + oz, ground + height));
  if ([...base, ...top].some((p) => !p)) return;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    poly(ctx, [base[i], base[j], top[j], top[i]], shade(wall, i % 2 ? 0.82 : 1.02));
  }
  poly(ctx, top, roof);
}

export function drawAirfield(ctx, cam, time) {
  const r = WORLD.runway;
  const elev = r.elevation;
  // Apron and taxiway.
  const apron = [[40, 2480], [210, 2480], [210, 2860], [40, 2860]]
    .map(([x, z]) => project(cam, x, z, elev + 0.2));
  if (apron.every(Boolean)) poly(ctx, apron, '#6d7278');
  box(ctx, cam, 150, 2620, 96, 64, 22, '#b8c0c8', '#7d4a3a');   // hangar
  box(ctx, cam, 150, 2760, 76, 52, 18, '#a8b4be', '#5f6d7a');   // hangar 2
  box(ctx, cam, 118, 2920, 20, 20, 52, '#e8e2d4', '#3a4a5a');   // tower
  box(ctx, cam, -120, 2580, 54, 40, 14, '#c8b898', '#8a5a40');  // clubhouse

  // Runway slab.
  const slab = [[-r.halfWidth, r.zNear], [r.halfWidth, r.zNear], [r.halfWidth, r.zFar], [-r.halfWidth, r.zFar]]
    .map(([x, z]) => project(cam, x, z, elev + 0.4));
  if (!slab.every(Boolean)) return;
  poly(ctx, slab, '#3c4148');
  // Edge lines.
  for (const side of [-1, 1]) {
    const a = project(cam, side * (r.halfWidth - 1.6), r.zNear, elev + 0.6);
    const b = project(cam, side * (r.halfWidth - 1.6), r.zFar, elev + 0.6);
    if (a && b) line(ctx, a, b, '#f2f4f6', Math.max(1, a.scale * 0.7));
  }
  // Threshold piano keys.
  for (let i = 0; i < 8; i++) {
    const x = -r.halfWidth + 3.4 + i * 6.1;
    const stripe = [[x, r.zNear + 8], [x + 3.2, r.zNear + 8], [x + 3.2, r.zNear + 52], [x, r.zNear + 52]]
      .map(([sx, sz]) => project(cam, sx, sz, elev + 0.6));
    if (stripe.every(Boolean)) poly(ctx, stripe, '#ffffff');
  }
  // Centreline dashes and touchdown-zone marks.
  for (let z = r.zNear + 90; z < r.zFar - 40; z += 92) {
    const dash = [[-1.1, z], [1.1, z], [1.1, z + 42], [-1.1, z + 42]]
      .map(([x, sz]) => project(cam, x, sz, elev + 0.6));
    if (dash.every(Boolean)) poly(ctx, dash, '#ffffff');
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = r.zNear + 130 + i * 62;
      const mark = [[side * 9, z], [side * 15, z], [side * 15, z + 34], [side * 9, z + 34]]
        .map(([x, sz]) => project(cam, x, sz, elev + 0.6));
      if (mark.every(Boolean)) poly(ctx, mark, '#ffffff');
    }
  }
  // Runway designator.
  const numPos = project(cam, 0, r.zNear + 118, elev + 0.7);
  if (numPos && numPos.depth < 1500) {
    ctx.save();
    ctx.translate(numPos.x, numPos.y);
    ctx.rotate(-cam.roll);
    ctx.font = `800 ${Math.max(9, numPos.scale * 26)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText('36', 0, 0);
    ctx.restore();
  }
  // Edge + approach lights, PAPI.
  for (let z = r.zNear; z <= r.zFar; z += 100) {
    for (const side of [-1, 1]) {
      const p = project(cam, side * (r.halfWidth + 2.5), z, elev + 1.2);
      if (p && p.depth < 2200) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 1.1), 0, Math.PI * 2);
        ctx.fillStyle = '#ffe9a8';
        ctx.fill();
      }
    }
  }
  for (let i = 1; i <= 5; i++) {
    const p = project(cam, 0, r.zNear - i * 62, elev + 1.4);
    if (p && p.depth < 2200) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.3), 0, Math.PI * 2);
      ctx.fillStyle = Math.floor(time * 2 + i) % 5 === 0 ? '#ffffff' : '#7fd4ff';
      ctx.fill();
    }
  }
  for (let i = 0; i < 4; i++) {
    const p = project(cam, -r.halfWidth - 12 - i * 5, r.zNear + 190, elev + 1.6);
    if (p && p.depth < 1800) {
      ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4444';
      const s = Math.max(2.4, p.scale * 2.2);
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
  }
}

export function drawRings(ctx, cam, sortie, time) {
  const rings = sortie.mission.rings;
  // Draw far rings first.
  const order = rings.map((ring, i) => ({ ring, i }))
    .sort((a, b) => Math.abs(b.ring[1] - cam.z) - Math.abs(a.ring[1] - cam.z));
  for (const { ring, i } of order) {
    if (i < sortie.ringIndex) continue; // threaded rings vanish behind you
    const [rx, rz, ralt] = ring;
    const points = [];
    for (let k = 0; k <= 44; k++) {
      const a = k / 44 * Math.PI * 2;
      const p = project(cam, rx + Math.cos(a) * WORLD.ringRadius, rz, ralt + Math.sin(a) * WORLD.ringRadius);
      if (!p) { points.length = 0; break; }
      points.push(p);
    }
    if (!points.length) continue;
    const depth = points[0].depth;
    if (depth > 3800) continue;
    const isNext = i === sortie.ringIndex;
    const passed = i < sortie.ringIndex;
    const colour = passed ? 'rgba(90,220,140,0.35)'
      : isNext ? '#ffd23e' : 'rgba(110,220,255,0.55)';
    ctx.beginPath();
    points.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    if (isNext) {
      ctx.fillStyle = `rgba(255,210,62,${0.1 + Math.sin(time * 4) * 0.04})`;
      ctx.fill();
      ctx.shadowColor = '#ffb800';
      ctx.shadowBlur = 22;
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2, Math.min(15, points[0].scale * 3.4));
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Segment ticks so the ring reads as built, not drawn.
    if (isNext && depth < 1600) {
      ctx.fillStyle = '#fff3c4';
      for (let k = 0; k < 44; k += 4) {
        const p = points[k];
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.5), 0, Math.PI * 2);
        ctx.fill();
      }
      const top = project(cam, rx, rz, ralt + WORLD.ringRadius + 26 + Math.sin(time * 3) * 5);
      if (top) {
        ctx.beginPath();
        ctx.moveTo(top.x - 13, top.y);
        ctx.lineTo(top.x + 13, top.y);
        ctx.lineTo(top.x, top.y + 18);
        ctx.closePath();
        ctx.fillStyle = '#ffd23e';
        ctx.fill();
      }
    }
  }
  // Drop-zone target on the meadow.
  const target = sortie.mission.dropTarget;
  if (target && !sortie.crateDropped) {
    for (const radius of [target.radius, target.radius * 0.55]) {
      ctx.beginPath();
      let started = false;
      for (let k = 0; k <= 40; k++) {
        const a = k / 40 * Math.PI * 2;
        const x = target.x + Math.cos(a) * radius;
        const z = target.z + Math.sin(a) * radius;
        const p = project(cam, x, z, terrainHeight(x, z) + 1.5);
        if (!p) continue;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = '#ff5e7a';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
  // Falling crate under its little parachute.
  const crate = sortie.crate;
  if (crate) {
    const p = project(cam, crate.x, crate.z, crate.alt);
    if (p && p.depth < 2400) {
      const s = Math.max(3, Math.min(46, p.scale * 7));
      if (!crate.landed) {
        ctx.beginPath();
        ctx.arc(p.x, p.y - s * 1.5, s * 1.25, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#ff8a5e';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.4;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(p.x + side * s * 1.2, p.y - s * 1.5);
          ctx.lineTo(p.x + side * s * 0.4, p.y - s * 0.3);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(p.x - s * 0.45, p.y - s * 0.45, s * 0.9, s * 0.9);
      ctx.strokeStyle = '#6e4c24';
      ctx.strokeRect(p.x - s * 0.45, p.y - s * 0.45, s * 0.9, s * 0.9);
    }
  }
}
