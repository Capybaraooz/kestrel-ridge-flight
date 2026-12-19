// Kestrel Ridge — game loop, screens and sortie management.
// Thread the gold rings, mind your fuel, and grease the landing.

import { MISSIONS, PALETTES, CONTROLS } from './config.js';
import { makeAircraft, stepAircraft, gradeLanding } from './aircraft.js';
import { makeSortie, stepSortie, dropCrate, finishSortie } from './missions.js';
import { makeCamera, project, drawSky, drawTerrain, drawTrees, drawAirfield, drawRings } from './render.js';
import { drawChasePlane, drawCockpitFrame } from './plane-view.js';
import {
  drawCompass, drawTapes, drawInstrumentPanel, drawMissionCard,
  drawObjectiveMarker, drawMessage, drawFlightPathMarker,
} from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = makeAudio();

let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(1.6, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  screen: 'title', // title | flying | paused | finished
  missionIndex: 0,
  plane: null,
  sortie: null,
  view: 'chase',
  time: 0,
  landedTimer: 0,
  landingGrade: null,
  stallBeepAt: 0,
};

function startSortie(index) {
  game.missionIndex = index;
  const mission = MISSIONS[index];
  game.plane = makeAircraft(mission.start, mission.fuel);
  game.sortie = makeSortie(mission);
  game.landedTimer = 0;
  game.landingGrade = null;
  game.screen = 'flying';
  statusEl.textContent = `${mission.name}. ${mission.brief}`;
}

function setupShot(name) {
  // Deterministic scenes for the entry screenshots: real game states,
  // frozen mid-sortie so each frame shows a different phase of flight.
  const scenes = {
    cover: { mission: 0, view: 'chase', ringIndex: 0, ringsHit: 0, score: 0, elapsed: 38,
      plane: { x: -318, z: -1260, alt: 508, heading: 13, speed: 119, throttle: 0.64, roll: 0.14, pitch: 0.03 } },
    rings: { mission: 1, view: 'chase', ringIndex: 2, ringsHit: 2, score: 1240, elapsed: 97,
      plane: { x: -60, z: -330, alt: 336, heading: -24, speed: 131, throttle: 0.72, roll: 0.58, pitch: 0.09 } },
    landing: { mission: 0, view: 'chase', ringIndex: 8, ringsHit: 8, score: 3980, elapsed: 226,
      plane: { x: 215, z: 1680, alt: 305, heading: -3, speed: 77, throttle: 0.3, roll: -0.14, pitch: -0.05, flaps: true } },
    cockpit: { mission: 2, view: 'cockpit', ringIndex: 0, ringsHit: 0, score: 0, elapsed: 54,
      plane: { x: -390, z: 820, alt: 548, heading: 24, speed: 108, throttle: 0.52, roll: -0.18, pitch: 0.02 } },
  };
  const scene = scenes[name] || scenes.cover;
  startSortie(scene.mission);
  game.view = scene.view;
  game.sortie.ringIndex = scene.ringIndex;
  game.sortie.ringsHit = scene.ringsHit;
  game.sortie.score = scene.score;
  game.sortie.elapsed = scene.elapsed;
  game.sortie.messageUntil = scene.elapsed + 30;
  Object.assign(game.plane, scene.plane, {
    heading: scene.plane.heading * Math.PI / 180,
    fuel: MISSIONS[scene.mission].fuel - 18,
  });
  game.time = 12.4;
  game.screen = 'shot';
}

