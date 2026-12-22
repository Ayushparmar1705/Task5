// High-tessellation linen sheet shader. The rear corner peels first, sweeping smoothly
// over the roofline and settling completely onto the open marble footpath beside the car.
const VERTEX = `
  precision mediump float;
  attribute vec2 aUv;
  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uFit;
  uniform float uOffset;
  varying vec2 vUv;
  varying float vLight;
  varying float vSheen;
  varying float vSettle;

  float easeCubic(float t) {
    float c = clamp(t, 0.0, 1.0);
    return c * c * (3.0 - 2.0 * c);
  }

  void main() {
    vUv = aUv;

    // Cover full non-transparent sheet bounds without clamping artifacts
    float u = clamp((aUv.x - 0.10) / 0.83, 0.0, 1.0);
    float v = clamp((aUv.y - 0.35) / 0.53, 0.0, 1.0);

    // Max delay = 0.30, divided by 0.70 so every corner finishes settling at uProgress = 1.0
    float delay = 0.22 * u + 0.08 * (1.0 - v);
    float lift = easeCubic((uProgress - delay) / 0.70);
    float air = sin(lift * 3.141593);
    float settle = smoothstep(0.50, 1.0, lift);
    vSettle = settle;

    // Subtle idle draft before scrolling so the draped linen feels alive
    float idleBreath = (1.0 - smoothstep(0.0, 0.18, uProgress)) * (0.35 + 0.65 * v);
    float idleWave = sin(u * 8.5 + uTime * 1.35) * 0.0028 * idleBreath;

    // Dual-harmonic travelling fabric waves coupled to scroll & continuous breeze
    float phase1 = u * 13.0 - v * 6.5 - uProgress * 15.0 + uTime * 1.75;
    float phase2 = u * 23.0 + v * 11.0 - uProgress * 22.0 - uTime * 1.2;
    float hemWeight = 0.35 + 0.65 * v;

    // Natural gathered puddle cleanly seated on the open foreground-right marble footpath
    float wave1 = sin(u * 14.0 + v * 5.0);
    float wave2 = cos(u * 9.0 - v * 7.0);
    vec2 restPoint = vec2(
      0.49 + 0.39 * u + 0.022 * wave2 * (1.0 - 0.4 * v),
      0.765 + 0.112 * v + 0.016 * wave1 * (0.4 + 0.6 * (1.0 - v))
    );

    // Smooth blend from car silhouette onto the marble footpath
    vec2 point = mix(aUv, restPoint, pow(lift, 1.08));

    // Graceful canopy lift arc so fabric clears the roofline cleanly before settling down
    point.y -= 0.15 * air * (1.0 - 0.30 * v);

    // Sculpted billowing ripple while airborne, settling into crisp folds on the floor
    point.x += (0.040 * cos(phase1 * 0.85) + 0.015 * sin(phase2)) * air * sin(v * 3.141593);
    point.y += (0.036 * sin(phase1) + 0.013 * sin(phase2)) * air * hemWeight + idleWave;

    // Fold crest shading & subtle pleated texture across settled roof linen
    float foldCrest = 0.70 * cos(phase1) + 0.30 * cos(phase2);
    float roofPleat = 0.075 * sin(u * 26.0 + v * 12.0) * (1.0 - v);
    float floorShade = mix(1.0, 0.86 - 0.14 * v + 0.08 * wave1 - roofPleat, settle);
    vLight = (1.0 + 0.15 * foldCrest * air + 0.025 * cos(u * 8.5 + uTime * 1.35) * idleBreath) * floorShade;
    vSheen = max(0.0, foldCrest) * air * 0.085;

    vec2 position = vec2(point.x * 2.0 - 1.0, 1.0 - point.y * 2.0);
    position *= uFit;
    position.y += uOffset;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT = `
  precision mediump float;
  uniform sampler2D uTexture;
  uniform float uProgress;
  varying vec2 vUv;
  varying float vLight;
  varying float vSheen;
  varying float vSettle;

  void main() {
    vec4 fabric = texture2D(uTexture, vUv);
    // Warm tail-lamp glow dissipates cleanly to neutral ivory once the sheet lifts off bodywork
    float lamp = smoothstep(1.06, 1.28, fabric.r / max(fabric.g, 0.01));
    vec3 ivoryNeutral = vec3(fabric.g * 1.04, fabric.g, fabric.g * 0.92);
    fabric.rgb = mix(fabric.rgb, ivoryNeutral, lamp * max(smoothstep(0.0, 0.18, uProgress), vSettle));
    vec3 lit = fabric.rgb * vLight + vec3(vSheen * 1.02, vSheen * 0.96, vSheen * 0.86);
    gl_FragColor = vec4(lit, fabric.a);
  }
`;

export function createClothRenderer(canvas, source) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return null;
  const shaders = [];
  const compile = (type, code) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error('Cloth shader could not compile');
    }
    shaders.push(shader);
    return shader;
  };
  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Cloth shader could not link');
  } catch {
    shaders.forEach((shader) => gl.deleteShader(shader));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const columns = 112;
  const rows = 64;
  const vertices = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const left = column / columns;
      const right = (column + 1) / columns;
      const top = row / rows;
      const bottom = (row + 1) / rows;
      vertices.push(left, top, right, top, left, bottom, left, bottom, right, top, right, bottom);
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const uv = gl.getAttribLocation(program, 'aUv');
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, 'uTexture'), 0);
  const progressUniform = gl.getUniformLocation(program, 'uProgress');
  const timeUniform = gl.getUniformLocation(program, 'uTime');
  const fitUniform = gl.getUniformLocation(program, 'uFit');
  const offsetUniform = gl.getUniformLocation(program, 'uOffset');
  let progress = 0;
  let time = 0;
  let loaded = false;
  let disposed = false;

  const draw = (value = progress, clock = time) => {
    if (disposed || !loaded) return;
    progress = value;
    time = clock;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const portrait = width / height <= 1;
    const scale = (portrait ? Math.min : Math.max)(width / source.naturalWidth, height / source.naturalHeight);
    const fitX = source.naturalWidth * scale / width;
    const fitY = source.naturalHeight * scale / height;
    gl.uniform2f(fitUniform, fitX, fitY);
    gl.uniform1f(offsetUniform, portrait ? -0.08 * (1 - fitY) : 0);
    gl.uniform1f(progressUniform, progress);
    gl.uniform1f(timeUniform, time);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2);
  };
  const updateTexture = () => {
    if (disposed || !source.complete || !source.naturalWidth) return;
    try {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      loaded = true;
      draw();
    } catch {
      loaded = false;
    }
  };
  updateTexture();
  source.addEventListener('load', updateTexture);
  const observer = new ResizeObserver(() => draw());
  observer.observe(canvas);

  return {
    draw,
    dispose() {
      disposed = true;
      observer.disconnect();
      source.removeEventListener('load', updateTexture);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
    },
  };
}
