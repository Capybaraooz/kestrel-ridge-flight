// Keyboard and mouse flight controls.
// ArrowUp pushes the nose down like a real stick; mouse drag steers too.

export function makeInput(onAction) {
  const keys = new Set();
  const mouse = { down: false, dx: 0, dy: 0 };

  addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) onAction(key);
    keys.add(key);
  });
  addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  addEventListener('pointerdown', (event) => {
    mouse.down = true;
    mouse.dx = 0;
    mouse.dy = 0;
    mouse.startX = event.clientX;
    mouse.startY = event.clientY;
  });
  addEventListener('pointermove', (event) => {
    if (!mouse.down) return;
    mouse.dx = Math.max(-1, Math.min(1, (event.clientX - mouse.startX) / 190));
    mouse.dy = Math.max(-1, Math.min(1, (event.clientY - mouse.startY) / 170));
  });
  addEventListener('pointerup', () => {
    mouse.down = false;
    mouse.dx = 0;
    mouse.dy = 0;
  });

  return {
    read() {
      let pitch = 0, roll = 0;
      if (keys.has('arrowdown') || keys.has('s')) pitch += 1;  // pull back, climb
      if (keys.has('arrowup') || keys.has('w')) pitch -= 1;    // push forward, descend
      if (keys.has('arrowright') || keys.has('d')) roll += 1;
      if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
      if (mouse.down) {
        roll += mouse.dx;
        pitch += -mouse.dy;
      }
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttleUp: keys.has('shift'),
        throttleDown: keys.has('control'),
      };
    },
  };
}
