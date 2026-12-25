import * as THREE from 'three';
import { buildCabin } from './heroCabin.js';
import { FRAMING, HALL } from './heroMotion.js';
import { WINDOW_FRAMES, WIPERS } from './heroWindowFrames.js';

// The photographs already carry their lighting, so colours pass through untouched.
THREE.ColorManagement.enabled = false;

const SKINS = ['side', 'rear', 'fl', 'front'];
const WHEELS = [0, 2.649];
const HUB_HEIGHT = 0.341;
const WARM = [1.0, 0.8, 0.56];

function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function floorTexture() {
  return paint(1024, 1024, (ctx, w, h) => {
    const random = createRandom(23);
    ctx.fillStyle = '#26272a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const x = random() * w;
      const y = random() * h;
      const r = 12 + random() * 70;
      const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
      fill.addColorStop(0, random() > 0.5 ? 'rgba(74,78,84,0.10)' : 'rgba(0,0,0,0.13)');
      fill.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fill;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 46; i += 1) {
      let x = random() * w;
      let y = random() * h;
      let heading = random() * 6.28;
      ctx.strokeStyle = `rgba(176,180,184,${0.05 + random() * 0.15})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 0; step < 14; step += 1) {
        heading += (random() - 0.5) * 0.9;
        x += Math.cos(heading) * 14;
        y += Math.sin(heading) * 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(150,146,138,0.34)';
    ctx.lineWidth = 1.6;
    for (const at of [0, 512]) {
      ctx.strokeRect(at, -4, 512, h + 8);
      ctx.strokeRect(-4, at, w + 8, 512);
    }
  });
}

function skylightTexture() {
  return paint(1024, 256, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#dfe9ee');
    sky.addColorStop(0.5, '#fbfcfa');
    sky.addColorStop(1, '#d6e2e8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6d7272';
    for (let x = 0; x <= w; x += 64) ctx.fillRect(x - 2, 0, 4, h);
    for (let y = 0; y <= h; y += 64) ctx.fillRect(0, y - 2, w, 4);
  });
}

function shadowTexture() {
  return paint(1024, 512, (ctx, w, h) => {
    // Soft chassis ambient occlusion shadow beneath the body.
    ctx.save();
    ctx.filter = 'blur(26px)';
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.5, w * 0.37, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tight dark contact ellipses anchored directly beneath all four tires.
    // Shadow plane covers 6.3m x 2.9m centered at (1.38, 0); wheels sit at x=0, 2.649, z=±0.715.
    const toU = (x) => (x - 1.38) / 6.3 + 0.5;
    const toV = (z) => z / 2.9 + 0.5;
    ctx.save();
    ctx.filter = 'blur(9px)';
    ctx.fillStyle = 'rgba(0,0,0,0.98)';
    for (const wx of WHEELS) {
      for (const wz of [-0.715, 0.715]) {
        ctx.beginPath();
        ctx.ellipse(toU(wx) * w, toV(wz) * h, w * 0.068, h * 0.062, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  });
}

// Procedural vintage bias-ply tyre texture: circumferential tread ribs + soft sidewall rings.
function tyreTexture() {
  return paint(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#18181a';
    ctx.fillRect(0, 0, w, h);

    // Circumferential tread channels across the crown (middle vertical band).
    ctx.fillStyle = '#09090b';
    for (const frac of [0.34, 0.42, 0.5, 0.58, 0.66]) {
      ctx.fillRect(0, h * frac - 2, w, 4);
    }

    // Fine shoulder sipes & tread blocks along the tyre circumference.
    const random = createRandom(91);
    ctx.strokeStyle = 'rgba(8,8,10,0.85)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.28);
      ctx.lineTo(x + 4, h * 0.36);
      ctx.moveTo(x, h * 0.72);
      ctx.lineTo(x + 4, h * 0.64);
      ctx.stroke();
    }

    // Subtle raised classic sidewall bead rings.
    for (const frac of [0.17, 0.21, 0.79, 0.83]) {
      ctx.strokeStyle = 'rgba(52,52,56,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * frac);
      ctx.lineTo(w, h * frac);
      ctx.stroke();
    }

    // Micro rubber grain so tyres never look like flat plastic rings.
    for (let i = 0; i < 2400; i += 1) {
      const gx = random() * w;
      const gy = random() * h;
      const shade = random() > 0.5 ? 36 : 12;
      ctx.fillStyle = `rgba(${shade},${shade},${shade + 2},0.16)`;
      ctx.fillRect(gx, gy, 2, 2);
    }
  });
}

// Mirror-polished chrome shader sampling the live hall environment cube with Fresnel.
const CHROME_VERTEX = `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const CHROME_FRAGMENT = `
  uniform samplerCube hall;
  uniform float mirrored;
  uniform float polish; // the least light the metal gives back, for thin trim
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 eye = cameraPosition;
    if (mirrored > 0.5) eye.y = -eye.y;
    vec3 toEye = normalize(eye - vWorldPos);
    vec3 r = reflect(-toEye, n);
    vec3 env = textureCube(hall, vec3(-r.x, r.yz), 0.0).rgb;
    float fresnel = 0.65 + 0.35 * pow(1.0 - max(0.0, dot(n, toEye)), 4.0);
    float skyBand = smoothstep(0.15, 0.7, r.y);
    float floorBand = smoothstep(0.0, -0.45, r.y);
    vec3 chrome = env * mix(0.88, 1.32, skyBand) * mix(1.0, 0.42, floorBand);
    chrome += vec3(0.95, 0.94, 0.92) * pow(max(0.0, r.y), 10.0) * 0.45;
    chrome = max(chrome * fresnel, polish * vec3(1.0, 0.98, 0.95) * (0.55 + 0.45 * n.y));
    gl_FragColor = vec4(clamp(chrome, 0.0, 1.0), 1.0);
  }
`;

// Realistic shaded classic rubber tyre with overhead skylight sheen & ground contact AO.
const TYRE_VERTEX = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const TYRE_FRAGMENT = `
  uniform sampler2D map;
  uniform float mirrored;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vec3 tex = texture2D(map, vUv).rgb;
    vec3 n = normalize(vWorldNormal);
    vec3 eye = cameraPosition;
    vec3 p = vWorldPos;
    if (mirrored > 0.5) {
      eye.y = -eye.y;
      p.y = -p.y;
    }
    vec3 toEye = normalize(eye - p);
    float topLight = max(0.0, n.y);
    float sideFill = 0.35 + 0.35 * abs(n.z);
    float groundBounce = smoothstep(0.18, 0.0, p.y) * max(0.0, -n.y);
    float rimSpec = pow(1.0 - max(0.0, dot(n, toEye)), 4.0) * (0.2 + 0.8 * topLight);
    float contactAo = smoothstep(0.0, 0.14, p.y);
    vec3 lit = tex * (0.55 + sideFill * 0.6 + topLight * 1.15);
    lit += vec3(0.16, 0.15, 0.14) * rimSpec;
    lit += vec3(0.08, 0.07, 0.055) * groundBounce;
    lit *= mix(0.28, 1.0, contactAo);
    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
  }
`;

function createChromeMaterial(hallCube, polish = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { hall: { value: hallCube }, mirrored: { value: 0 }, polish: { value: polish } },
    vertexShader: CHROME_VERTEX,
    fragmentShader: CHROME_FRAGMENT,
  });
}

function createTyreMaterial(tex) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, mirrored: { value: 0 } },
    vertexShader: TYRE_VERTEX,
    fragmentShader: TYRE_FRAGMENT,
  });
}

