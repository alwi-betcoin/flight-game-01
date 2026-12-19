// TAILWIND POST — controls. Keyboard flies the plane (arrows or WASD,
// Shift/Space boost, Q/E throttle), the mouse steers by where it points,
// and a held touch banks toward that side of the screen.
export class Input {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.pointer = null;
    this.onAction = onAction;
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.onAction(key);
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
    });
    canvas.addEventListener("pointerdown", (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
      this.onAction("pointer");
    });
    canvas.addEventListener("pointerleave", () => { this.pointer = null; });
  }

  // One frame of flight input, merged from whichever device is active.
  read() {
    const held = (names) => names.some((name) => this.keys.has(name));
    let roll = (held(["arrowright", "d"]) ? 1 : 0) - (held(["arrowleft", "a"]) ? 1 : 0);
    let pitch = (held(["arrowup", "w"]) ? 1 : 0) - (held(["arrowdown", "s"]) ? 1 : 0);
    if (roll === 0 && pitch === 0 && this.pointer) {
      roll = Math.max(-1, Math.min(1, this.pointer.x * 1.5));
      pitch = Math.max(-1, Math.min(1, -this.pointer.y * 1.35));
      if (Math.abs(roll) < 0.08) roll = 0;
      if (Math.abs(pitch) < 0.08) pitch = 0;
    }
    return {
      roll,
      pitch,
      throttleDelta: (held(["e", "="]) ? 1 : 0) - (held(["q", "-"]) ? 1 : 0),
      boost: held(["shift", " "]),
    };
  }
}
