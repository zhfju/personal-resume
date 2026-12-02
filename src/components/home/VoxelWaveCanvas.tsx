import { useEffect, useRef } from 'react';
import type { AudioTelemetry, BeatImpulse } from '@/lib/use-ambient-audio';

interface VoxelWaveCanvasProps {
  isPlaying: boolean;
  readAudioTelemetry: () => AudioTelemetry;
  consumeImpulses: () => BeatImpulse[];
}

const GRID_COUNT = 112;
const PLATTER_HALF = 33.0;
const PLATTER_RADIUS = 32.6;
const PILLAR_WIDTH = 0.49;
const MAX_RIPPLES = 10;
const SETTLE_SECONDS = 0.75;

interface RippleSlot {
  x: number;
  z: number;
  birth: number;
  strength: number;
  kind: number;
  active: number;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in vec3 aInstance; // x, z, seed

uniform mat4 uViewProj;
uniform float uTime;
uniform float uAngle;
uniform float uPlayMix;
uniform vec4 uLowBands;   // subBass, bass, lowMid, mid
uniform vec3 uHighBands;  // highMid, treble, energy
uniform vec4 uRipples[${MAX_RIPPLES}];     // localX, localZ, birthTime, strength
uniform vec2 uRippleMeta[${MAX_RIPPLES}];  // kind (0 kick, 1 snare/accent), active
uniform vec3 uCamEye;

out vec3 vNormal;
out vec2 vUv;
out float vHeight;
out float vCrestGlow;
out float vRadialNorm;
out float vSeed;
out float vDepthDist;
out vec2 vNdc;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  v += 0.62 * valueNoise(p);
  v += 0.38 * valueNoise(p * 2.07 + vec2(4.3, -2.7));
  return v;
}