// Bake the hall's light into vertex colours: a warm wash rising from the foot of the walls,
// cool daylight from above, and a little shape from the direction each face points.
function bakeLight(geometry, glow = 1) {
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i);
    const inward =
      -(position.getX(i) - HALL.centre) * normal.getX(i) - position.getZ(i) * normal.getZ(i);
    const facing = Math.max(-1, Math.min(1, inward / 5));
    const day = 0.53 + 0.17 * facing + 0.13 * normal.getZ(i) + 0.07 * normal.getX(i) - 0.022 * y;
    // Pools of light sit between the columns, 4 m apart.
    const along = Math.abs(normal.getZ(i)) > 0.5 ? position.getX(i) - HALL.centre - 2 : position.getZ(i);
    const pool = 0.5 + 0.5 * Math.cos((along * Math.PI) / 2);
    const wash = glow * (0.75 * Math.exp(-y / 0.5) + 0.24 * pool * Math.exp(-((y - 2.6) ** 2) / 2.6));
    for (let c = 0; c < 3; c += 1) {
      colors[i * 3 + c] = Math.max(0.04, day * [1, 0.97, 0.93][c] + wash * WARM[c]);
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function columnGeometry(x, z) {
  const around = 120;
  const heights = [0, 0.18, 0.181, 0.3, 0.34, 0.9, 1.6, 2.6, 3.6, 4.55, 4.66, 4.78, 4.95];
  const radii = [0.62, 0.62, 0.56, 0.56, 0.44, 0.435, 0.43, 0.415, 0.395, 0.375, 0.42, 0.53, 0.53];
  const positions = [];
  const uvs = [];
  const indices = [];
  heights.forEach((y, row) => {
    for (let i = 0; i <= around; i += 1) {
      const angle = (i / around) * Math.PI * 2;
      const fluted = row >= 4 && row <= 9;
      const radius = radii[row] - (fluted ? 0.032 * Math.abs(Math.sin(angle * 10)) : 0);
      positions.push(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
      uvs.push(i / around, y / 5);
    }
  });
  for (let row = 0; row < heights.length - 1; row += 1) {
    for (let i = 0; i < around; i += 1) {
      const a = row * (around + 1) + i;
      const b = a + around + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return bakeLight(geometry, 0.55);
}

function boxAt(width, height, depth, x, y, z, glow) {
  const geometry = new THREE.BoxGeometry(width, height, depth, 4, 12, 4);
  geometry.translate(x, y, z);
  return bakeLight(geometry, glow);
}

function buildHall(stone) {
  const hall = new THREE.Group();
  stone.wrapS = THREE.MirroredRepeatWrapping;
  stone.wrapT = THREE.MirroredRepeatWrapping;
  const plaster = new THREE.MeshBasicMaterial({ color: 0xc4b59c, vertexColors: true });
  const wallStone = new THREE.MeshBasicMaterial({ map: stone, vertexColors: true });
  const columnStone = new THREE.MeshBasicMaterial({ color: 0xd9ceba, vertexColors: true });
  const { centre, halfLength, halfWidth, ceiling, columnZ, columnX } = HALL;

  const addWall = (length, x, z, turn) => {
    const geometry = new THREE.PlaneGeometry(length, ceiling, 90, 40);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * length) / 2.3, (uv.getY(i) * ceiling) / 1.97);
    geometry.rotateY(turn);
    geometry.translate(x, ceiling / 2, z);
    hall.add(new THREE.Mesh(bakeLight(geometry), wallStone));
  };
  addWall(halfLength * 2, centre, -halfWidth, 0);
  addWall(halfLength * 2, centre, halfWidth, Math.PI);
  addWall(halfWidth * 2, centre - halfLength, 0, Math.PI / 2);
  addWall(halfWidth * 2, centre + halfLength, 0, -Math.PI / 2);

  const cove = new THREE.MeshBasicMaterial({ color: 0xffd79c });
  for (const side of [-1, 1]) {
    const long = new THREE.Mesh(new THREE.BoxGeometry(halfLength * 2, 0.05, 0.05), cove);
    long.position.set(centre, 0.3, side * (halfWidth - 0.04));
    const short = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, halfWidth * 2), cove);
    short.position.set(centre + side * (halfLength - 0.04), 0.3, 0);
    hall.add(long, short);
    hall.add(new THREE.Mesh(boxAt(halfLength * 2, 0.26, 0.3, centre, 0.13, side * (halfWidth - 0.15), 0.1), plaster));
    hall.add(new THREE.Mesh(boxAt(0.3, 0.26, halfWidth * 2, centre + side * (halfLength - 0.15), 0.13, 0, 0.1), plaster));

    for (const x of columnX) {
      hall.add(new THREE.Mesh(columnGeometry(centre + x, side * columnZ), columnStone));
      hall.add(new THREE.Mesh(boxAt(0.9, 5, 0.35, centre + x, 2.5, side * (halfWidth - 0.17), 0.8), wallStone));
    }
    for (const z of [-2.6, 2.6]) {
      hall.add(new THREE.Mesh(columnGeometry(centre + side * (halfLength - 1.8), z), columnStone));
    }
    // Entablature, with a cornice step
    hall.add(new THREE.Mesh(boxAt(halfLength * 2, 0.62, 1.1, centre, 5.26, side * columnZ, 0), plaster));
    hall.add(new THREE.Mesh(boxAt(halfLength * 2, 0.14, 1.4, centre, 5.64, side * columnZ, 0), plaster));
    hall.add(new THREE.Mesh(boxAt(1.1, 0.62, halfWidth * 2, centre + side * (halfLength - 1.8), 5.26, 0, 0), plaster));
    hall.add(new THREE.Mesh(boxAt(1.4, 0.14, halfWidth * 2, centre + side * (halfLength - 1.8), 5.64, 0, 0), plaster));
  }

  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(halfLength * 2, halfWidth * 2).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x8d8371 })
  );
  roof.position.set(centre, ceiling, 0);
  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(halfLength * 1.35, 4.4).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: skylightTexture() })
  );
  skylight.name = 'skylight';
  skylight.position.set(centre, ceiling - 0.02, 0);
  hall.add(roof, skylight);
  return hall;
}

