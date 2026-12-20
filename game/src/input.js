// Keyboard + mouse. Held keys feed the flight model each frame; taps are
// queued as actions the main loop drains (camera, gear, flaps, drop...).
export function makeInput(canvas) {
  const input = {
    keys: new Set(), actions: [],
    mouseX: 0, mouseY: 0, mouseSeen: false,
    get pitchKey() { return (this.keys.has('arrowup') ? 1 : 0) - (this.keys.has('arrowdown') ? 1 : 0); },
    get rollKey() { return (this.keys.has('arrowright') || this.keys.has('d') ? 1 : 0) - (this.keys.has('arrowleft') || this.keys.has('a') ? 1 : 0); },
    get throttleKey() { return (this.keys.has('w') || this.keys.has('shift') ? 1 : 0) - (this.keys.has('s') || this.keys.has('control') ? 1 : 0); },
  };
  const tap = { c: 'camera', g: 'gear', f: 'flaps', ' ': 'drop', b: 'drop', p: 'pause', escape: 'pause', h: 'help', r: 'restart', m: 'mute', enter: 'start' };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat && tap[k]) input.actions.push(tap[k]);
    input.keys.add(k);
  });
  addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    input.mouseY = (0.5 - (e.clientY - r.top) / r.height) * 2;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouseX = 0; input.mouseY = 0; });
  canvas.addEventListener('click', () => input.actions.push('click'));
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); input.actions.push(e.deltaY < 0 ? 'throttleUp' : 'throttleDown'); }, { passive: false });
  return input;
}
