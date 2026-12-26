import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Everything here is built round a hub at the origin, with +z facing away from the car, in metres.
const TYRE_RADIUS = 0.339;
const TREAD_PITCHES = 72;

// Half the tyre's cross-section, from the rim out to the middle of the tread: radius, z.
const SECTION = [
  [0.226, 0.079], [0.234, 0.087], [0.247, 0.0945], [0.264, 0.0995], [0.283, 0.101], [0.3, 0.0985],
  [0.314, 0.092], [0.325, 0.0825], [0.332, 0.072], [0.3355, 0.06], [0.3378, 0.04], [TYRE_RADIUS, 0],
];

function tyreGeometry() {
  const half = new THREE.SplineCurve(SECTION.map(([r, z]) => new THREE.Vector2(r, z))).getSpacedPoints(30);
  const outline = [...half, ...half.slice(0, -1).reverse().map(({ x, y }) => new THREE.Vector2(x, -y))].reverse();
  return new THREE.LatheGeometry(outline, 160).rotateX(Math.PI / 2);
}

// One pitch of the tread, as heights: white blocks and black grooves. `v` runs across the tread.
function treadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 128, 512);
  ctx.strokeStyle = '#000';
  // Zigzag grooves run right round the tyre.
  for (const [y, width] of [[128, 15], [214, 11], [298, 11], [384, 15]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = -1; i <= 5; i += 1) ctx.lineTo(i * 32, y + (i % 2 ? 11 : -11));
    ctx.stroke();
  }
  // Slots cut the shoulders into blocks, and fine sipes cross the ribs.
  for (const shift of [-128, 0, 128]) {
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(shift + 74, 0);
    ctx.lineTo(shift + 60, 120);
    ctx.moveTo(shift + 10, 512);
    ctx.lineTo(shift + 24, 392);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (const [x, y] of [[20, 140], [84, 226], [36, 310]]) {
      ctx.moveTo(shift + x, y + 8);
      ctx.lineTo(shift + x + 24, y + 62);
    }
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
}

const TYRE_VERTEX = `
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vTurned;
  void main() {
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vTurned = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
// Matt black rubber: hardly any colour of its own, and a broad soft sheen from the hall.
const TYRE_FRAGMENT = `
  uniform sampler2D tread;
  uniform samplerCube hall;
  uniform float mirrored;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vTurned;

  vec3 light(vec3 ray, float blur) { return textureLod(hall, vec3(-ray.x, ray.yz), blur).rgb; }

  void main() {
    vec3 n = normalize(vTurned);
    vec3 eye = cameraPosition;
    vec3 at = vWorld;
    if (mirrored > 0.5) { eye.y = -eye.y; at.y = -at.y; n.y = -n.y; }
    vec3 toEye = normalize(eye - at);

    float radius = length(vLocal.xy);
    float turn = atan(vLocal.y, vLocal.x) / 6.2831853;
    float across = vLocal.z / 0.172 + 0.5;
    // Derivatives of the angle taken on whichever branch has no seam here.
    float other = fract(turn + 0.5);
    vec2 dx = vec2(abs(dFdx(turn)) < abs(dFdx(other)) ? dFdx(turn) : dFdx(other), dFdx(across));
    vec2 dy = vec2(abs(dFdy(turn)) < abs(dFdy(other)) ? dFdy(turn) : dFdy(other), dFdy(across));
    vec2 pitch = vec2(${TREAD_PITCHES.toFixed(1)}, 1.0);
    float height = textureGrad(tread, vec2(turn, across) * pitch, dx * pitch, dy * pitch).r;
    float crown = smoothstep(0.319, 0.327, radius);
    height = mix(1.0, height, crown);

    // Moulded rings on the sidewall catch a thread of light.
    float ring = 0.0;
    float thin = max(fwidth(radius), 0.0007);
    ring += smoothstep(thin * 1.6, 0.0, abs(radius - 0.2465));
    ring += smoothstep(thin * 1.6, 0.0, abs(radius - 0.3085)) * 0.8;
    ring += smoothstep(thin * 1.6, 0.0, abs(radius - 0.3125)) * 0.5;

    float facing = max(0.0, dot(n, toEye));
    float edge = pow(1.0 - facing, 5.0);
    vec3 grey = vec3(0.3, 0.59, 0.11);
    float soft = dot(light(n, 7.0), grey);
    float sheen = dot(light(reflect(-toEye, n), 5.5), grey);
    vec3 rubber = vec3(0.07, 0.071, 0.074) * (0.35 + soft * 1.1);
    rubber += vec3(0.97, 0.99, 1.0) * sheen * (0.085 + 0.22 * edge) * mix(1.0, 0.7, crown);
    rubber *= 1.0 + ring * 0.55;
    rubber *= mix(mix(0.18, 0.5, smoothstep(0.045, 0.075, abs(vLocal.z))), 1.0, height);
    // Darker up inside the arch, where the rim meets the bead, and against the floor.
    rubber *= 1.0 - 0.55 * smoothstep(0.45, 0.67, at.y);
    rubber *= mix(0.45, 1.0, smoothstep(0.226, 0.242, radius));
    rubber *= mix(0.25, 1.0, smoothstep(0.0, 0.11, at.y));
    gl_FragColor = vec4(rubber, 1.0);
  }