// Polished marble: the hall and car mirrored below it show through, more at grazing angles.
const FLOOR_VERTEX = `
  uniform vec2 tiles;
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv * tiles;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const FLOOR_FRAGMENT = `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    float upright = normalize(cameraPosition - vWorld).y;
    vec3 stone = texture2D(map, vUv).rgb * 1.35;
    gl_FragColor = vec4(stone, mix(0.42, 0.76, smoothstep(0.04, 0.34, upright)));
  }
`;

const BODY_VERTEX = `
  attribute vec4 skinA; // side, rear
  attribute vec4 skinB; // front three-quarter, front
  attribute vec4 skinWeight;
  attribute vec2 sheet;
  varying vec2 vSheet;
  varying vec4 vSkinA;
  varying vec4 vSkinB;
  varying vec4 vWeight;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vSkinA = skinA;
    vSkinB = skinB;
    vWeight = skinWeight;
    vSheet = sheet;
    vPoint = position;
    vNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// The car's own photographs, projected onto its body from where each one was taken.
const BODY_FRAGMENT = `
  uniform sampler2D side;
  uniform sampler2D rear;
  uniform sampler2D fl;
  uniform sampler2D front;
  uniform sampler2D glass; // window openings, laid out over the rows and columns of the body
  varying vec2 vSheet;
  uniform samplerCube hall;
  uniform float mirrored;
  varying vec4 vSkinA;
  varying vec4 vSkinB;
  varying vec4 vWeight;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec3 vWorld;

  vec3 look(sampler2D image, vec2 uv) { return texture2D(image, vec2(uv.x, 1.0 - uv.y)).rgb; }

  // How much of the hall's skylight a reflected ray meets: bright panes between dark bars.
  float skylight(vec3 from, vec3 ray) {
    vec2 hit = (from + ray * ((${HALL.ceiling.toFixed(2)} - from.y) / max(ray.y, 0.05))).xz - vec2(${HALL.centre.toFixed(2)}, 0.0);
    vec2 blur = clamp(fwidth(hit), 0.0, 0.5);
    vec2 edge = smoothstep(vec2(0.0), 0.12 + blur * 2.0, vec2(${(HALL.halfLength * 0.675).toFixed(3)}, 2.2) - abs(hit));
    vec2 bar = abs(fract(hit / 1.1) - 0.5) * 1.1;
    vec2 panes = mix(smoothstep(vec2(0.03), 0.055 + blur, 0.55 - bar), vec2(0.9), smoothstep(0.15, 0.4, blur));
    edge *= smoothstep(0.05, 0.12, ray.y);
    return edge.x * edge.y * mix(0.3, 1.0, panes.x * panes.y);
  }

  void main() {
    vec2 hub = vec2(vPoint.x - (vPoint.x < 1.3 ? ${WHEELS[0].toFixed(3)} : ${WHEELS[1].toFixed(3)}), vPoint.y - ${HUB_HEIGHT.toFixed(3)});
    float arch = length(hub);
    if (arch < 0.375 && abs(vPoint.z) > 0.45) discard;

    // One photograph per area at the front, or the headlamps show twice: the bonnet and grille
    // come from the front view, and each lamp from the photograph nearest to where the camera is.
    vec4 weight = vWeight;
    vec3 eye = cameraPosition;
    if (mirrored > 0.5) eye.y = -eye.y;
    float ahead = 1.0 - smoothstep(0.1, 0.4, vPoint.x);
    float corner = smoothstep(0.5, 0.58, abs(vPoint.z));
    float fromSide = smoothstep(0.26, 0.46, abs(eye.z) / length(eye.xz - vec2(-0.4, 0.0)));
    fromSide = max(fromSide, smoothstep(-1.5, 0.0, eye.x));
    float useCorner = corner * fromSide;
    weight.z *= mix(1.0, useCorner, ahead);
    weight.x *= mix(1.0, fromSide, ahead);
    weight.w *= mix(1.0, 1.0 - useCorner * step(0.002, vWeight.z), ahead);
    weight.w += 0.5 * ahead * corner * (1.0 - fromSide);
    // Likewise the tail lamps, once the camera is behind the car.
    float fromBehind = smoothstep(0.2, 0.5, (eye.x - 1.4) / length(eye.xz - vec2(1.4, 0.0)));
    weight.x *= 1.0 - fromBehind * smoothstep(3.4, 3.55, vPoint.x) * step(0.004, vWeight.y);

    vec3 photo = look(side, vSkinA.xy) * weight.x + look(rear, vSkinA.zw) * weight.y
      + look(fl, vSkinB.xy) * weight.z + look(front, vSkinB.zw) * weight.w;
    float weightSum = dot(weight, vec4(1.0));
    float pane = texture2D(glass, vec2((vSheet.x - 0.28) / 0.44, 1.0 - (vSheet.y - 0.39) / 0.41)).r;
    float soft = clamp(fwidth(pane) * 0.8, 0.06, 0.4); // about a pixel wide at any distance
    pane = vPoint.y > 0.9 ? smoothstep(0.5 - soft, 0.5 + soft, pane) : 0.0;
    #ifdef GLASS
      if (pane < 0.01) discard;
    #else
      if (pane >= 0.01) discard;
    #endif
    if (weightSum > 0.01) {
      photo /= weightSum;
    }
    float covered = clamp(smoothstep(0.02, 0.22, weightSum), 0.0, 1.0);

    vec3 n = normalize(vNormal);
    vec3 toEye = normalize(eye - vPoint);
    bool outside = dot(n, toEye) > 0.0; // gl_FrontFacing is reversed while far glass is drawn
    if (!outside) n = -n;
    vec3 bounce = reflect(-toEye, n);
    vec3 shine = textureCube(hall, vec3(-bounce.x, bounce.yz), 0.8).rgb;
    float fresnel = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, toEye)), 4.6);

    // Rich deep midnight-sapphire clearcoat matching the original Marengo Solare GT finish
    // (also eliminates the dark matte strip down the rear trunk spine where photo weight drops).
    // No photograph shows the middle of the boot lid squarely, so it is plain paint.
    float lid = smoothstep(0.36, 0.14, abs(vPoint.z)) * smoothstep(3.14, 3.24, vPoint.x)
      * smoothstep(3.77, 3.71, vPoint.x) * step(0.75, vPoint.y);
    photo = mix(photo, vec3(0.085, 0.085, 0.155), lid);
    covered = max(covered, lid);
    vec3 daylight = shine * vec3(0.72, 0.88, 1.12);
    vec3 lacquer = vec3(0.016, 0.046, 0.138) * (0.48 + 0.78 * max(0.0, n.y)) + daylight * (fresnel * 0.92 + 0.11);
    vec3 photoLit = photo * 0.98 + shine * fresnel * 0.24;
    vec3 color = mix(lacquer, photoLit, covered);

    // Smooth dark ambient shading inside the wheel arch lips.
    color *= mix(0.14, 1.0, smoothstep(0.375, 0.415, arch) * smoothstep(0.17, 0.32, vPoint.y));

    // Seen from inside: headlining above the waistline, trim below it.
    if (!outside) {
      color = mix(vec3(0.05, 0.04, 0.035), vec3(0.23, 0.175, 0.125), smoothstep(0.75, 1.0, vPoint.y));
      color *= 0.8 + 0.3 * smoothstep(1.0, 1.3, vPoint.y);
    }
    #ifdef GLASS
      // Clear glass: a trace of tint, the hall at shallow angles, and the skylight overhead.
      // The screens are one even curve, smoother than the body mesh they are cut from.
      float across = abs(vSheet.x - 0.5);
      bool windscreen = vPoint.x < 1.045 + (vPoint.y - 0.935) * 0.9;
      bool rearScreen = vPoint.x > 2.3 && across < (vSheet.y < 0.677 ? 0.13 : 0.2);
      if (outside && windscreen) n = normalize(vec3(-0.55, 0.83, vPoint.z * 0.42));
      if (outside && rearScreen) n = normalize(vec3(0.4, 0.9, vPoint.z * 0.5));
      bounce = reflect(-toEye, n);
      float tint = outside ? 0.1 : 0.04;
      float mirror = outside ? 0.05 + 0.6 * pow(1.0 - max(0.0, dot(n, toEye)), 4.0) : 0.0;
      float sky = outside ? 0.66 * skylight(vPoint, bounce) : 0.0;
      vec3 sheen = textureCube(hall, vec3(-bounce.x, bounce.yz), 0.0).rgb * mirror + vec3(0.04, 0.05, 0.05) * tint;
      sheen = mix(sheen, vec3(0.84, 0.88, 0.9), sky);
      gl_FragColor = vec4(mix(color, sheen, pane), mix(1.0, mix(tint + mirror * 0.8, 1.0, sky), pane));
    #else
      gl_FragColor = vec4(color, 1.0);
    #endif
  }
`;