void main() {
  vec2 localXZ = aInstance.xy;
  float r = length(localXZ);
  float radialNorm = clamp(r / ${PLATTER_RADIUS.toFixed(1)}, 0.0, 1.0);
  float edgeMask = 1.0 - smoothstep(0.76, 1.0, radialNorm);

  // Subtle organic undulation ONLY when music is playing (scaled by uPlayMix)
  float n1 = fbm(localXZ * 0.11 + vec2(uTime * 0.20, -uTime * 0.14));
  float n2 = valueNoise(localXZ * 0.24 - vec2(uTime * 0.28, uTime * 0.17));
  float baseUndulation = (n1 * 0.72 + n2 * 0.28) * 0.92;

  float subBass = max(0.0, uLowBands.x - 0.12);
  float bass = max(0.0, uLowBands.y - 0.12);
  float lowMid = max(0.0, uLowBands.z - 0.1);
  float mid = max(0.0, uLowBands.w - 0.1);
  float highMid = max(0.0, uHighBands.x - 0.08);

  float theta = atan(localXZ.y, localXZ.x);
  float bassZone = exp(-pow(radialNorm / 0.36, 2.0)) * (subBass * 2.0 + bass * 1.8);
  float midDistance = (radialNorm - 0.42) / 0.24;
  float highDistance = (radialNorm - 0.7) / 0.22;
  float midZone = exp(-midDistance * midDistance) *
                  (lowMid * 1.35 + mid * 1.55) *
                  (0.72 + 0.28 * cos(theta * 3.0 - uTime * 1.4));
  float highZone = exp(-highDistance * highDistance) *
                   (highMid * 1.45) *
                   (0.65 + 0.35 * sin(theta * 5.0 + uTime * 1.9));

  float fftLift = bassZone + midZone + highZone;

  float rippleLift = 0.0;
  float crestGlow = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    if (uRippleMeta[i].y < 0.5) continue;
    float age = uTime - uRipples[i].z;
    if (age < 0.0 || age > 3.6) continue;

    bool isSharp = uRippleMeta[i].x > 0.5;
    float speed = isSharp ? 16.0 : 12.8;
    float width = isSharp ? 1.65 : 2.95;
    float fadeDist = isSharp ? 24.0 : 28.0;
    float hScale = isSharp ? 2.75 : 3.55;

    float waveRadius = age * speed;
    float d = length(localXZ - uRipples[i].xy) - waveRadius;
    float crestWidth = width * (1.0 + waveRadius * 0.018);
    float strength = exp(-waveRadius / fadeDist) * uRipples[i].w;
    float pulse = exp(-(d * d) / crestWidth) * strength;
    float wakeOffset = (d + 3.0) / 2.1;
    float wake = exp(-wakeOffset * wakeOffset) * strength * 0.36;

    rippleLift += (pulse + wake) * hScale;
    crestGlow = max(crestGlow, pulse * (isSharp ? 1.45 : 1.65));
  }

  // Strictly gated by uPlayMix: zero wave elevation when music is stopped
  float activeWave = (baseUndulation + fftLift + rippleLift) * uPlayMix;
  float totalElevation = (0.18 + activeWave) * (0.22 + 0.78 * edgeMask);
  totalElevation = clamp(totalElevation, 0.14, 5.4);

  float cs = cos(uAngle);
  float sn = sin(uAngle);
  vec2 worldCenterXZ = vec2(
    localXZ.x * cs - localXZ.y * sn,
    localXZ.x * sn + localXZ.y * cs
  );

  vec2 scaledFootprint = vec2(
    aPos.x * ${PILLAR_WIDTH.toFixed(3)},
    aPos.z * ${PILLAR_WIDTH.toFixed(3)}
  );
  vec2 rotFootprint = vec2(
    scaledFootprint.x * cs - scaledFootprint.y * sn,
    scaledFootprint.x * sn + scaledFootprint.y * cs
  );

  vec3 worldPos = vec3(
    worldCenterXZ.x + rotFootprint.x,
    -2.55 + aPos.y * totalElevation,
    worldCenterXZ.y + rotFootprint.y
  );

  vec3 rotNormal = vec3(
    aNormal.x * cs - aNormal.z * sn,
    aNormal.y,
    aNormal.x * sn + aNormal.z * cs
  );

  vNormal = rotNormal;
  vUv = aUv;
  vHeight = totalElevation;
  vCrestGlow = clamp(crestGlow * uPlayMix, 0.0, 1.0);
  vRadialNorm = radialNorm;
  vSeed = aInstance.z;
  vDepthDist = length(worldPos - uCamEye);

  vec4 clipPos = uViewProj * vec4(worldPos, 1.0);
  vNdc = clipPos.xy / max(0.0001, clipPos.w);
  gl_Position = clipPos;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec2 vUv;
in float vHeight;
in float vCrestGlow;
in float vRadialNorm;
in float vSeed;
in float vDepthDist;
in vec2 vNdc;

uniform float uPlayMix;

out vec4 fragColor;