const input = makeInput((key) => {
  audio.start();
  if (game.screen === 'title') {
    if (key === 'enter' || key === ' ') startSortie(game.missionIndex);
    if (['1', '2', '3'].includes(key)) game.missionIndex = Number(key) - 1;
    return;
  }
  if (game.screen === 'finished') {
    if (key === 'r' || key === 'enter') startSortie(game.missionIndex);
    if (key === 'n') startSortie((game.missionIndex + 1) % MISSIONS.length);
    return;
  }
  if (key === 'p') game.screen = game.screen === 'paused' ? 'flying' : 'paused';
  if (game.screen !== 'flying') return;
  if (key === 'c') game.view = game.view === 'chase' ? 'cockpit' : 'chase';
  if (key === 'f') game.plane.flaps = !game.plane.flaps;
  if (key === 'g') game.plane.gear = !game.plane.gear;
  if (key === 'x' && dropCrate(game.sortie, game.plane)) audio.miss();
  if (key === 'r') startSortie(game.missionIndex);
  if (key === 'm') audio.toggleMute();
  if (['1', '2', '3'].includes(key)) startSortie(Number(key) - 1);
});
canvas.addEventListener('pointerdown', () => {
  audio.start();
  if (game.screen === 'title') startSortie(game.missionIndex);
});

function step(dt) {
  game.time += dt;
  if (game.screen === 'title') {
    // Gentle autopilot behind the title card.
    if (!game.plane) startSortie(0), game.screen = 'title';
    game.plane.roll = Math.sin(game.time * 0.24) * 0.22;
    game.plane.pitch = Math.sin(game.time * 0.17) * 0.04;
    stepAircraft(game.plane, { pitch: 0, roll: 0, throttleUp: false, throttleDown: false }, dt);
    game.plane.roll = Math.sin(game.time * 0.24) * 0.22;
    if (game.plane.z > 1500) { startSortie(0); game.screen = 'title'; }
    return;
  }
  if (game.screen !== 'flying') return;

  const controls = input.read();
  const touchdown = stepAircraft(game.plane, controls, dt);
  const events = [];
  stepSortie(game.sortie, game.plane, dt, events);
  for (const event of events) {
    if (event === 'ring') audio.ring();
    if (event === 'miss') audio.miss();
  }
  if (game.plane.stalled && game.time > game.stallBeepAt) {
    audio.stall();
    game.stallBeepAt = game.time + 0.85;
  }
  audio.update(game.plane, true);

  if (touchdown) {
    audio.touchdown();
    game.landingGrade = gradeLanding(touchdown);
    game.sortie.message = game.landingGrade.label;
    game.sortie.messageUntil = game.sortie.elapsed + 6;
    if (game.plane.damage >= 100) {
      game.sortie.finished = true;
      game.sortie.result = 'The Kestrel is bent beyond flying. Walk away, learn, press R.';
      game.screen = 'finished';
    }
  }
  // Roll out, then score the sortie.
  if (game.plane.onGround && game.landingGrade) {
    game.landedTimer += dt;
    if (game.plane.speed < 26 || game.landedTimer > 5) {
      finishSortie(game.sortie, game.plane, game.landingGrade);
      game.screen = 'finished';
      audio.fanfare();
      statusEl.textContent = `Sortie complete. Score ${game.sortie.score}. ${game.sortie.result}`;
    }
  } else {
    game.landedTimer = 0;
  }
  if (game.plane.damage >= 100 && game.screen === 'flying') {
    game.sortie.finished = true;
    game.sortie.result = 'Too much damage to stay airborne. Press R to fly it again.';
    game.screen = 'finished';
  }
}

function drawWorld() {
  const mission = MISSIONS[game.missionIndex];
  const palette = PALETTES[mission.palette];
  const cam = makeCamera(game.plane, game.view, W, H);
  drawSky(ctx, cam, palette, game.time);
  drawTerrain(ctx, cam, game.plane, palette);
  drawAirfield(ctx, cam, game.time);
  drawTrees(ctx, cam, game.plane);
  drawRings(ctx, cam, game.sortie, game.time);
  if (game.view === 'cockpit') drawCockpitFrame(ctx, game.plane, W, H);
  else drawChasePlane(ctx, game.plane, W, H, game.time);
  return cam;
}

