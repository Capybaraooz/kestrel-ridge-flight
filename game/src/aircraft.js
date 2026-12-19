// Flight model: throttle, lift, stall, fuel and damage.
// Deliberately forgiving, but speed discipline still matters —
// too slow stalls, too fast floats past the runway.

import { WORLD } from './config.js';
import { terrainHeight, isOnRunway } from './terrain.js';

export function makeAircraft(start, fuel) {
  return {
    x: start.x, z: start.z, alt: start.alt,
    heading: start.heading * Math.PI / 180,
    pitch: 0, roll: 0,
    speed: start.speed,          // knots
    throttle: start.throttle,    // 0..1
    verticalSpeed: 0,            // m/s, + climbing
    fuel, damage: 0,
    flaps: false, gear: true,
    stalled: false, onGround: false,
    propAngle: 0,
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function stepAircraft(plane, input, dt) {
  // --- controls -----------------------------------------------------
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;

  const authority = clamp(plane.speed / 95, 0.25, 1.25);
  const pitchTarget = input.pitch * 0.42 * authority;
  const rollTarget = input.roll * 0.95;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, dt * 3.2);
  plane.roll += (rollTarget - plane.roll) * Math.min(1, dt * 2.6);

  // Banked wing turns the nose; coordinated enough to feel right.
  plane.heading += Math.sin(plane.roll) * 0.52 * authority * dt
    * clamp(120 / Math.max(plane.speed, 40), 0.55, 1.5);

  // --- energy -------------------------------------------------------
  const drag = 0.16 + (plane.flaps ? 0.34 : 0) + (plane.gear ? 0.07 : 0)
    + Math.abs(Math.sin(plane.roll)) * 0.12;
  const thrust = plane.throttle * 34;
  const gravityAlongPath = -Math.sin(plane.pitch) * 26;
  plane.speed += (thrust - drag * plane.speed * 0.32 + gravityAlongPath) * dt;
  plane.speed = clamp(plane.speed, 18, WORLD.maxSpeed);

  const stallAt = WORLD.stallSpeed - (plane.flaps ? 11 : 0);
  plane.stalled = plane.speed < stallAt && !plane.onGround;

  const lift = clamp((plane.speed - stallAt) / 46, 0, 1.35);
  let climb = Math.sin(plane.pitch) * plane.speed * 0.46 * lift;
  if (plane.stalled) climb = -13 - (stallAt - plane.speed) * 0.55;
  if (plane.fuel <= 0) climb = Math.min(climb, -2.4); // glide
  plane.verticalSpeed += (climb - plane.verticalSpeed) * Math.min(1, dt * 2.4);

  // --- position -----------------------------------------------------
  const metresPerSecond = plane.speed * 0.514;
  plane.x += Math.sin(plane.heading) * metresPerSecond * dt;
  plane.z += Math.cos(plane.heading) * metresPerSecond * dt;
  plane.alt += plane.verticalSpeed * dt;
  plane.alt = Math.min(plane.alt, WORLD.ceiling);
  plane.propAngle += dt * (6 + plane.throttle * 46);

  plane.fuel = Math.max(0, plane.fuel - dt * (0.24 + plane.throttle * 0.85));

  // --- ground -------------------------------------------------------
  const ground = terrainHeight(plane.x, plane.z);
  const gearHeight = plane.gear ? 2.2 : 0.7;
  let touchdown = null;
  if (plane.alt <= ground + gearHeight) {
    const sink = -plane.verticalSpeed;
    const wasAirborne = !plane.onGround;
    plane.alt = ground + gearHeight;
    plane.onGround = true;
    plane.verticalSpeed = 0;
    plane.pitch *= 0.6;
    plane.roll *= 0.6;
    if (wasAirborne) {
      touchdown = {
        sink, speed: plane.speed,
        onRunway: isOnRunway(plane.x, plane.z),
        gearDown: plane.gear,
        headingError: headingErrorToRunway(plane.heading),
      };
      if (!plane.gear) plane.damage += 34;
      if (sink > 7) plane.damage += (sink - 7) * 9;
      if (!touchdown.onRunway && plane.speed > 78) plane.damage += 22;
    }
    // Rolling friction; throttle can still lift off again.
    plane.speed = Math.max(0, plane.speed - dt * (plane.throttle > 0.55 ? 2 : 17));
    if (plane.speed > stallAt + 14 && plane.pitch > 0.05) plane.onGround = false;
  } else if (plane.alt > ground + gearHeight + 3) {
    plane.onGround = false;
  }
  plane.damage = clamp(plane.damage, 0, 100);
  return touchdown;
}

export function headingErrorToRunway(heading) {
  // Runway 36 points north (heading 0). Error in degrees, 0..180.
  let d = Math.abs(((heading * 180 / Math.PI) % 360 + 360) % 360);
  if (d > 180) d = 360 - d;
  return d;
}

export function headingDegrees(plane) {
  return Math.round(((plane.heading * 180 / Math.PI) % 360 + 360) % 360);
}

export function gradeLanding(td) {
  if (!td.gearDown) return { score: 0, label: 'Belly landing — gear was up!' };
  if (!td.onRunway) return { score: 120, label: 'Down in a field. The farmer sends a bill.' };
  let score = 1000;
  score -= Math.max(0, td.sink - 1.2) * 130;
  score -= Math.max(0, td.speed - 82) * 7;
  score -= td.headingError * 9;
  score = Math.max(80, Math.round(score));
  const label = score >= 880 ? 'Greaser! Butter-smooth touchdown.'
    : score >= 680 ? 'Firm arrival, nicely on the centreline.'
    : score >= 430 ? 'Heavy landing — the oleos earned their keep.'
    : 'You arrived. The runway will recover.';
  return { score, label };
}