void main() {
  if (uPlayMix <= 0.002) {
    discard;
  }

  bool isTop = vNormal.y > 0.5;
  float hNorm = clamp((vHeight - 0.18) / 3.8, 0.0, 1.0);
  float crest = clamp(max(vCrestGlow, smoothstep(0.28, 0.92, hNorm)), 0.0, 1.0);

  // Extra attenuation behind left editorial copy so foreground typography stays untouched
  float leftZoneX = 1.0 - smoothstep(-0.65, 0.16, vNdc.x);
  float midZoneY = 1.0 - smoothstep(0.16, 0.68, abs(vNdc.y));
  float copyGuard = leftZoneX * midZoneY;
  float guardedCrest = crest * mix(1.0, 0.50, copyGuard);

  float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float topRim = isTop ? (1.0 - smoothstep(0.02, 0.10, edgeDist)) : 0.0;
  float sideTopEdge = !isTop ? smoothstep(0.90, 1.0, vUv.y) : 0.0;
  float sideFalloff = isTop ? 1.0 : mix(0.24, 0.88, pow(clamp(vUv.y, 0.0, 1.0), 1.35));

  float dirShade = isTop
    ? 1.02
    : 0.70 + 0.30 * clamp(dot(normalize(vNormal), normalize(vec3(-0.45, 0.65, 0.6))), 0.0, 1.0);

  // Restrained, darker smoky-slate palette so waves read clearly without competing with text
  vec3 quietBase = vec3(0.082, 0.094, 0.125);
  if (vSeed > 0.974) {
    quietBase = mix(quietBase, vec3(0.16, 0.27, 0.36), 0.42);
  } else if (vSeed < 0.021) {
    quietBase = mix(quietBase, vec3(0.21, 0.24, 0.40), 0.38);
  }

  vec3 midTerrain = vec3(0.21, 0.24, 0.30);
  vec3 smokyCrest = vec3(0.62, 0.67, 0.75);

  vec3 body = mix(quietBase, midTerrain, smoothstep(0.05, 0.46, hNorm));
  body = mix(body, smokyCrest, pow(guardedCrest, 0.88));

  vec3 col = body * sideFalloff * dirShade;
  float rimBoost = (topRim * (0.07 + guardedCrest * 0.24)) + (sideTopEdge * (0.04 + guardedCrest * 0.14));
  col += vec3(0.52, 0.57, 0.72) * rimBoost;

  float fogFade = 1.0 - smoothstep(58.0, 86.0, vDepthDist);
  float discFade = 1.0 - smoothstep(0.72, 1.0, vRadialNorm);

  // Final opacity is bounded on the canvas, including overlaps between pillars.
  float baseAlpha = 0.32 + guardedCrest * 0.68;
  float alpha = baseAlpha * uPlayMix * fogFade * discFade;

  fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

function createUnitPillarVertices(): Float32Array {
  const verts: number[] = [];
  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number],
  ) => {
    verts.push(...p0, ...n, ...uv0, ...p1, ...n, ...uv1, ...p2, ...n, ...uv2);
    verts.push(...p0, ...n, ...uv0, ...p2, ...n, ...uv2, ...p3, ...n, ...uv3);
  };

  pushQuad(
    [-0.5, 1, -0.5],
    [-0.5, 1, 0.5],
    [0.5, 1, 0.5],
    [0.5, 1, -0.5],
    [0, 1, 0],
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  );
  pushQuad(
    [-0.5, 0, 0.5],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [-0.5, 1, 0.5],
    [0, 0, 1],
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  );
  pushQuad(
    [0.5, 0, -0.5],
    [-0.5, 0, -0.5],
    [-0.5, 1, -0.5],
    [0.5, 1, -0.5],
    [0, 0, -1],
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  );
  pushQuad(
    [0.5, 0, 0.5],
    [0.5, 0, -0.5],
    [0.5, 1, -0.5],
    [0.5, 1, 0.5],
    [1, 0, 0],
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  );
  pushQuad(
    [-0.5, 0, -0.5],
    [-0.5, 0, 0.5],
    [-0.5, 1, 0.5],
    [-0.5, 1, -0.5],
    [-1, 0, 0],
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  );

  return new Float32Array(verts);
}

