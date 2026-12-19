// Kestrel Ridge — an original canyon flight game.
// Shared constants, palettes and the three sorties a pilot can fly.

export const WORLD = {
  runway: { x: 0, zNear: 2350, zFar: 3150, halfWidth: 31, elevation: 42 },
  ceiling: 2400,
  stallSpeed: 52,          // knots; below this the wing stops flying
  maxSpeed: 212,
  ringRadius: 46,
};

export const PALETTES = {
  dawn: {
    skyTop: '#2e5f9e', skyMid: '#7fb2dd', skyLow: '#f6c98b', sun: '#fff3c4',
    fog: 'rgba(246,201,139,', haze: '#e8c9a0',
    grass: ['#5d8a4a', '#6f9a52', '#87a856', '#4c7a42'],
    rock: ['#8a7358', '#77644e', '#9a8266'], snow: '#f4f7fb',
    field: ['#c9a959', '#a8b45e', '#7fa653', '#d9bc72', '#8fae5f'],
    river: '#3f8fc2',
  },
  noon: {
    skyTop: '#2563b8', skyMid: '#63a8e8', skyLow: '#cfe9f7', sun: '#fffbe8',
    fog: 'rgba(207,233,247,', haze: '#c4dfef',
    grass: ['#4f8a44', '#5f9a4c', '#79a854', '#41763c'],
    rock: ['#8d7960', '#7a6752', '#9c8769'], snow: '#ffffff',
    field: ['#d3b25c', '#b0ba60', '#86aa54', '#e0c476', '#96b261'],
    river: '#2f8fd0',
  },
  dusk: {
    skyTop: '#33356e', skyMid: '#8a5f9e', skyLow: '#ff9e5e', sun: '#ffd9a0',
    fog: 'rgba(255,158,94,', haze: '#d99a78',
    grass: ['#4a6b44', '#557a4a', '#6b8a52', '#3e5f3e'],
    rock: ['#7a5f52', '#68504a', '#8a6d5c'], snow: '#f2d9e8',
    field: ['#b08d4e', '#8f9a54', '#6f8a4e', '#c2a05e', '#7d9a58'],
    river: '#4a7fb8',
  },
};

// Each sortie: where you start, which rings to thread, and how it ends.
export const MISSIONS = [
  {
    id: 'ring-run',
    name: 'Sortie 1 · Ring Run',
    brief: 'Thread 8 gold rings down the valley, then land on runway 36.',
    palette: 'dawn',
    start: { x: -260, z: -1500, alt: 520, heading: 14, speed: 118, throttle: 0.62 },
    fuel: 100,
    rings: [
      [-180, -950, 500], [-40, -420, 455], [150, 60, 520], [90, 560, 430],
      [-140, 1020, 480], [-60, 1480, 390], [70, 1880, 330], [10, 2180, 260],
    ],
    finish: 'land',
  },
  {
    id: 'canyon-courier',
    name: 'Sortie 2 · Canyon Courier',
    brief: 'Stay low through 6 canyon gates, drop the crate (X) on the meadow target, then land.',
    palette: 'noon',
    start: { x: 420, z: -1700, alt: 380, heading: -12, speed: 126, throttle: 0.7 },
    fuel: 82,
    rings: [
      [300, -1150, 330], [120, -620, 290], [-160, -120, 320],
      [-260, 420, 275], [-90, 940, 310], [120, 1420, 285],
    ],
    dropTarget: { x: -180, z: 1850, radius: 90 },
    finish: 'drop-then-land',
  },
  {
    id: 'sunset-approach',
    name: 'Sortie 3 · Sunset Approach',
    brief: 'One ring at dusk, then a greaser: slow, aligned, gentle sink on runway 36.',
    palette: 'dusk',
    start: { x: -520, z: 500, alt: 640, heading: 38, speed: 104, throttle: 0.45 },
    fuel: 64,
    rings: [[-240, 1250, 470], [-60, 1850, 330]],
    finish: 'land',
  },
];

export const CONTROLS = [
  ['↑ / ↓', 'pitch (nose down / up)'],
  ['← / → or A / D', 'bank and turn'],
  ['Shift / Ctrl', 'throttle up / down'],
  ['Mouse', 'hold and drag to steer'],
  ['F', 'flaps (slower, steadier approach)'],
  ['G', 'landing gear'],
  ['X', 'drop cargo crate'],
  ['C', 'chase / cockpit camera'],
  ['1 · 2 · 3', 'choose sortie'],
  ['R', 'restart sortie'],
  ['P', 'pause'],
  ['M', 'mute'],
];
