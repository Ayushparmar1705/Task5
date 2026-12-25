const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const RADIANS = Math.PI / 180;

// Stills of the opening view, shown until the 3D scene is ready. Retake them if the first
// CAMERA_PATH entry, the car or the hall changes, or the picture will jump as the page loads.
export const HERO_STILL = { wide: '/images/hero-start-wide.webp', tall: '/images/hero-start-tall.webp' };

// The hall, in metres. The car's front axle is at x = 0, its nose points to -x, and its left
// side faces +z. The car is parked: nothing in this file or in the scene ever moves it.
export const HALL = {
  centre: 1.38,
  halfLength: 13,
  halfWidth: 9.2,
  ceiling: 6.4,
  columnZ: 7.3,
  columnX: [-8, -4, 0, 4, 8],
};
export const CAR = { centre: [1.45, 0.62, 0], halfLength: 2.5, halfWidth: 0.86, height: 1.37 };
export const FRAMING = { fov: 33, portraitWidth: 54, portraitDistance: 6.1 };

// The whole animation: one unbroken camera move from the nose, along the flank and round
// behind the tail to the far rear corner. `angle` is where the camera stands (0 nose, 90 left side, 180 tail), `height` its eye
// level, `distance` how far from the car, and `look` the point along the car it faces.
export const CAMERA_PATH = [
  { at: 0, phase: 'wide', angle: 40, height: 1.05, distance: 6.3, look: 1.3 },
  { at: 0.22, phase: 'approach', angle: 30, height: 0.75, distance: 4.6, look: 0.7 },
  { at: 0.5, phase: 'flank', angle: 90, height: 0.8, distance: 5.5, look: 1.45 },
  { at: 0.7, phase: 'quarter', angle: 140, height: 1.0, distance: 5.2, look: 2.1 },
  { at: 0.86, phase: 'tail', angle: 178, height: 1.15, distance: 5.6, look: 1.9 },
  { at: 1, phase: 'pullback', angle: 206, height: 1.35, distance: 6.3, look: 1.5 },
];

// Limits for dragging and zooming.
export const ORBIT = { minHeight: 0.35, maxHeight: 2.6, clearance: 1.1, maxDistance: 6.8, minZoom: 0.62, maxZoom: 1.25 };

// Zero velocity and acceleration at both ends, so a move settles without a hitch.
export function easeCamera(value) {
  const t = clamp(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// Exact critically damped spring: carry velocity through changing scroll/drag
// targets, with the same response on 60 Hz and high refresh-rate displays.
export function dampTowards(position, velocity, target, deltaSeconds, frequency = 10) {
  const offset = position - target;
  const impulse = velocity + frequency * offset;
  const decay = Math.exp(-frequency * deltaSeconds);
  return {
    position: target + (offset + impulse * deltaSeconds) * decay,
    velocity: (velocity - frequency * impulse * deltaSeconds) * decay,
  };
}

export function advanceCameraMotion(position, velocity, target, deltaSeconds) {
  const next = dampTowards(position, velocity, target, deltaSeconds);
  const outside = next.position < 0 || next.position > 1;
  return { position: clamp(next.position), velocity: outside ? 0 : next.velocity };
}

// Smooth curve through the path's values, at rest at both ends.
function followPath(progress, key) {
  const slope = (i) => {
    const previous = CAMERA_PATH[i - 1];
    const next = CAMERA_PATH[i + 1];
    if (!previous || !next) return 0;
    const before = (CAMERA_PATH[i][key] - previous[key]) / (CAMERA_PATH[i].at - previous.at);
    const after = (next[key] - CAMERA_PATH[i][key]) / (next.at - CAMERA_PATH[i].at);
    // Turning points come to rest, so the camera never overshoots a position.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  let i = 0;
  while (i < CAMERA_PATH.length - 2 && progress > CAMERA_PATH[i + 1].at) i += 1;
  const a = CAMERA_PATH[i];
  const b = CAMERA_PATH[i + 1];
  const span = b.at - a.at;
  const t = (progress - a.at) / span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    a[key] * (2 * t3 - 3 * t2 + 1) +
    slope(i) * span * (t3 - 2 * t2 + t) +
    b[key] * (3 * t2 - 2 * t3) +
    slope(i + 1) * span * (t3 - t2)
  );
}

// Closest the camera may stand to the car's centre in a direction, clear of the bodywork.
export function getMinDistance(angle) {
  const along = Math.abs(Math.cos(angle)) / (CAR.halfLength + ORBIT.clearance);
  const across = Math.abs(Math.sin(angle)) / (CAR.halfWidth + ORBIT.clearance);
  return 1 / Math.hypot(along, across);
}

const STILL = { turn: 0, lift: 0, zoom: 1 };

// `orbit` is what the visitor adds by dragging and zooming: turn in degrees, lift in metres.
export function getHeroCameraPose(progress, orbit = STILL, viewportAspect = 16 / 9) {
  const t = clamp(progress);
  const nearest = CAMERA_PATH.reduce((best, key) =>
    Math.abs(key.at - t) < Math.abs(best.at - t) ? key : best
  );
  const angle = (followPath(t, 'angle') + orbit.turn) * RADIANS;
  const isPortrait = viewportAspect <= 1;
  // Portrait screens keep further back so the whole car stays in frame.
  const planned = Math.max(followPath(t, 'distance'), isPortrait ? FRAMING.portraitDistance : 0);
  const distance = clamp(planned * orbit.zoom, getMinDistance(angle), ORBIT.maxDistance);
  const height = clamp(followPath(t, 'height') + orbit.lift, ORBIT.minHeight, ORBIT.maxHeight);

  const across = Math.tan((FRAMING.portraitWidth / 2) * RADIANS);
  const fov = isPortrait ? (2 * Math.atan(across / viewportAspect)) / RADIANS : FRAMING.fov;
  return {
    progress: t,
    phase: nearest.phase,
    isPortrait,
    angle: angle / RADIANS,
    distance,
    fov: Math.min(98, fov),
    eye: [CAR.centre[0] - Math.cos(angle) * distance, height, Math.sin(angle) * distance],
    target: [followPath(t, 'look'), CAR.centre[1], 0],
  };
}