// The painted shell, and the window glass cut out of it.
function buildBody(buffer, skins, glass, hallCube) {
  const [rows, columns, flip] = new Uint32Array(buffer, 0, 3);
  const count = rows * columns;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buffer, 16, count * 3), 3));
  const uv = new THREE.InterleavedBuffer(new Uint16Array(buffer, 16 + count * 12, count * 8), 8);
  geometry.setAttribute('skinA', new THREE.InterleavedBufferAttribute(uv, 4, 0, true));
  geometry.setAttribute('skinB', new THREE.InterleavedBufferAttribute(uv, 4, 4, true));
  geometry.setAttribute(
    'skinWeight',
    new THREE.BufferAttribute(new Uint8Array(buffer, 16 + count * 28, count * 4), 4, true)
  );
  const sheet = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    sheet[i * 2] = (i % columns) / (columns - 1);
    sheet[i * 2 + 1] = Math.floor(i / columns) / (rows - 1);
  }
  geometry.setAttribute('sheet', new THREE.BufferAttribute(sheet, 2));
  const indices = [];
  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const a = row * columns + column;
      const b = a + columns;
      if (flip) indices.push(a, a + 1, b, a + 1, b + 1, b);
      else indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const uniforms = { hall: { value: hallCube }, mirrored: { value: 0 }, glass: { value: glass } };
  SKINS.forEach((name, i) => (uniforms[name] = { value: skins[i] }));
  const shader = { uniforms, vertexShader: BODY_VERTEX, fragmentShader: BODY_FRAGMENT, side: THREE.DoubleSide };
  const shell = new THREE.Mesh(geometry, new THREE.ShaderMaterial(shader));
  const panes = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      ...shader,
      defines: { GLASS: '' },
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      forceSinglePass: false, // far windows first, then the near ones
    })
  );
  panes.renderOrder = 3;
  return [shell, panes];
}

