// loop.js — fixed-step game loop (60 Hz accumulator, max-frame catch-up).
// Deterministic: the same seed + the same inputs + the same step count = the same state.
export function createLoop(step, render) {
  let acc = 0, last = 0, running = false, frames = 0;
  const FIXED = 1 / 60;
  function frame(t) {
    if (!running) return;
    requestAnimationFrame(frame);
    const now = t / 1000;
    let dt = last === 0 ? FIXED : now - last;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    let n = 0;
    while (acc >= FIXED && n < 5) { step(FIXED); acc -= FIXED; n++; }
    render(dt);
    frames++;
  }
  return {
    start() { running = true; requestAnimationFrame(frame); },
    stop() { running = false; },
    get frames() { return frames; },
  };
}
