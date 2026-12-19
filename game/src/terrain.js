// Procedural valley terrain: a river floor between two ridges,
// flattened where the runway and the meadow target sit.

import { WORLD } from './config.js';

function ridgeNoise(x, z) {
  // Layered ridged sines — deterministic, no tables, craggy crests.
  let h = 0;
  h += Math.abs(Math.sin(x * 0.0016 + Math.sin(z * 0.0011) * 2.1)) * 340;
  h += Math.abs(Math.sin(z * 0.0023 - x * 0.0009 + 1.7)) * 210;
  h += Math.abs(Math.sin((x + z) * 0.0042 + 0.6)) * 92;
  h += Math.sin(x * 0.011 + z * 0.007) * 16;
  h += Math.sin(x * 0.031 - z * 0.019) * 5;
  return h;
}

export function riverCenterX(z) {
  return Math.sin(z * 0.00055) * 420 + Math.sin(z * 0.0017 + 2.0) * 130;
}

function smoothstep(a, b, t) {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

export function terrainHeight(x, z) {
  const valley = Math.abs(x - riverCenterX(z));
  // Valley floor near the river, walls rising to the ridges.
  const wall = smoothstep(330, 1950, valley);
  let h = 34 + wall * wall * 640 + ridgeNoise(x, z) * (0.08 + wall * 0.72);
  // A shoulder of high ground far behind the start keeps the horizon honest.
  h += smoothstep(-2600, -4200, z) * 260;
  h += smoothstep(3600, 5200, z) * 420;

  // Flatten the airfield plateau around the runway.
  const r = WORLD.runway;
  const dx = Math.max(0, Math.abs(x - r.x) - 130);
  const dz = Math.max(0, Math.max(r.zNear - 260 - z, z - (r.zFar + 260)));
  const airfield = smoothstep(0, 520, Math.hypot(dx, dz));
  h = r.elevation + (h - r.elevation) * airfield;

  // Flatten the courier meadow.
  const mx = x + 180, mz = z - 1850;
  const meadow = smoothstep(120, 460, Math.hypot(mx, mz));
  h = 58 + (h - 58) * meadow;
  return h;
}

export function isOnRunway(x, z) {
  const r = WORLD.runway;
  return Math.abs(x - r.x) <= r.halfWidth && z >= r.zNear && z <= r.zFar;
}

export function hash2(a, b) {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Colour for one terrain quad, by height, steepness and land use.
export function groundColour(x, z, h, steep, palette) {
  const riverDist = Math.abs(x - riverCenterX(z));
  if (riverDist < 52 && h < 120) return palette.river;
  if (h > 730) return palette.snow;
  if (steep > 0.85 || h > 540) {
    return palette.rock[Math.floor(hash2(x >> 7, z >> 7) * palette.rock.length)];
  }
  if (h < 105 && steep < 0.16) {
    // Patchwork fields on the valley floor.
    const cell = hash2(Math.floor(x / 260), Math.floor(z / 260));
    return palette.field[Math.floor(cell * palette.field.length)];
  }
  const cell = hash2(Math.floor(x / 170), Math.floor(z / 170));
  return palette.grass[Math.floor(cell * palette.grass.length)];
}

export function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}
