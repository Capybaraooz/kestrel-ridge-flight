// Instruments and HUD: compass tape, speed and altitude tapes,
// the six-pack of gauges, mission card and objective marker.

import { headingDegrees } from './aircraft.js';
import { formatClock, nextObjective } from './missions.js';
import { terrainHeight } from './terrain.js';

const INK = '#eaf6ff';
const PANEL = 'rgba(13,22,34,0.78)';
const ACCENT = '#ffd23e';

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawCompass(ctx, plane, w) {
  const cx = w / 2, y = 34, width = Math.min(520, w * 0.52);
  panel(ctx, cx - width / 2, 12, width, 44, 10);
  const heading = headingDegrees(plane);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - width / 2 + 6, 14, width - 12, 40);
  ctx.clip();
  const pxPerDeg = width / 110;
  for (let raw = Math.floor((heading - 70) / 5) * 5; raw <= heading + 70; raw += 5) {
    const d = raw - heading;
    const value = ((raw % 360) + 360) % 360;
    const x = cx + d * pxPerDeg;
    const major = value % 30 === 0;
    ctx.beginPath();
    ctx.moveTo(x, 50);
    ctx.lineTo(x, major ? 36 : 43);
    ctx.strokeStyle = 'rgba(234,246,255,0.75)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.stroke();
    if (major) {
      const label = value === 0 ? 'N' : value === 90 ? 'E' : value === 180 ? 'S'
        : value === 270 ? 'W' : String(value / 10).padStart(2, '0');
      text(ctx, label, x, 27, 15, value % 90 === 0 ? ACCENT : INK, 'center', 800);
    }
  }
  ctx.restore();
  // Lubber line and digital heading.
  ctx.beginPath();
  ctx.moveTo(cx - 9, 56);
  ctx.lineTo(cx + 9, 56);
  ctx.lineTo(cx, 44);
  ctx.closePath();
  ctx.fillStyle = ACCENT;
  ctx.fill();
  panel(ctx, cx - 44, 60, 88, 30, 8);
  text(ctx, `HDG ${String(heading).padStart(3, '0')}°`, cx, 76, 16, ACCENT, 'center', 800);
  void y;
}

function tape(ctx, x, cy, value, step, label, unit, colour) {
  const height = 300, width = 86;
  panel(ctx, x, cy - height / 2, width, height, 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, cy - height / 2 + 3, width - 6, height - 6);
  ctx.clip();
  const pxPerUnit = height / (step * 7);
  const first = Math.floor((value - step * 3.6) / step) * step;
  for (let v = first; v <= value + step * 3.6; v += step) {
    if (v < 0) continue;
    const y = cy + (value - v) * pxPerUnit;
    ctx.beginPath();
    ctx.moveTo(x + width - 18, y);
    ctx.lineTo(x + width - 5, y);
    ctx.strokeStyle = 'rgba(234,246,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, String(Math.round(v)), x + width - 24, y, 14, INK, 'right', 650);
  }
  ctx.restore();
  // Current-value window.
  ctx.beginPath();
  ctx.roundRect(x + 6, cy - 21, width - 12, 42, 8);
  ctx.fillStyle = colour;
  ctx.fill();
  text(ctx, `${Math.round(value)}`, x + width / 2, cy - 4, 24, '#10161f', 'center', 850);
  text(ctx, unit, x + width / 2, cy + 13, 11, '#10161f', 'center', 800);
  text(ctx, label, x + width / 2, cy + height / 2 - 14, 11, 'rgba(234,246,255,0.75)', 'center', 800);
}

