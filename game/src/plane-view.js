// The aircraft itself: a cream-and-crimson taildragger seen from
// the chase camera, and the cockpit frame for the pilot's view.

export function drawChasePlane(ctx, plane, w, h, time) {
  const cx = w / 2;
  const cy = h * 0.66 - plane.pitch * h * 0.1;
  const s = Math.min(w, h) / 940; // design scale
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.92);
  ctx.scale(s, s);

  // Soft shadow of the airframe on the haze below.
  ctx.fillStyle = 'rgba(20,30,50,0.16)';
  ctx.beginPath();
  ctx.ellipse(6, 128, 210, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  const cream = '#f3e9d2', crimson = '#c22f3d', dark = '#33383f';

  // Main wing (behind the fuselage in this rear three-quarter view).
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, '#d9cba6');
  wing.addColorStop(0.5, cream);
  wing.addColorStop(1, '#d9cba6');
  ctx.beginPath();
  ctx.moveTo(-332, 26);
  ctx.quadraticCurveTo(-180, -34, -52, -40);
  ctx.lineTo(52, -40);
  ctx.quadraticCurveTo(180, -34, 332, 26);
  ctx.quadraticCurveTo(180, 34, 60, 30);
  ctx.lineTo(-60, 30);
  ctx.quadraticCurveTo(-180, 34, -332, 26);
  ctx.closePath();
  ctx.fillStyle = wing;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Crimson wingtips and aileron hinge lines.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 332, 26);
    ctx.quadraticCurveTo(side * 268, -16, side * 238, -22);
    ctx.lineTo(side * 238, 26);
    ctx.quadraticCurveTo(side * 292, 30, side * 332, 26);
    ctx.closePath();
    ctx.fillStyle = crimson;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(side * 96, -8);
    ctx.quadraticCurveTo(side * 210, -4, side * 318, 22);
    ctx.strokeStyle = 'rgba(90,70,40,0.5)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Roundel on each wing.
    ctx.beginPath();
    ctx.arc(side * 168, 2, 25, 0, Math.PI * 2);
    ctx.fillStyle = crimson;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 168, 2, 16, 0, Math.PI * 2);
    ctx.fillStyle = cream;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 168, 2, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#2e5f9e';
    ctx.fill();
  }
  // Flaps droop when deployed.
  if (plane.flaps) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 58, 28);
      ctx.lineTo(side * 150, 30);
      ctx.lineTo(side * 150, 52);
      ctx.lineTo(side * 58, 48);
      ctx.closePath();
      ctx.fillStyle = '#e2d3ae';
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,70,40,0.5)';
      ctx.stroke();
    }
  }

  // Fuselage tapering away to the nose.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#cbb98f');
  body.addColorStop(0.5, cream);
  body.addColorStop(1, '#c9b586');
  ctx.beginPath();
  ctx.moveTo(-30, 118);
  ctx.quadraticCurveTo(-48, 20, -34, -64);
  ctx.quadraticCurveTo(-24, -128, 0, -146);
  ctx.quadraticCurveTo(24, -128, 34, -64);
  ctx.quadraticCurveTo(48, 20, 30, 118);
  ctx.quadraticCurveTo(0, 132, -30, 118);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.45)';
  ctx.stroke();
  // Crimson cheatline.
  ctx.beginPath();
  ctx.moveTo(-40, 34);
  ctx.quadraticCurveTo(0, 48, 40, 34);
  ctx.lineTo(38, 54);
  ctx.quadraticCurveTo(0, 68, -38, 54);
  ctx.closePath();
  ctx.fillStyle = crimson;
  ctx.fill();

  // Canopy bubble with a sky reflection and the pilot's helmet.
  const glass = ctx.createLinearGradient(0, -118, 0, -34);
  glass.addColorStop(0, '#bfe6ff');
  glass.addColorStop(0.55, '#5e93c4');
  glass.addColorStop(1, '#2e4a6e');
  ctx.beginPath();
  ctx.ellipse(0, -72, 27, 48, 0, 0, Math.PI * 2);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -66, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#e8e2d4'; // helmet
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-9, -96, 8, 20, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();

  // Propeller disc and spinner at the nose.
  ctx.beginPath();
  ctx.ellipse(0, -150, 74, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,44,52,0.2)';
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = plane.propAngle + i * Math.PI * 2 / 3;
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(Math.cos(a) * 72, -150 + Math.sin(a) * 14);
    ctx.strokeStyle = 'rgba(40,44,52,0.5)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, -150, 13, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = crimson;
  ctx.fill();

  // Tailplane and fin, nearest the camera.
  ctx.beginPath();
  ctx.moveTo(-128, 112);
  ctx.quadraticCurveTo(0, 84, 128, 112);
  ctx.quadraticCurveTo(0, 128, -128, 112);
  ctx.closePath();
  ctx.fillStyle = cream;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.45)';
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 128, 112);
    ctx.quadraticCurveTo(side * 96, 98, side * 84, 100);
    ctx.lineTo(side * 84, 118);
    ctx.quadraticCurveTo(side * 108, 120, side * 128, 112);
    ctx.closePath();
    ctx.fillStyle = crimson;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-7, 122);
  ctx.quadraticCurveTo(-9, 52, 0, 30);
  ctx.quadraticCurveTo(9, 52, 7, 122);
  ctx.closePath();
  ctx.fillStyle = crimson;
  ctx.fill();
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('K-7', 0, 96);

  // Landing gear.
  if (plane.gear) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 34, 34);
      ctx.lineTo(side * 66, 104);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(side * 70, 116, 15, 19, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#22262c';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(side * 70, 116, 7, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#cfd6de';
      ctx.fill();
      // Wheel spat in crimson.
      ctx.beginPath();
      ctx.ellipse(side * 70, 104, 17, 12, 0, Math.PI, 0);
      ctx.fillStyle = crimson;
      ctx.fill();
    }
  }

  // Navigation lights: red left, green right, white strobe.
  const strobe = (time * 1.4) % 1 < 0.07;
  const lights = [[-330, 24, '#ff3b30'], [330, 24, '#2ee66b'], [0, 124, strobe ? '#ffffff' : '#9aa4ae']];
  for (const [lx, ly, colour] of lights) {
    ctx.beginPath();
    ctx.arc(lx, ly, 6, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawCockpitFrame(ctx, plane, w, h) {
  const s = Math.min(w, h) / 720;
  // Nose and spinning prop ahead of the windscreen.
  ctx.save();
  ctx.translate(w / 2, h);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.quadraticCurveTo(-96, -230, -34, -286);
  ctx.quadraticCurveTo(0, -302, 34, -286);
  ctx.quadraticCurveTo(96, -230, 150, 0);
  ctx.closePath();
  const nose = ctx.createLinearGradient(-150, 0, 150, 0);
  nose.addColorStop(0, '#b39d6e');
  nose.addColorStop(0.5, '#f3e9d2');
  nose.addColorStop(1, '#b39d6e');
  ctx.fillStyle = nose;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-118, -58);
  ctx.quadraticCurveTo(0, -84, 118, -58);
  ctx.lineTo(126, -30);
  ctx.quadraticCurveTo(0, -56, -126, -30);
  ctx.closePath();
  ctx.fillStyle = '#c22f3d';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -294, 126, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,44,52,0.1)';
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = plane.propAngle + i * Math.PI * 2 / 3;
    ctx.beginPath();
    ctx.moveTo(0, -294);
    ctx.lineTo(Math.cos(a) * 122, -294 + Math.sin(a) * 22);
    ctx.strokeStyle = 'rgba(40,44,52,0.42)';
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  ctx.restore();

  // Windscreen pillars and coaming.
  ctx.fillStyle = '#20262e';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.34);
  ctx.quadraticCurveTo(w * 0.16, h * 0.52, w * 0.2, h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w, h * 0.34);
  ctx.quadraticCurveTo(w * 0.84, h * 0.52, w * 0.8, h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h * 0.055);
  ctx.quadraticCurveTo(w / 2, h * 0.11, 0, h * 0.055);
  ctx.closePath();
  ctx.fill();
  // Rivets along the pillars catch the light.
  ctx.fillStyle = 'rgba(255,235,190,0.5)';
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.arc(w * (0.035 + t * 0.1), h * (0.4 + t * 0.52), 2.6, 0, Math.PI * 2);
    ctx.arc(w * (0.965 - t * 0.1), h * (0.4 + t * 0.52), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