function createPlatterInstances(): { data: Float32Array; count: number } {
  const list: number[] = [];
  const step = (PLATTER_HALF * 2) / (GRID_COUNT - 1);
  for (let gz = 0; gz < GRID_COUNT; gz += 1) {
    const z = -PLATTER_HALF + gz * step;
    for (let gx = 0; gx < GRID_COUNT; gx += 1) {
      const x = -PLATTER_HALF + gx * step;
      if (x * x + z * z > PLATTER_RADIUS * PLATTER_RADIUS) continue;
      const seed = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1;
      list.push(x, z, seed);
    }
  }
  return { data: new Float32Array(list), count: list.length / 3 };
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildViewProjAndBasis(
  outViewProj: Float32Array,
  eye: [number, number, number],
  target: [number, number, number],
  fovYRad: number,
  aspect: number,
  near: number,
  far: number,
) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  const zLen = Math.hypot(zx, zy, zz) || 1;
  zx /= zLen;
  zy /= zLen;
  zz /= zLen;

  let xx = zz;
  let xy = 0;
  let xz = -zx;
  const xLen = Math.hypot(xx, xy, xz) || 1;
  xx /= xLen;
  xy /= xLen;
  xz /= xLen;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const view = new Float32Array(16);
  view[0] = xx;
  view[4] = xy;
  view[8] = xz;
  view[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  view[1] = yx;
  view[5] = yy;
  view[9] = yz;
  view[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  view[2] = zx;
  view[6] = zy;
  view[10] = zz;
  view[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  view[15] = 1;

  const f = 1 / Math.tan(fovYRad * 0.5);
  const nf = 1 / (near - far);
  const proj = new Float32Array(16);
  proj[0] = f / aspect;
  proj[5] = f;
  proj[10] = (far + near) * nf;
  proj[11] = -1;
  proj[14] = 2 * far * near * nf;

  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      outViewProj[c * 4 + r] =
        (proj[0 * 4 + r] ?? 0) * (view[c * 4 + 0] ?? 0) +
        (proj[1 * 4 + r] ?? 0) * (view[c * 4 + 1] ?? 0) +
        (proj[2 * 4 + r] ?? 0) * (view[c * 4 + 2] ?? 0) +
        (proj[3 * 4 + r] ?? 0) * (view[c * 4 + 3] ?? 0);
    }
  }

  return {
    right: [xx, xy, xz] as const,
    up: [yx, yy, yz] as const,
    back: [zx, zy, zz] as const,
  };
}

export function VoxelWaveCanvas({
  isPlaying,
  readAudioTelemetry,
  consumeImpulses,
}: VoxelWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);
  const telemetryRef = useRef(readAudioTelemetry);
  const impulsesRef = useRef(consumeImpulses);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  playingRef.current = isPlaying;
  telemetryRef.current = readAudioTelemetry;
  impulsesRef.current = consumeImpulses;

  useEffect(() => {
    wakeLoopRef.current?.();
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const vao = gl.createVertexArray();
    const geomBuffer = gl.createBuffer();
    const instBuffer = gl.createBuffer();
    if (!vao || !geomBuffer || !instBuffer) return;

    const pillarVerts = createUnitPillarVertices();
    const instances = createPlatterInstances();

    gl.bindVertexArray(vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, geomBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, pillarVerts, gl.STATIC_DRAW);
    const stride = 8 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 6 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, instBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, instances.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 3 * 4, 0);
    gl.vertexAttribDivisor(3, 1);

    gl.bindVertexArray(null);

    const locViewProj = gl.getUniformLocation(program, 'uViewProj');
    const locTime = gl.getUniformLocation(program, 'uTime');
    const locAngle = gl.getUniformLocation(program, 'uAngle');
    const locPlayMix = gl.getUniformLocation(program, 'uPlayMix');
    const locLowBands = gl.getUniformLocation(program, 'uLowBands');
    const locHighBands = gl.getUniformLocation(program, 'uHighBands');
    const locRipples = gl.getUniformLocation(program, 'uRipples[0]');
    const locRippleMeta = gl.getUniformLocation(program, 'uRippleMeta[0]');
    const locCamEye = gl.getUniformLocation(program, 'uCamEye');

    const viewProj = new Float32Array(16);
    const rippleVec4 = new Float32Array(MAX_RIPPLES * 4);
    const rippleMetaVec2 = new Float32Array(MAX_RIPPLES * 2);

    const ripples: RippleSlot[] = Array.from({ length: MAX_RIPPLES }, () => ({
      x: 0,
      z: 0,
      birth: -99,
      strength: 0,
      kind: 0,
      active: 0,
    }));
    let rippleCursor = 0;
    let simTime = 0;
    let platterAngle = 0.35;

    const spawnRipple = (x: number, z: number, strength: number, kind: 0 | 1) => {
      const slot = ripples[rippleCursor % MAX_RIPPLES];
      rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
      if (!slot) return;
      slot.x = x;
      slot.z = z;
      slot.birth = simTime;
      slot.strength = strength;
      slot.kind = kind;
      slot.active = 1;
    };

    let camEye: [number, number, number] = [-21.5, 22.8, 46.5];
    let camTarget: [number, number, number] = [-9.6, 2.2, -1.5];
    const fovYRad = (40 * Math.PI) / 180;
    let camBasis = buildViewProjAndBasis(
      viewProj,
      camEye,
      camTarget,
      fovYRad,
      Math.max(0.5, width / Math.max(1, height)),
      1.0,
      140.0,
    );

    const updateCamera = () => {
      const isDesktop = width >= 1024;
      camEye = isDesktop ? [-17.0, 19.5, 47.0] : [-8.5, 25.0, 49.0];
      camTarget = isDesktop ? [-5.0, 2.8, 0.0] : [-0.5, 2.2, 0.0];
      camBasis = buildViewProjAndBasis(
        viewProj,
        camEye,
        camTarget,
        fovYRad,
        Math.max(0.4, width / Math.max(1, height)),
        1.0,
        140.0,
      );
    };

    let smoothPlay = playingRef.current ? 1 : 0;
    let sSub = 0;
    let sBass = 0;
    let sLowMid = 0;
    let sMid = 0;
    let sHighMid = 0;
    let sTreble = 0;
    let sEnergy = 0;
    let rafId = 0;
    let isLoopRunning = false;
    let lastTs = performance.now();

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const clearCanvas = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      updateCamera();
      if (!isLoopRunning) {
        clearCanvas();
      }
    };
    resize();

    // Pointer-click ripples ONLY operate while music is actively playing
    let isPointerDown = false;
    let lastPointerRippleMs = 0;

    const spawnAtClientPoint = (clientX: number, clientY: number, strength: number) => {
      if (!playingRef.current || isReducedMotion) return;
      const nowMs = performance.now();
      if (nowMs - lastPointerRippleMs < 180) return;

      const ndcX = (clientX / Math.max(1, width)) * 2 - 1;
      const ndcY = 1 - (clientY / Math.max(1, height)) * 2;
      const aspect = width / Math.max(1, height);
      const tanHalf = Math.tan(fovYRad * 0.5);

      const dx =
        -camBasis.back[0] +
        camBasis.right[0] * (ndcX * aspect * tanHalf) +
        camBasis.up[0] * (ndcY * tanHalf);
      const dy =
        -camBasis.back[1] +
        camBasis.right[1] * (ndcX * aspect * tanHalf) +
        camBasis.up[1] * (ndcY * tanHalf);
      const dz =
        -camBasis.back[2] +
        camBasis.right[2] * (ndcX * aspect * tanHalf) +
        camBasis.up[2] * (ndcY * tanHalf);

      if (dy >= -0.02) return;
      const groundY = -1.9;
      const t = (groundY - camEye[1]) / dy;
      if (t <= 0 || t > 140) return;

      const wx = camEye[0] + dx * t;
      const wz = camEye[2] + dz * t;
      const cs = Math.cos(platterAngle);
      const sn = Math.sin(platterAngle);
      const lx = wx * cs + wz * sn;
      const lz = -wx * sn + wz * cs;

      if (lx * lx + lz * lz <= PLATTER_RADIUS * PLATTER_RADIUS) {
        lastPointerRippleMs = nowMs;
        spawnRipple(lx, lz, strength, 1);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !playingRef.current) return;
      const el = event.target as HTMLElement | null;
      if (el?.closest('a, button, input, [role="slider"]')) return;
      isPointerDown = true;
      spawnAtClientPoint(event.clientX, event.clientY, 0.88);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isPointerDown || !playingRef.current) return;
      spawnAtClientPoint(event.clientX, event.clientY, 0.65);
    };

    const handlePointerUp = () => {
      isPointerDown = false;
    };

    const drawFrame = (now: number) => {
      const elapsed = Math.max(0.001, (now - lastTs) / 1000);
      const dt = Math.min(0.05, elapsed);
      lastTs = now;

      const active = playingRef.current;
      if (!active && !isReducedMotion) {
        smoothPlay = Math.max(0, smoothPlay - elapsed / SETTLE_SECONDS);
      }

      if (!active && (isReducedMotion || smoothPlay < 0.004)) {
        smoothPlay = 0;
        for (const slot of ripples) slot.active = 0;
        clearCanvas();
        return false;
      }

      if (active) smoothPlay += (1 - smoothPlay) * Math.min(1, dt * 5);
      if (!isReducedMotion) {
        simTime += dt * (active ? 1 : smoothPlay);
        platterAngle += dt * 0.035 * smoothPlay;
      }

      const tel = telemetryRef.current();
      const lerpRate = 0.18;
      sSub += (tel.subBass - sSub) * lerpRate;
      sBass += (tel.bass - sBass) * lerpRate;
      sLowMid += (tel.lowMid - sLowMid) * lerpRate;
      sMid += (tel.mid - sMid) * lerpRate;
      sHighMid += (tel.highMid - sHighMid) * lerpRate;
      sTreble += (tel.treble - sTreble) * lerpRate;
      sEnergy += (tel.energy - sEnergy) * lerpRate;

      const impulses = impulsesRef.current();
      if (active && !isReducedMotion && impulses.length > 0) {
        for (const imp of impulses) {
          const randAngle = Math.random() * Math.PI * 2;
          const randRadius = imp.kind === 'snare' ? Math.random() * 4.0 : 0;
          spawnRipple(
            Math.cos(randAngle) * randRadius,
            Math.sin(randAngle) * randRadius,
            imp.strength,
            imp.kind === 'snare' ? 1 : 0,
          );
        }
      }

      for (let i = 0; i < MAX_RIPPLES; i += 1) {
        const slot = ripples[i];
        if (!slot) continue;
        const base4 = i * 4;
        const base2 = i * 2;
        rippleVec4[base4] = slot.x;
        rippleVec4[base4 + 1] = slot.z;
        rippleVec4[base4 + 2] = slot.birth;
        rippleVec4[base4 + 3] = slot.strength;
        rippleMetaVec2[base2] = slot.kind;
        rippleMetaVec2[base2 + 1] = slot.active;
      }

      clearCanvas();

      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniformMatrix4fv(locViewProj, false, viewProj);
      gl.uniform1f(locTime, simTime);
      gl.uniform1f(locAngle, platterAngle);
      gl.uniform1f(locPlayMix, isReducedMotion ? 0.55 : smoothPlay);
      gl.uniform4f(locLowBands, sSub, sBass, sLowMid, sMid);
      gl.uniform3f(locHighBands, sHighMid, sTreble, sEnergy);
      gl.uniform4fv(locRipples, rippleVec4);
      gl.uniform2fv(locRippleMeta, rippleMetaVec2);
      gl.uniform3f(locCamEye, camEye[0], camEye[1], camEye[2]);

      gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, instances.count);
      gl.bindVertexArray(null);
      return !isReducedMotion;
    };

    const tick = (now: number) => {
      let keepGoing = true;
      if (!document.hidden) {
        keepGoing = drawFrame(now);
      }
      if (keepGoing) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        isLoopRunning = false;
      }
    };

    const ensureRunning = () => {
      lastTs = performance.now();
      if (isReducedMotion) {
        drawFrame(lastTs);
        return;
      }
      if (!isLoopRunning) {
        isLoopRunning = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeLoopRef.current = ensureRunning;

    const handleMotionChange = (event: MediaQueryListEvent) => {
      isReducedMotion = event.matches;
      window.cancelAnimationFrame(rafId);
      isLoopRunning = false;
      ensureRunning();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    motionQuery.addEventListener('change', handleMotionChange);

    if (playingRef.current) {
      ensureRunning();
    } else {
      clearCanvas();
    }

    return () => {
      wakeLoopRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      motionQuery.removeEventListener('change', handleMotionChange);
      gl.deleteBuffer(geomBuffer);
      gl.deleteBuffer(instBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.42]"
    />
  );
}
