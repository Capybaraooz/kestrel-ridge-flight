// Sortie state: rings to thread, the cargo drop, scoring and the clock.

import { WORLD } from './config.js';
import { terrainHeight } from './terrain.js';

export function makeSortie(mission) {
  return {
    mission,
    ringIndex: 0,
    ringsHit: 0,
    score: 0,
    elapsed: 0,
    message: mission.brief,
    messageUntil: 7,
    crate: null,          // {x,z,alt,vx,vz,vy,landed,score}
    crateDropped: false,
    finished: false,
    result: '',
    prevZ: null,
  };
}

function say(sortie, text, seconds = 4) {
  sortie.message = text;
  sortie.messageUntil = sortie.elapsed + seconds;
}

export function nextObjective(sortie) {
  const m = sortie.mission;
  if (sortie.ringIndex < m.rings.length) {
    const [x, z, alt] = m.rings[sortie.ringIndex];
    return { kind: 'ring', x, z, alt, label: `Ring ${sortie.ringIndex + 1} of ${m.rings.length}` };
  }
  if (m.dropTarget && !sortie.crateDropped) {
    return { kind: 'drop', x: m.dropTarget.x, z: m.dropTarget.z, alt: 90, label: 'Drop zone — press X' };
  }
  return { kind: 'land', x: WORLD.runway.x, z: WORLD.runway.zNear + 260, alt: WORLD.runway.elevation, label: 'Land on runway 36' };
}

export function stepSortie(sortie, plane, dt, events) {
  if (sortie.finished) return;
  sortie.elapsed += dt;
  const m = sortie.mission;

  // Ring capture: crossing the ring's plane within its radius.
  if (sortie.ringIndex < m.rings.length) {
    const [rx, rz, ralt] = m.rings[sortie.ringIndex];
    const crossed = sortie.prevZ !== null
      && ((sortie.prevZ < rz && plane.z >= rz) || (sortie.prevZ > rz && plane.z <= rz));
    const dist = Math.hypot(plane.x - rx, plane.alt - ralt);
    if (crossed && dist <= WORLD.ringRadius) {
      const centred = Math.max(0, 1 - dist / WORLD.ringRadius);
      const points = 300 + Math.round(centred * 300);
      sortie.score += points;
      sortie.ringsHit += 1;
      sortie.ringIndex += 1;
      say(sortie, centred > 0.72 ? `Dead centre! +${points}` : `Ring threaded +${points}`);
      events.push('ring');
    } else if (crossed && dist <= WORLD.ringRadius * 2.6) {
      say(sortie, 'Clipped the edge — circle back for that ring.');
      events.push('miss');
    }
  }
  sortie.prevZ = plane.z;

  // Cargo crate physics.
  const crate = sortie.crate;
  if (crate && !crate.landed) {
    crate.vy -= 9.8 * dt;
    crate.x += crate.vx * dt;
    crate.z += crate.vz * dt;
    crate.alt += crate.vy * dt;
    crate.spin += dt * 2.2;
    const ground = terrainHeight(crate.x, crate.z);
    if (crate.alt <= ground + 1) {
      crate.alt = ground + 1;
      crate.landed = true;
      if (m.dropTarget) {
        const d = Math.hypot(crate.x - m.dropTarget.x, crate.z - m.dropTarget.z);
        crate.score = d <= m.dropTarget.radius
          ? 500 + Math.round((1 - d / m.dropTarget.radius) * 500) : 60;
        sortie.score += crate.score;
        say(sortie, d <= m.dropTarget.radius
          ? `Crate on the meadow, ${Math.round(d)} m from the marker. +${crate.score}`
          : `Crate down ${Math.round(d)} m off target. +${crate.score}`, 5);
        events.push(d <= m.dropTarget.radius ? 'ring' : 'miss');
      }
    }
  }

  if (plane.fuel < 14 && plane.fuel > 0) say(sortie, 'Fuel low — head for the runway.', 2);
  if (plane.stalled) say(sortie, 'STALL — nose down, add power!', 1.2);
}

export function dropCrate(sortie, plane) {
  if (sortie.crateDropped || plane.onGround) return false;
  sortie.crateDropped = true;
  const v = plane.speed * 0.514;
  sortie.crate = {
    x: plane.x, z: plane.z, alt: plane.alt - 3,
    vx: Math.sin(plane.heading) * v, vz: Math.cos(plane.heading) * v,
    vy: plane.verticalSpeed, spin: 0, landed: false, score: 0,
  };
  say(sortie, 'Crate away!');
  return true;
}

export function finishSortie(sortie, plane, landing) {
  const m = sortie.mission;
  const allRings = sortie.ringsHit === m.rings.length;
  const timeBonus = Math.max(0, 600 - Math.round(sortie.elapsed * 2));
  const fuelBonus = Math.round(plane.fuel * 4);
  const damagePenalty = Math.round(plane.damage * 6);
  sortie.score += landing.score + (allRings ? timeBonus + fuelBonus : 0) - damagePenalty;
  sortie.score = Math.max(0, sortie.score);
  sortie.finished = true;
  sortie.result = `${landing.label} Rings ${sortie.ringsHit}/${m.rings.length}`
    + (allRings ? ` · time +${timeBonus} · fuel +${fuelBonus}` : ' · sortie incomplete')
    + (damagePenalty ? ` · damage −${damagePenalty}` : '');
  return sortie.score;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