export function drawTapes(ctx, plane, w, h) {
  const cy = h * 0.5;
  tape(ctx, 18, cy, plane.speed, 20, 'AIRSPEED', 'knots', plane.stalled ? '#ff5e5e' : ACCENT);
  tape(ctx, w - 104, cy, plane.alt * 3.281, 200, 'ALTITUDE', 'feet', '#8fe3ff');
  // Vertical-speed readout under the altitude tape.
  const vs = Math.round(plane.verticalSpeed * 196.85 / 50) * 50;
  panel(ctx, w - 104, cy + 162, 86, 34, 8);
  text(ctx, `${vs >= 0 ? '▲' : '▼'} ${Math.abs(vs)}`, w - 61, cy + 180, 15,
    vs < -700 ? '#ff8a7a' : INK, 'center', 800);
  // Radar altitude under the speed tape.
  const agl = Math.max(0, Math.round((plane.alt - terrainHeight(plane.x, plane.z)) * 3.281));
  panel(ctx, 18, cy + 162, 86, 34, 8);
  text(ctx, `AGL ${agl}`, 61, cy + 180, 14, agl < 220 ? '#ffb35e' : INK, 'center', 800);
}

function gauge(ctx, cx, cy, r, fraction, label, value, colour) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#131c28';
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,220,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    ctx.lineTo(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93);
    ctx.strokeStyle = 'rgba(234,246,255,0.8)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.min(1, Math.max(0, fraction)) * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = '#eaf6ff';
  ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, Math.max(9, r * 0.24), 'rgba(234,246,255,0.85)', 'center', 750);
  text(ctx, value, cx, cy - r * 0.42, Math.max(10, r * 0.3), colour, 'center', 850);
}

function attitude(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll);
  const pitchPx = plane.pitch * r * 1.5;
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 1.6, pitchPx - 1.6, r * 3.2, 3.2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(180,220,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy);
  ctx.lineTo(cx - r * 0.18, cy);
  ctx.lineTo(cx - r * 0.18, cy + r * 0.14);
  ctx.moveTo(cx + r * 0.62, cy);
  ctx.lineTo(cx + r * 0.18, cy);
  ctx.lineTo(cx + r * 0.18, cy + r * 0.14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = ACCENT;
  ctx.fill();
}