function tube(points, radius, material, flatten = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, radius, 14), material);
  mesh.scale.y = flatten;
  mesh.position.y = points[0][1] * (1 - flatten);
  return mesh;
}

const toPoints = (list, side = 1) =>
  Array.from({ length: list.length / 3 }, (_, i) => new THREE.Vector3(list[i * 3], list[i * 3 + 1], side * list[i * 3 + 2]).divideScalar(1000));

// Bright surrounds and black rubber seals round every window, and the wipers.
function buildWindowTrim(chrome) {
  const trim = new THREE.Group();
  const rubber = new THREE.MeshBasicMaterial({ color: 0x0b0b0c });
  const run = (points, radius, material, closed) => {
    const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    trim.add(new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 3, radius, 10, closed), material));
  };
  for (const [name, { chrome: surround, seal }] of Object.entries(WINDOW_FRAMES)) {
    const screen = name === 'windscreen' || name === 'rear';
    for (const side of screen ? [1] : [1, -1]) {
      run(toPoints(surround, side), screen ? 0.0095 : 0.006, chrome, true);
      run(toPoints(seal, side), screen ? 0.0075 : 0.0055, rubber, true);
    }
  }
  for (const { blade, arm } of WIPERS) {
    const armPoints = toPoints(arm);
    run(toPoints(blade), 0.0045, rubber, false);
    run(armPoints, 0.004, chrome, false);
    const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), chrome);
    pivot.position.copy(armPoints[0]);
    trim.add(pivot);
  }
  return trim;
}