`;

const lathe = (points, segments = 96) =>
  new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments).rotateX(Math.PI / 2);

// A polished lip, a step, and the deep barrel the spokes are laced into.
function rimGeometry() {
  const lip = new THREE.SplineCurve(
    [[0.224, 0.074], [0.2335, 0.08], [0.2375, 0.0875], [0.2345, 0.0935], [0.2275, 0.0925], [0.221, 0.086], [0.2165, 0.077]]
      .map(([r, z]) => new THREE.Vector2(r, z))
  ).getSpacedPoints(28);
  return mergeGeometries([
    new THREE.LatheGeometry(lip, 128).rotateX(Math.PI / 2),
    lathe([[0.2165, 0.077], [0.2095, 0.0745]], 128),
    lathe([[0.2095, 0.0745], [0.2045, 0.066], [0.2015, 0.05], [0.2, 0.03]], 128),
    lathe([[0.2, 0.03], [0.1965, 0.022], [0.1885, 0.018], [0.187, -0.02], [0.187, -0.06]], 128),
  ]);
}

function spokesGeometry() {
  const spokes = [];
  const up = new THREE.Vector3(0, 1, 0);
  const lace = (count, hub, rim, sweep, phase) => {
    for (let i = 0; i < count; i += 1) {
      const angle = ((i + phase) / count) * Math.PI * 2;
      const lean = i % 2 ? sweep : -sweep;
      const from = new THREE.Vector3(Math.cos(angle) * hub[0], Math.sin(angle) * hub[0], hub[1]);
      const to = new THREE.Vector3(Math.cos(angle + lean) * rim[0], Math.sin(angle + lean) * rim[0], rim[1]);
      const along = to.clone().sub(from);
      const spoke = new THREE.CylinderGeometry(0.0021, 0.0021, along.length(), 6, 1, true);
      spoke.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, along.normalize()));
      spoke.translate(...from.add(to).multiplyScalar(0.5).toArray());
      spokes.push(spoke);
    }
  };
  lace(24, [0.036, 0.066], [0.1995, 0.034], 0.42, 0);
  lace(24, [0.046, -0.03], [0.1995, 0.03], 0.5, 0.25);
  lace(24, [0.046, -0.034], [0.1885, 0.012], 0.3, 0.6);
  return mergeGeometries(spokes);
}

// The hub, and the three-eared nut that holds the wheel on.
function hubGeometry() {
  const nut = new THREE.Shape();
  const ears = 3;
  for (let i = 0; i <= 90; i += 1) {
    const angle = (i / 90) * Math.PI * 2;
    const ear = Math.max(0, Math.cos((angle - Math.PI / 2) * ears) * 0.5 + 0.5) ** 2.6;
    const r = 0.03 + 0.047 * ear;
    nut[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  const wings = new THREE.ExtrudeGeometry(nut, {
    depth: 0.005, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 4, curveSegments: 4,
  });
  // The ears sweep back towards the wheel.
  const { position } = wings.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const reach = Math.max(0, Math.hypot(position.getX(i), position.getY(i)) - 0.03);
    position.setZ(i, position.getZ(i) + 0.076 - reach * 0.32);
  }
  wings.computeVertexNormals();
  const plain = (geometry) => (geometry.index ? geometry.toNonIndexed() : geometry);
  return mergeGeometries(
    [
      wings,
      lathe([[0.05, -0.04], [0.05, -0.028], [0.034, -0.02], [0.032, 0.05], [0.041, 0.06], [0.041, 0.069], [0.031, 0.074]], 48),
      lathe([[0.0275, 0.08], [0.0275, 0.092], [0.0255, 0.0955], [0.0215, 0.0965], [0.0195, 0.0945], [0.012, 0.0975], [0.0001, 0.0985]], 48),
    ].map(plain)
  );
}

// Returns a function that makes one wheel; every wheel shares the same geometry and materials.
export function createWheels(hallCube, createChromeMaterial) {
  const tread = treadTexture();
  const rubber = new THREE.ShaderMaterial({
    uniforms: { tread: { value: tread }, hall: { value: hallCube }, mirrored: { value: 0 } },
    vertexShader: TYRE_VERTEX,
    fragmentShader: TYRE_FRAGMENT,
  });
  const alloy = createChromeMaterial(hallCube, { polish: 0.23, shade: 0.3, blur: 0.8, side: THREE.DoubleSide });
  const wire = createChromeMaterial(hallCube, { polish: 0.56, shade: 0.2, blur: 1 });
  const nut = createChromeMaterial(hallCube, { polish: 0.26, shade: 0.3, blur: 0.8 });
  const drum = new THREE.MeshBasicMaterial({ color: 0x0b0b0c });
  const disc = new THREE.MeshBasicMaterial({ color: 0x1d1c1b });
  const parts = [
    [tyreGeometry(), rubber],
    [rimGeometry(), alloy],
    [spokesGeometry(), wire],
    [hubGeometry(), nut],
    [new THREE.CircleGeometry(0.19, 64).translate(0, 0, -0.056), drum],
    [new THREE.RingGeometry(0.075, 0.142, 64).translate(0, 0, -0.05), disc],
  ];
  return {
    tread,
    makeWheel() {
      const wheel = new THREE.Group();
      for (const [geometry, material] of parts) wheel.add(new THREE.Mesh(geometry, material));
      return wheel;
    },
  };
}
