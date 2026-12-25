import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const LEATHER = [0.56, 0.35, 0.215];
const CARPET = [0.075, 0.06, 0.05];
const VINYL = [0.085, 0.08, 0.08];
const WOOD = [0.42, 0.2, 0.08];
const METAL = [0.66, 0.65, 0.62];
const DIAL = [0.03, 0.03, 0.032];

// Daylight falls through the glass from above, so tops are bright and the footwells dark.
function shade(geometry, color) {
  const { position, normal } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const depth = Math.max(0, Math.min(1, (position.getY(i) - 0.4) / 0.5));
    const light =
      (0.35 + 0.65 * depth) *
      (0.6 + 0.42 * Math.max(0, normal.getY(i)) + 0.14 * Math.abs(normal.getZ(i)) - 0.2 * Math.max(0, -normal.getY(i)));
    for (let c = 0; c < 3; c += 1) colors[i * 3 + c] = color[c] * light;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// The cabin seen through the windows. Left-hand drive, two seats and a rear bench.
export function buildCabin() {
  const cabin = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = (geometry, color) => cabin.add(new THREE.Mesh(shade(geometry, color), material));

  const box = (size, at, color, { round = 0.03, lean = 0 } = {}) => {
    const geometry = new RoundedBoxGeometry(...size, 4, Math.min(round, ...size.map((side) => side / 2.01)));
    geometry.rotateZ(lean);
    geometry.translate(...at);
    add(geometry, color);
  };
  // Upholstery stitched into upright rolls, side by side across `width`.
  const pleats = (count, width, [length, height], [x, y, z], lean) => {
    const roll = width / count;
    for (let i = 0; i < count; i += 1) {
      box([length, height, roll * 1.04], [x, y, z + (i - (count - 1) / 2) * roll], LEATHER, { round: roll * 0.42, lean });
    }
  };

  box([2.3, 0.04, 1.36], [2.1, 0.37, 0], CARPET);
  box([1.3, 0.2, 0.24], [1.6, 0.44, 0], CARPET, { round: 0.06 });
  box([0.04, 0.54, 1.36], [0.92, 0.64, 0], VINYL);
  for (const side of [-1, 1]) {
    box([0.8, 0.5, 0.03], [1.46, 0.63, side * 0.69], LEATHER, { round: 0.01 });

    box([0.5, 0.13, 0.5], [1.78, 0.5, side * 0.34], LEATHER, { round: 0.05, lean: 0.08 });
    pleats(6, 0.36, [0.4, 0.05], [1.76, 0.57, side * 0.34], 0.08);
    box([0.1, 0.5, 0.5], [2.1, 0.77, side * 0.34], LEATHER, { round: 0.045, lean: -0.3 });
    pleats(6, 0.36, [0.05, 0.36], [2.05, 0.76, side * 0.34], -0.3);
  }
  // The bench sits between the rear wheel arches; only its back spreads above them.
  box([0.42, 0.14, 0.8], [2.48, 0.52, 0], LEATHER, { round: 0.05 });
  box([0.1, 0.4, 0.8], [2.76, 0.72, 0], LEATHER, { round: 0.045, lean: -0.32 });
  box([0.1, 0.17, 1.16], [2.79, 0.865, 0], LEATHER, { round: 0.045, lean: -0.32 });
  pleats(14, 1.08, [0.05, 0.13], [2.745, 0.865, 0], -0.32);
  box([0.5, 0.03, 1.16], [3.02, 0.885, 0], LEATHER, { round: 0.012 });

  // Dashboard with its round dials
  box([0.4, 0.08, 1.28], [0.98, 0.885, 0], VINYL, { round: 0.038 });
  box([0.1, 0.16, 1.26], [1.13, 0.82, 0], VINYL, { round: 0.03 });
  for (const [z, radius] of [[0.46, 0.055], [0.3, 0.055], [0.12, 0.034], [0.02, 0.034], [-0.08, 0.034]]) {
    add(new THREE.CircleGeometry(radius, 32).rotateY(Math.PI / 2).translate(1.183, 0.835, z), DIAL);
    add(new THREE.TorusGeometry(radius, 0.005, 8, 32).rotateY(Math.PI / 2).translate(1.184, 0.835, z), METAL);
  }

  // Wood-rimmed steering wheel, tilted towards the driver
  const wheel = (geometry, color) => add(geometry.rotateY(Math.PI / 2).rotateZ(0.6).translate(1.38, 0.87, 0.37), color);
  wheel(new THREE.TorusGeometry(0.19, 0.0125, 12, 64), WOOD);
  wheel(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24).rotateX(Math.PI / 2), METAL);
  for (const turn of [0, Math.PI, -Math.PI / 2]) {
    wheel(new THREE.BoxGeometry(0.16, 0.022, 0.005).translate(0.105, 0, 0).rotateZ(turn), METAL);
  }

  // Rear-view mirror
  box([0.02, 0.055, 0.19], [1.4, 1.215, 0], VINYL, { round: 0.009, lean: 0.12 });
  box([0.01, 0.09, 0.012], [1.39, 1.27, 0], METAL, { round: 0.004 });
  return cabin;
}