function buildCar(buffer, textures, hallCube) {
  const car = new THREE.Group();
  const chrome = createChromeMaterial(hallCube);
  const rubberTex = tyreTexture();
  rubberTex.wrapS = THREE.RepeatWrapping;
  rubberTex.wrapT = THREE.ClampToEdgeWrapping;
  const rubber = createTyreMaterial(rubberTex);
  const dark = new THREE.MeshBasicMaterial({ color: 0x040406, side: THREE.DoubleSide });
  car.add(...buildBody(buffer, SKINS.map((name) => textures[name]), textures.glass, hallCube), buildCabin());
  car.add(buildWindowTrim(createChromeMaterial(hallCube, 0.72)));

  const tyre = new THREE.LatheGeometry(
    [[0.222, -0.088], [0.258, -0.098], [0.294, -0.101], [0.318, -0.092], [0.332, -0.076], [0.338, -0.052], [0.339, 0],
      [0.338, 0.052], [0.332, 0.076], [0.318, 0.092], [0.294, 0.101], [0.258, 0.098], [0.222, 0.088]]
      .map(([r, y]) => new THREE.Vector2(r, y)),
    72
  ).rotateX(Math.PI / 2);
  const face = new THREE.CircleGeometry(0.236, 64);
  // Crop the photograph to the rim, so it meets the tyre without a dark ring between them.
  const faceUv = face.attributes.uv;
  for (let i = 0; i < faceUv.count; i += 1) {
    faceUv.setXY(i, 0.5 + (faceUv.getX(i) - 0.5) * 0.9, 0.5 + (faceUv.getY(i) - 0.5) * 0.9);
  }
  const wheel = new THREE.MeshBasicMaterial({ map: textures.wheel });
  const well = new THREE.CylinderGeometry(0.4, 0.4, 0.37, 40, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  for (const x of WHEELS) {
    for (const side of [-1, 1]) {
      const tread = new THREE.Mesh(tyre, rubber);
      tread.position.set(x, HUB_HEIGHT - 0.003, side * 0.715);
      const spokes = new THREE.Mesh(face, wheel);
      spokes.position.set(x, HUB_HEIGHT - 0.003, side * 0.798);
      if (side < 0) spokes.rotation.y = Math.PI;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.234, 0.006, 10, 72), chrome);
      lip.position.set(x, HUB_HEIGHT - 0.003, side * 0.801);
      const arch = new THREE.Mesh(well, dark);
      arch.position.set(x, HUB_HEIGHT, side * 0.615);
      const back = new THREE.Mesh(new THREE.CircleGeometry(0.4, 40, 0, Math.PI), dark);
      back.position.set(x, HUB_HEIGHT, side * 0.44);
      car.add(tread, spokes, lip, arch, back);
    }
  }
  // Inner wings close the gaps round the wheel arches.
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 0.42), dark);
    wing.position.set(1.375, 0.53, side * 0.605);
    car.add(wing);
  }
  return { car, chrome, dark, rubberTex };
}