export function drawInstrumentPanel(ctx, plane, w, h, cockpit) {
  const panelH = cockpit ? h * 0.27 : h * 0.185;
  const y = h - panelH;
  const grad = ctx.createLinearGradient(0, y, 0, h);
  grad.addColorStop(0, cockpit ? '#232b35' : 'rgba(19,28,40,0.88)');
  grad.addColorStop(1, cockpit ? '#12181f' : 'rgba(10,16,24,0.94)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, y + panelH * 0.32);
  ctx.quadraticCurveTo(w / 2, y - panelH * 0.14, w, y + panelH * 0.32);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const cy = y + panelH * 0.56;
  const r = Math.min(panelH * 0.36, w * 0.052);
  const cx = w / 2;
  const gap = r * 2.45;
  gauge(ctx, cx - gap * 2, cy, r, plane.speed / 220, 'KNOTS', String(Math.round(plane.speed)), '#8fe3ff');
  attitude(ctx, cx - gap, cy, r, plane);
  gauge(ctx, cx, cy, r, (plane.alt * 3.281 % 1000) / 1000, 'ALT ×1000FT',
    (plane.alt * 3.281 / 1000).toFixed(1), '#8fe3ff');
  gauge(ctx, cx + gap, cy, r, plane.throttle, 'THROTTLE', `${Math.round(plane.throttle * 100)}%`, ACCENT);
  gauge(ctx, cx + gap * 2, cy, r, plane.fuel / 100, 'FUEL', `${Math.round(plane.fuel)}%`,
    plane.fuel < 15 ? '#ff5e5e' : '#7ee787');

  // Annunciators: gear, flaps, stall, damage.
  const lamps = [
    ['GEAR', plane.gear ? '#2ee66b' : 'rgba(255,255,255,0.22)'],
    ['FLAPS', plane.flaps ? '#ffd23e' : 'rgba(255,255,255,0.22)'],
    ['STALL', plane.stalled ? '#ff3b30' : 'rgba(255,255,255,0.22)'],
    ['DMG', plane.damage > 4 ? '#ff8a3d' : 'rgba(255,255,255,0.22)'],
  ];
  lamps.forEach(([label, colour], i) => {
    const x = cx - gap * 2 + i * (r * 1.28) - r * 0.4;
    const ly = y + panelH * 0.13;
    ctx.beginPath();
    ctx.roundRect(x, ly, r * 1.14, 21, 5);
    ctx.fillStyle = colour;
    ctx.fill();
    text(ctx, label, x + r * 0.57, ly + 11, 11, '#10161f', 'center', 850);
  });
  if (plane.damage > 4) {
    text(ctx, `damage ${Math.round(plane.damage)}%`, cx + gap * 2, y + panelH * 0.16, 13, '#ff8a3d', 'center', 800);
  }
}

export function drawMissionCard(ctx, sortie, w) {
  const x = 18, y = 66, width = Math.min(360, w * 0.34);
  panel(ctx, x, y, width, 104, 14);
  text(ctx, sortie.mission.name.toUpperCase(), x + 16, y + 24, 15, ACCENT, 'left', 850);
  const objective = nextObjective(sortie);
  text(ctx, objective.label, x + 16, y + 50, 19, INK, 'left', 800);
  // Ring progress pips.
  sortie.mission.rings.forEach((_, i) => {
    ctx.beginPath();
    ctx.arc(x + 22 + i * 24, y + 78, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < sortie.ringsHit ? '#2ee66b' : i === sortie.ringIndex ? ACCENT : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();
  });
  text(ctx, `SCORE ${sortie.score}`, x + width - 16, y + 24, 16, INK, 'right', 850);
  text(ctx, formatClock(sortie.elapsed), x + width - 16, y + 50, 17, '#8fe3ff', 'right', 800);
  if (sortie.mission.dropTarget) {
    text(ctx, sortie.crateDropped ? 'crate away' : 'crate aboard (X)', x + width - 16, y + 78, 13, '#ffb35e', 'right', 750);
  }
}

export function drawObjectiveMarker(ctx, plane, sortie, w, h, projectFn, cam) {
  const objective = nextObjective(sortie);
  const dist = Math.hypot(objective.x - plane.x, objective.z - plane.z, objective.alt - plane.alt);
  const p = projectFn(cam, objective.x, objective.z, objective.alt);
  const margin = 90;
  let mx, my, offscreen = false;
  if (p && p.x > margin && p.x < w - margin && p.y > 110 && p.y < h - 190) {
    mx = p.x; my = p.y;
  } else {
    offscreen = true;
    const bearing = Math.atan2(objective.x - plane.x, objective.z - plane.z);
    let rel = bearing - plane.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    mx = w / 2 + Math.sin(rel) * w * 0.38;
    my = h * 0.4 - Math.max(-1, Math.min(1, (objective.alt - plane.alt) / 260)) * h * 0.16;
    mx = Math.max(margin, Math.min(w - margin, mx));
    my = Math.max(120, Math.min(h - 210, my));
  }
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  const label = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
  panel(ctx, mx - 42, my + 20, 84, 26, 7);
  text(ctx, label, mx, my + 34, 14, ACCENT, 'center', 850);
  void offscreen;
}

export function drawMessage(ctx, sortie, w, h) {
  if (sortie.elapsed > sortie.messageUntil || !sortie.message) return;
  const width = Math.min(780, w * 0.78);
  panel(ctx, w / 2 - width / 2, h * 0.252, width, 44, 12);
  let size = 19;
  ctx.font = `750 ${size}px system-ui, sans-serif`;
  while (ctx.measureText(sortie.message).width > width - 36 && size > 12) {
    size -= 1;
    ctx.font = `750 ${size}px system-ui, sans-serif`;
  }
  text(ctx, sortie.message, w / 2, h * 0.252 + 23, size, INK, 'center', 750);
}

export function drawFlightPathMarker(ctx, plane, w, h) {
  const x = w / 2 + Math.sin(plane.roll) * 26;
  const y = h * 0.46 - plane.pitch * h * 0.16 + plane.verticalSpeed * 1.1;
  ctx.strokeStyle = 'rgba(126,231,135,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x - 14, y);
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + 30, y);
  ctx.moveTo(x, y - 13);
  ctx.lineTo(x, y - 24);
  ctx.stroke();
}
