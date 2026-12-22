const clamp = (value) => Math.max(0, Math.min(1, value));

// Zero velocity and acceleration at both ends, so a move settles without a hitch.
export function easeCamera(value) {
  const t = clamp(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

const phase = (start, end, progress) => easeCamera((progress - start) / (end - start));

// Exact critically damped spring: carry velocity through changing scroll/drag
// targets, with the same response on 60 Hz and high refresh-rate displays.
export function advanceCameraMotion(position, velocity, target, deltaSeconds) {
  const frequency = 12;
  const offset = position - target;
  const impulse = velocity + frequency * offset;
  const decay = Math.exp(-frequency * deltaSeconds);
  const next = target + (offset + impulse * deltaSeconds) * decay;
  return {
    position: clamp(next),
    velocity: next < 0 || next > 1 ? 0 : (velocity - frequency * impulse * deltaSeconds) * decay,
  };
}

const transform = (x, y, scale) =>
  `translate3d(${x.toFixed(4)}%, ${y.toFixed(4)}%, 0) scale(${scale.toFixed(5)})`;

export function getHeroCameraPose(progress, reducedMotion = false) {
  const side = reducedMotion ? Number(progress >= 0.56) : phase(0.47, 0.65, progress);
  const front = reducedMotion ? Number(progress >= 0.82) : phase(0.72, 0.92, progress);
  const rearMove = phase(0, 0.65, progress);
  const sideMove = phase(0.42, 0.94, progress);
  const frontMove = phase(0.69, 1, progress);

  return {
    side,
    front,
    activeCamera: front >= 0.5 ? 'front' : side >= 0.5 ? 'side' : 'rear',
    // An original three-shot path: rear push-in, lateral track, front pullback.
    // Overscan covers the viewport throughout each pan; all rear layers move together.
    rearTransform: reducedMotion ? 'none' : transform(0.65 - rearMove * 1.8, 0.4 - rearMove * 0.8, 1.025 + rearMove * 0.055),
    sideTransform: reducedMotion ? 'none' : transform(1.6 - sideMove * 3.2, -0.35 + sideMove * 0.6, 1.08 - sideMove * 0.025),
    frontTransform: reducedMotion ? 'none' : transform(1.2 * (1 - frontMove), 0.45 * (1 - frontMove), 1 + 0.075 * (1 - frontMove)),
  };
}