function mirrorBelowFloor(group) {
  const copy = group.clone();
  copy.scale.y = -1;
  copy.traverse((node) => {
    if (node.material?.uniforms?.mirrored) {
      const { uniforms, vertexShader, fragmentShader, side, defines } = node.material;
      const { transparent, premultipliedAlpha, depthWrite, forceSinglePass } = node.material;
      node.material = new THREE.ShaderMaterial({
        uniforms: { ...uniforms, mirrored: { value: 1 } },
        vertexShader,
        fragmentShader,
        side,
        defines,
        transparent,
        premultipliedAlpha,
        depthWrite,
        forceSinglePass,
      });
      if (transparent) node.renderOrder = -1; // under the floor
    }
  });
  return copy;
}

async function loadAssets() {
  const loader = new THREE.TextureLoader();
  const names = [...SKINS.map((name) => `skin-${name}`), 'glass', 'bumper', 'wheel', 'travertine'];
  const [buffer, ...images] = await Promise.all([
    fetch('/models/solare-gt.bin').then((response) => {
      if (!response.ok) throw new Error('Car model unavailable');
      return response.arrayBuffer();
    }),
    ...names.map((name) => loader.loadAsync(`/images/camera/${name}.webp`)),
  ]);
  const textures = {};
  names.forEach((name, i) => {
    images[i].anisotropy = 8;
    textures[name.replace('skin-', '')] = images[i];
  });
  return { buffer, textures };
}

// Where the rear bumper and overrider run in `bumper.webp`: x, y and half-thickness, in pixels
// of the 380 x 100 crop. The bumper runs from its tip
// to the middle of the car, doubling back where the overrider hides it.
const BUMPER_PHOTO = [[10, 48, 4], [30, 48, 9], [60, 51, 12], [100, 53, 12], [140, 51, 11], [162, 50, 10], [135, 51, 11], [105, 53, 12]];
const OVERRIDER_PHOTO = [[180, 69, 6], [189, 60, 6], [190, 45, 6], [186, 31, 6], [177, 25, 6]];

// A tube wrapped in the photograph of the part it stands for.
function photoTube(points, radius, flatten, photo, material, side) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(curve, 96, radius, 20);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const along = uv.getX(i);
    const middle = curve.getPointAt(along);
    const t = (side ? along : 1 - Math.abs(along * 2 - 1)) * (photo.length - 1);
    const a = photo[Math.floor(t)];
    const b = photo[Math.min(photo.length - 1, Math.floor(t) + 1)];
    const [x, y, half] = a.map((value, axis) => value + (b[axis] - value) * (t % 1));
    const up = (position.getY(i) - middle.y) / radius;
    const across = (position.getZ(i) - middle.z) / radius;
    uv.setXY(i, (x - (side ? across * side * half : 0)) / 380, 1 - (y - (side ? 0 : up * half)) / 100);
    position.setY(i, middle.y + up * radius * flatten);
  }
  return new THREE.Mesh(geometry, material);
}

