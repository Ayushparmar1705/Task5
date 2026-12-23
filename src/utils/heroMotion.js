const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

// Zero velocity and acceleration at both ends, so a move settles without a hitch.
export function easeCamera(value) {
  const t = clamp(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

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

// Continuous single-shot camera spline across one scene:
// Establish wide hall -> Zoom & push into crystal headlamp/grille ->
// Track along Borrani wire wheel & fender vents -> Sweep fastback cabin ->
// Crane pull-back to luminous full-car finale stance.
const CAMERA_KEYFRAMES = [
  { p: 0.0, scale: 1.04, fx: 50, fy: 52, rotate: 0.0, brightness: 0.9, contrast: 1.04, spotX: 48, spotY: 54, spotOpacity: 0.25, phase: 'wide' },
  { p: 0.25, scale: 1.6, fx: 33, fy: 58, rotate: -0.55, brightness: 0.99, contrast: 1.07, spotX: 44, spotY: 55, spotOpacity: 0.52, phase: 'nose' },
  { p: 0.52, scale: 1.76, fx: 46, fy: 55, rotate: 0.25, brightness: 1.03, contrast: 1.08, spotX: 52, spotY: 54, spotOpacity: 0.58, phase: 'profile' },
  { p: 0.76, scale: 1.48, fx: 65, fy: 52, rotate: 0.55, brightness: 1.02, contrast: 1.06, spotX: 58, spotY: 50, spotOpacity: 0.45, phase: 'haunch' },
  { p: 1.0, scale: 1.06, fx: 50, fy: 51.5, rotate: 0.0, brightness: 1.04, contrast: 1.03, spotX: 50, spotY: 50, spotOpacity: 0.3, phase: 'finale' },
];

const catmullRom = (p0, p1, p2, p3, t) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
};

function sampleSpline(progress) {
  const tTotal = clamp(progress);
  if (tTotal <= 0) return CAMERA_KEYFRAMES[0];
  if (tTotal >= 1) return CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];

  let idx = 0;
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i += 1) {
    if (tTotal >= CAMERA_KEYFRAMES[i].p && tTotal <= CAMERA_KEYFRAMES[i + 1].p) {
      idx = i;
      break;
    }
  }

  const k0 = CAMERA_KEYFRAMES[Math.max(0, idx - 1)];
  const k1 = CAMERA_KEYFRAMES[idx];
  const k2 = CAMERA_KEYFRAMES[idx + 1];
  const k3 = CAMERA_KEYFRAMES[Math.min(CAMERA_KEYFRAMES.length - 1, idx + 2)];
  const localT = clamp((tTotal - k1.p) / Math.max(0.0001, k2.p - k1.p));

  const fields = ['scale', 'fx', 'fy', 'rotate', 'brightness', 'contrast', 'spotX', 'spotY', 'spotOpacity'];
  const sample = { phase: localT < 0.5 ? k1.phase : k2.phase };
  for (const key of fields) {
    sample[key] = catmullRom(k0[key], k1[key], k2[key], k3[key], localT);
  }
  return sample;
}

export function getHeroCameraPose(progress, reducedMotion = false) {
  const t = clamp(progress);
  const sample = sampleSpline(t);

  if (reducedMotion) {
    return {
      phase: sample.phase,
      transform: 'none',
      filter: 'brightness(1) contrast(1.02)',
      spotX: 50,
      spotY: 50,
      spotOpacity: 0.25,
      scale: 1,
    };
  }

  const scale = Math.max(1.03, sample.scale);
  // Keep extra overscan margin so subtle rotation angles never expose viewport edges
  const maxShift = Math.max(0, (scale - 1.015) * 50);
  const tx = clamp(-scale * (sample.fx - 50), -maxShift, maxShift);
  const ty = clamp(-scale * (sample.fy - 50), -maxShift, maxShift);

  return {
    phase: sample.phase,
    scale,
    transform: `translate3d(${tx.toFixed(4)}%, ${ty.toFixed(4)}%, 0) scale(${scale.toFixed(5)}) rotate(${sample.rotate.toFixed(3)}deg)`,
    filter: `brightness(${sample.brightness.toFixed(3)}) contrast(${sample.contrast.toFixed(3)})`,
    spotX: clamp(sample.spotX, 20, 80),
    spotY: clamp(sample.spotY, 20, 80),
    spotOpacity: clamp(sample.spotOpacity, 0, 0.7),
  };
}
