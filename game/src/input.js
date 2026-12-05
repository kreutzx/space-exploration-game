// Keyboard and mouse input: thrust, turn, brake, scan, land, upgrades, waypoint clicks.
export function createInput(canvas, toWorld) {
  const keys = new Set();
  const input = {
    thrust: false, turn: 0, brake: false, waypoint: null,
    onScan: null, onLand: null, onUpgrade: null, onAnyKey: null,
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        keys.add(e.code);
        if (input.onAnyKey) input.onAnyKey();
        if (e.code === 'KeyE' && input.onScan) input.onScan();
        if (e.code === 'KeyF' && input.onLand) input.onLand();
        if (e.code === 'Digit1' && input.onUpgrade) input.onUpgrade(1);
        if (e.code === 'Digit2' && input.onUpgrade) input.onUpgrade(2);
        if (e.code === 'Digit3' && input.onUpgrade) input.onUpgrade(3);
      });
      window.addEventListener('keyup', (e) => keys.delete(e.code));
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const viewX = (e.clientX - rect.left) / rect.width * canvas.width;
        const viewY = (e.clientY - rect.top) / rect.height * canvas.height;
        if (input.onAnyKey) input.onAnyKey();
        // Right panel is HUD, not map: clicks there are buttons handled by main via region checks.
        if (viewX >= 980 && input.onHudClick) { input.onHudClick(viewX, viewY); return; }
        input.waypoint = toWorld(viewX, viewY);
      });
    },
    poll() {
      input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
      input.brake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space');
      input.turn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      return input;
    },
    clearWaypointIfClose(ship) {
      if (input.waypoint && Math.hypot(input.waypoint.x - ship.x, input.waypoint.y - ship.y) < 26) input.waypoint = null;
    },
  };
  return input;
}