function addTrim({ car, chrome, dark }, textures) {
  const metal = new THREE.MeshBasicMaterial({ map: textures.bumper });
  car.add(
    tube(
      [[-0.4, 0.368, 0.815], [-0.61, 0.366, 0.79], [-0.76, 0.364, 0.615], [-0.875, 0.36, 0.31], [-0.905, 0.36, 0],
        [-0.875, 0.36, -0.31], [-0.76, 0.364, -0.615], [-0.61, 0.366, -0.79], [-0.4, 0.368, -0.815]],
      0.022, chrome, 1.35
    ),
    photoTube(
      [[3.12, 0.43, 0.75], [3.24, 0.43, 0.8], [3.5, 0.43, 0.798], [3.69, 0.43, 0.745], [3.79, 0.43, 0.62], [3.845, 0.43, 0.38], [3.87, 0.43, 0],
        [3.845, 0.43, -0.38], [3.79, 0.43, -0.62], [3.69, 0.43, -0.745], [3.5, 0.43, -0.798], [3.24, 0.43, -0.8], [3.12, 0.43, -0.75]],
      0.033, 1.45, BUMPER_PHOTO, metal
    )
  );
  for (const side of [-1, 1]) {
    car.add(
      photoTube(
        [[3.74, 0.4, side * 0.46], [3.852, 0.388, side * 0.46], [3.876, 0.44, side * 0.46], [3.85, 0.505, side * 0.46], [3.79, 0.525, side * 0.46], [3.68, 0.525, side * 0.46]],
        0.032, 1, OVERRIDER_PHOTO, metal, side
      )
    );
    // Twin exhausts: dark pipes with short chrome tips
    for (const offset of [0, 0.078]) {
      const z = side * (0.36 + offset);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.6, 24, 1, true).rotateZ(Math.PI / 2), dark);
      pipe.position.set(3.4, 0.262, z);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.13, 24, 1, true).rotateZ(Math.PI / 2), chrome);
      tip.position.set(3.735, 0.262, z);
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.031, 24).rotateY(Math.PI / 2), dark);
      bore.position.set(3.796, 0.262, z);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 10, 32).rotateY(Math.PI / 2), chrome);
      lip.position.set(3.8, 0.262, z);
      car.add(pipe, tip, bore, lip);
    }
  }
}

// Build the hall and the parked car. Only `render` runs afterwards, and it only moves the camera.
export async function createHeroScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  try {
    const { buffer, textures } = await loadAssets();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e0d0b);
    const hall = buildHall(textures.travertine);
    scene.add(hall);

    const cube = new THREE.WebGLCubeRenderTarget(512, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const probe = new THREE.CubeCamera(0.1, 40, cube);
    probe.position.set(HALL.centre, 0.9, 0);
    probe.update(renderer, scene);

    // The probe needs full daylight; on screen the glass is dimmed so titles stay readable.
    hall.getObjectByName('skylight').material.color.set(0x6f757a);

    const parts = buildCar(buffer, textures, cube.texture);
    addTrim(parts, textures);
    scene.add(parts.car, mirrorBelowFloor(parts.car), mirrorBelowFloor(hall));

    const marble = floorTexture();
    marble.wrapS = THREE.RepeatWrapping;
    marble.wrapT = THREE.RepeatWrapping;
    marble.repeat.set((HALL.halfLength * 2) / 3.6, (HALL.halfWidth * 2) / 3.6);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL.halfLength * 2, HALL.halfWidth * 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { map: { value: marble }, tiles: { value: marble.repeat } },
        vertexShader: FLOOR_VERTEX,
        fragmentShader: FLOOR_FRAGMENT,
        transparent: true,
      })
    );
    floor.position.x = HALL.centre;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.3, 2.9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
    );
    shadow.position.set(1.38, 0.004, 0);
    shadow.renderOrder = 2;
    scene.add(floor, shadow);

    const camera = new THREE.PerspectiveCamera(FRAMING.fov, 1, 0.1, 60);
    return {
      render(pose, width, height) {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const size = renderer.getSize(new THREE.Vector2());
        if (size.x !== width || size.y !== height || renderer.getPixelRatio() !== ratio) {
          renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
        }
        camera.aspect = width / height;
        camera.fov = pose.fov;
        camera.position.set(...pose.eye);
        camera.lookAt(...pose.target);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      },
      dispose() {
        scene.traverse((node) => {
          node.geometry?.dispose();
          node.material?.map?.dispose();
          node.material?.uniforms?.map?.value.dispose();
          node.material?.dispose();
        });
        Object.values(textures).forEach((texture) => texture.dispose());
        parts.rubberTex?.dispose();
        cube.dispose();
        renderer.dispose();
      },
    };
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}