function drawHud(cam) {
  drawCompass(ctx, game.plane, W);
  drawTapes(ctx, game.plane, W, H);
  drawMissionCard(ctx, game.sortie, W);
  drawObjectiveMarker(ctx, game.plane, game.sortie, W, H, project, cam);
  drawFlightPathMarker(ctx, game.plane, W, H);
  drawMessage(ctx, game.sortie, W, H);
  drawInstrumentPanel(ctx, game.plane, W, H, game.view === 'cockpit');
  // Vignette for depth.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,12,24,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function centredText(str, y, size, colour, weight = 750) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, W / 2, y);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,18,30,0.42)';
  ctx.fillRect(0, 0, W, H);
  const panelW = Math.min(760, W * 0.88);
  const panelH = Math.min(600, H * 0.9);
  const x = W / 2 - panelW / 2, y = H / 2 - panelH / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 22);
  ctx.fillStyle = 'rgba(12,22,36,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  centredText('KESTREL RIDGE', y + 58, 52, '#ffd23e', 900);
  centredText('C A N Y O N   F L I G H T', y + 102, 19, '#8fe3ff', 800);
  centredText('Thread the gold rings. Mind the fuel. Grease the landing.', y + 140, 18, '#eaf6ff', 650);

  MISSIONS.forEach((mission, i) => {
    const my = y + 196 + i * 74;
    const selected = i === game.missionIndex;
    ctx.beginPath();
    ctx.roundRect(x + 44, my - 30, panelW - 88, 62, 12);
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.2)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.18)';
    ctx.stroke();
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#ffd23e' : '#eaf6ff';
    ctx.fillText(`${i + 1}  ${mission.name.split('· ')[1]}`, x + 66, my - 8);
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(234,246,255,0.82)';
    ctx.fillText(mission.brief, x + 66, my + 17);
  });

  const controlsY = y + panelH - 118;
  CONTROLS.slice(0, 6).forEach(([key, what], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 60 + col * (panelW - 110) / 3;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(key, cx, controlsY + row * 30);
    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(234,246,255,0.85)';
    ctx.fillText(what, cx + 92, controlsY + row * 30);
  });
  centredText('Press ENTER or click to fly  ·  1 / 2 / 3 choose sortie', y + panelH - 34, 17, '#ffffff', 800);
}

function drawFinished() {
  ctx.fillStyle = 'rgba(10,18,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  const panelW = Math.min(680, W * 0.86), panelH = 330;
  const x = W / 2 - panelW / 2, y = H / 2 - panelH / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 20);
  ctx.fillStyle = 'rgba(12,22,36,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  centredText('SORTIE COMPLETE', y + 52, 34, '#ffd23e', 900);
  centredText(game.sortie.mission.name, y + 96, 19, '#8fe3ff', 800);
  centredText(String(game.sortie.score), y + 162, 64, '#ffffff', 900);
  centredText('points', y + 204, 15, 'rgba(234,246,255,0.75)', 700);
  // Wrap the result line by hand.
  const words = game.sortie.result.split(' ');
  const lines = [''];
  for (const word of words) {
    if ((lines[lines.length - 1] + ' ' + word).length > 62) lines.push(word);
    else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + word;
  }
  lines.forEach((line, i) => centredText(line, y + 240 + i * 24, 16.5, '#eaf6ff', 650));
  centredText('R fly again  ·  N next sortie', y + panelH - 30, 16, '#ffd23e', 800);
}

function draw() {
  if (!game.plane) { startSortie(0); game.screen = 'title'; }
  const cam = drawWorld();
  if (game.screen === 'title') drawTitle();
  else {
    drawHud(cam);
    if (game.screen === 'paused') {
      ctx.fillStyle = 'rgba(10,18,30,0.45)';
      ctx.fillRect(0, 0, W, H);
      centredText('PAUSED — press P to resume', H / 2, 34, '#ffffff', 850);
    }
    if (game.screen === 'finished') drawFinished();
  }
}

if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
