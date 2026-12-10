export interface ProjectedIsland {
  index: number;
  rel: number;
  screenX: number;
  centerY: number;
  summitY: number;
  radiusPx: number;
  scale: number;
  alpha: number;
  focus: number;
}

type Vec3 = readonly [number, number, number];
type Rgb = readonly [number, number, number];

interface MeshFace {
  v0: Vec3;
  v1: Vec3;
  v2: Vec3;
  normal: Vec3;
  baseColor: Rgb;
  rimWeight: number;
  emissive: number;
}

interface FloatingShard {
  offset: Vec3;
  faces: MeshFace[];
  bobPhase: number;
  bobAmp: number;
}

interface MistBand {
  offsetX: number;
  offsetY: number;
  rx: number;
  ry: number;
  alpha: number;
  driftPhase: number;
}

export interface SkyIslandModel {
  seed: number;
  accent: Rgb;
  faces: MeshFace[];
  crystalFaces: MeshFace[];
  shards: FloatingShard[];
  mists: MistBand[];
  beaconPos: Vec3;
  summitAnchor: Vec3;
  bobPhase: number;
}

interface AmbientMote {
  u: number;
  v: number;
  depth: number;
  size: number;
  phase: number;
  streak: boolean;
}

interface DistantSceneryIslet {
  xBase: number;
  yBase: number;
  zDepth: number;
  scale: number;
  bobPhase: number;
  hasSpire: boolean;
  hasWaterfall: boolean;
  tint: Rgb;
}

interface CloudBank {
  u: number;
  yRatio: number;
  rx: number;
  ry: number;
  depth: number;
  alpha: number;
  phase: number;
  tint: Rgb;
}

const PALETTES: readonly {
  top: Rgb;
  terrace: Rgb;
  upperRock: Rgb;
  deepRock: Rgb;
  structure: Rgb;
  accent: Rgb;
}[] = [
  {
    // Moonlit Indigo (matches --color-accent #9DA4FF)
    top: [34, 41, 60],
    terrace: [45, 54, 78],
    upperRock: [29, 34, 49],
    deepRock: [16, 19, 29],
    structure: [64, 74, 104],
    accent: [157, 164, 255],
  },
  {
    // Misty Jade-Slate
    top: [31, 46, 52],
    terrace: [42, 61, 68],
    upperRock: [26, 36, 44],
    deepRock: [15, 21, 28],
    structure: [58, 82, 90],
    accent: [132, 196, 190],
  },
  {
    // Warm Amber-Basalt (matches --glass-warm-ink)
    top: [44, 40, 50],
    terrace: [58, 52, 64],
    upperRock: [34, 31, 42],
    deepRock: [18, 17, 25],
    structure: [78, 69, 82],
    accent: [232, 182, 146],
  },
  {
    // Twilight Violet-Stone
    top: [39, 37, 58],
    terrace: [52, 49, 76],
    upperRock: [30, 29, 47],
    deepRock: [17, 16, 28],
    structure: [69, 65, 98],
    accent: [188, 166, 238],
  },
];

const AMBIENT_MOTES: readonly AmbientMote[] = Array.from({ length: 112 }, (_, i) => ({
  u: seededNoise(i * 17.3 + 4.1),
  v: seededNoise(i * 31.7 + 9.2),
  depth: 0.18 + seededNoise(i * 53.1 + 2.7) * 0.82,
  size: 0.55 + seededNoise(i * 71.9 + 1.3) * 1.45,
  phase: seededNoise(i * 43.7) * Math.PI * 2,
  streak: i % 9 === 0,
}));

const DISTANT_ISLETS: readonly DistantSceneryIslet[] = [
  { xBase: -3.2, yBase: 0.82, zDepth: 11.2, scale: 0.92, bobPhase: 0.4, hasSpire: true, hasWaterfall: false, tint: [130, 144, 196] },
  { xBase: -1.85, yBase: 0.25, zDepth: 14.5, scale: 0.72, bobPhase: 1.9, hasSpire: false, hasWaterfall: true, tint: [118, 152, 180] },
  { xBase: 2.85, yBase: 1.05, zDepth: 10.6, scale: 1.05, bobPhase: 2.7, hasSpire: true, hasWaterfall: true, tint: [157, 164, 255] },
  { xBase: 4.1, yBase: 0.35, zDepth: 13.8, scale: 0.8, bobPhase: 4.1, hasSpire: false, hasWaterfall: false, tint: [176, 158, 214] },
  { xBase: -4.4, yBase: -0.15, zDepth: 15.2, scale: 1.15, bobPhase: 5.2, hasSpire: true, hasWaterfall: false, tint: [122, 168, 182] },
  { xBase: 1.35, yBase: 1.42, zDepth: 16.4, scale: 0.85, bobPhase: 3.3, hasSpire: true, hasWaterfall: false, tint: [154, 156, 210] },
  { xBase: -0.75, yBase: 1.28, zDepth: 17.8, scale: 0.68, bobPhase: 0.9, hasSpire: false, hasWaterfall: false, tint: [188, 168, 152] },
  { xBase: 5.5, yBase: 0.85, zDepth: 14.9, scale: 0.96, bobPhase: 2.1, hasSpire: true, hasWaterfall: false, tint: [134, 148, 198] },
];

const CLOUD_BANKS: readonly CloudBank[] = [
  { u: 0.12, yRatio: 0.83, rx: 0.34, ry: 0.085, depth: 0.28, alpha: 0.16, phase: 0.2, tint: [32, 38, 62] },
  { u: 0.48, yRatio: 0.86, rx: 0.42, ry: 0.095, depth: 0.36, alpha: 0.18, phase: 1.7, tint: [36, 44, 70] },
  { u: 0.86, yRatio: 0.81, rx: 0.36, ry: 0.085, depth: 0.31, alpha: 0.15, phase: 3.1, tint: [30, 42, 64] },
  { u: 0.28, yRatio: 0.93, rx: 0.48, ry: 0.11, depth: 0.52, alpha: 0.22, phase: 4.4, tint: [22, 27, 45] },
  { u: 0.74, yRatio: 0.94, rx: 0.46, ry: 0.11, depth: 0.58, alpha: 0.21, phase: 5.6, tint: [24, 29, 48] },
  { u: 0.68, yRatio: 0.27, rx: 0.26, ry: 0.055, depth: 0.2, alpha: 0.075, phase: 2.4, tint: [64, 74, 118] },
];

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function hashFriendSeed(key: string, index: number): number {
  let h = 2166136261 ^ (index * 16777619);
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) / 4294967295 * 1000 + index * 37.17;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function makeOutwardTri(
  v0: Vec3,
  v1: Vec3,
  v2: Vec3,
  interiorRef: Vec3,
  baseColor: Rgb,
  rimWeight = 0.25,
  emissive = 0,
): MeshFace {
  const rawN = normalize3(cross3(sub3(v1, v0), sub3(v2, v0)));
  const centroid: Vec3 = [
    (v0[0] + v1[0] + v2[0]) / 3,
    (v0[1] + v1[1] + v2[1]) / 3,
    (v0[2] + v1[2] + v2[2]) / 3,
  ];
  if (dot3(rawN, sub3(centroid, interiorRef)) < 0) {
    return {
      v0,
      v1: v2,
      v2: v1,
      normal: [-rawN[0], -rawN[1], -rawN[2]],
      baseColor,
      rimWeight,
      emissive,
    };
  }
  return { v0, v1, v2, normal: rawN, baseColor, rimWeight, emissive };
}

function pushQuad(
  out: MeshFace[],
  a: Vec3,
  b: Vec3,
  c: Vec3,
  d: Vec3,
  interiorRef: Vec3,
  color: Rgb,
  rimWeight = 0.25,
  emissive = 0,
) {
  out.push(makeOutwardTri(a, b, c, interiorRef, color, rimWeight, emissive));
  out.push(makeOutwardTri(a, c, d, interiorRef, color, rimWeight, emissive));
}

function pushBox(
  out: MeshFace[],
  cx: number,
  yBottom: number,
  cz: number,
  wx: number,
  wy: number,
  wz: number,
  color: Rgb,
  topColor: Rgb = color,
  emissive = 0,
) {
  const hx = wx * 0.5;
  const hz = wz * 0.5;
  const y0 = yBottom;
  const y1 = yBottom + wy;
  const center: Vec3 = [cx, yBottom + wy * 0.5, cz];

  const p000: Vec3 = [cx - hx, y0, cz - hz];
  const p100: Vec3 = [cx + hx, y0, cz - hz];
  const p101: Vec3 = [cx + hx, y0, cz + hz];
  const p001: Vec3 = [cx - hx, y0, cz + hz];

  const p010: Vec3 = [cx - hx, y1, cz - hz];
  const p110: Vec3 = [cx + hx, y1, cz - hz];
  const p111: Vec3 = [cx + hx, y1, cz + hz];
  const p011: Vec3 = [cx - hx, y1, cz + hz];

  pushQuad(out, p010, p011, p111, p110, center, topColor, 0.35, emissive);
  pushQuad(out, p000, p010, p110, p100, center, color, 0.28, emissive);
  pushQuad(out, p101, p111, p011, p001, center, color, 0.22, emissive);
  pushQuad(out, p001, p011, p010, p000, center, color, 0.26, emissive);
  pushQuad(out, p100, p110, p111, p101, center, color, 0.32, emissive);
}

function pushOctahedron(
  out: MeshFace[],
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ryTop: number,
  ryBottom: number,
  color: Rgb,
  emissive = 0,
) {
  const center: Vec3 = [cx, cy, cz];
  const top: Vec3 = [cx, cy + ryTop, cz];
  const bot: Vec3 = [cx, cy - ryBottom, cz];
  const ring: Vec3[] = [
    [cx + rx, cy, cz],
    [cx, cy, cz + rx * 0.92],
    [cx - rx, cy, cz],
    [cx, cy, cz - rx * 0.92],
  ];
  for (let i = 0; i < 4; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % 4]!;
    out.push(makeOutwardTri(top, a, b, center, color, 0.42, emissive));
    out.push(makeOutwardTri(bot, b, a, center, color, 0.24, emissive));
  }
}

function pushPyramid(
  out: MeshFace[],
  cx: number,
  yBottom: number,
  cz: number,
  radius: number,
  height: number,
  sides: number,
  color: Rgb,
  emissive = 0,
) {
  const center: Vec3 = [cx, yBottom + height * 0.3, cz];
  const apex: Vec3 = [cx, yBottom + height, cz];
  const base: Vec3[] = Array.from({ length: sides }, (_, i) => {
    const t = (i / sides) * Math.PI * 2 + 0.35;
    return [cx + Math.cos(t) * radius, yBottom, cz + Math.sin(t) * radius];
  });
  for (let i = 0; i < sides; i++) {
    const a = base[i]!;
    const b = base[(i + 1) % sides]!;
    out.push(makeOutwardTri(apex, a, b, center, color, 0.34, emissive));
  }
}

export function buildSkyIslandModel(seed: number, index: number): SkyIslandModel {
  const palette = PALETTES[(index + Math.floor(seed)) % PALETTES.length]!;
  const faces: MeshFace[] = [];
  const crystalFaces: MeshFace[] = [];

  const segs = 13;
  const ring0: Vec3[] = [];
  const ring1: Vec3[] = [];
  const ring2: Vec3[] = [];
  const ring3: Vec3[] = [];
  const terraceOuter: Vec3[] = [];

  const terraceShiftX = (seededNoise(seed + 3.1) - 0.5) * 0.16;
  const terraceShiftZ = (seededNoise(seed + 7.4) - 0.5) * 0.14;

  for (let i = 0; i < segs; i++) {
    const baseAngle = (i / segs) * Math.PI * 2;
    const jitter = (seededNoise(seed + i * 5.7) - 0.5) * 0.16;
    const theta = baseAngle + jitter;

    const r0 = 0.88 + seededNoise(seed + i * 11.3 + 1) * 0.24;
    const y0 = 0.06 + seededNoise(seed + i * 13.7 + 2) * 0.07;
    ring0.push([Math.cos(theta) * r0, y0, Math.sin(theta) * r0 * 0.92]);

    const t1 = theta + 0.08;
    const r1 = r0 * (0.76 + seededNoise(seed + i * 17.9 + 3) * 0.12);
    const y1 = -0.22 - seededNoise(seed + i * 19.1 + 4) * 0.1;
    ring1.push([Math.cos(t1) * r1, y1, Math.sin(t1) * r1 * 0.92]);

    const t2 = theta + 0.22;
    const r2 = r0 * (0.43 + seededNoise(seed + i * 23.3 + 5) * 0.14);
    const y2 = -0.64 - seededNoise(seed + i * 29.5 + 6) * 0.14;
    ring2.push([Math.cos(t2) * r2, y2, Math.sin(t2) * r2 * 0.9]);

    const t3 = theta + 0.38;
    const r3 = r0 * (0.16 + seededNoise(seed + i * 31.7 + 7) * 0.08);
    const y3 = -1.08 - seededNoise(seed + i * 37.2 + 8) * 0.14;
    ring3.push([Math.cos(t3) * r3, y3, Math.sin(t3) * r3 * 0.88]);

    const rt = 0.46 + seededNoise(seed + i * 41.9 + 9) * 0.14;
    terraceOuter.push([
      terraceShiftX + Math.cos(theta) * rt,
      0.21 + seededNoise(seed + i * 43.1 + 10) * 0.03,
      terraceShiftZ + Math.sin(theta) * rt * 0.9,
    ]);
  }

  const plateauCenter: Vec3 = [0, 0.13, 0];
  const terraceCenter: Vec3 = [terraceShiftX, 0.24, terraceShiftZ];
  const bottomApex: Vec3 = [
    (seededNoise(seed + 61.2) - 0.5) * 0.16,
    -1.48 - seededNoise(seed + 67.8) * 0.18,
    (seededNoise(seed + 71.4) - 0.5) * 0.14,
  ];

  const plateauRef: Vec3 = [0, -0.35, 0];
  const terraceRef: Vec3 = [terraceShiftX, 0.05, terraceShiftZ];

  // Plateau top & inner stepped terrace
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    const outerA = ring0[i]!;
    const outerB = ring0[next]!;
    const terrA = terraceOuter[i]!;
    const terrB = terraceOuter[next]!;
    const terrBaseA: Vec3 = [terrA[0], plateauCenter[1] - 0.02, terrA[2]];
    const terrBaseB: Vec3 = [terrB[0], plateauCenter[1] - 0.02, terrB[2]];

    // Outer plateau fan
    faces.push(makeOutwardTri(plateauCenter, outerA, outerB, plateauRef, palette.top, 0.36));
    // Terrace riser wall
    pushQuad(faces, terrBaseA, terrA, terrB, terrBaseB, terraceRef, palette.upperRock, 0.3);
    // Terrace top fan
    faces.push(makeOutwardTri(terraceCenter, terrA, terrB, terraceRef, palette.terrace, 0.42));

    // Inverted cliff rings
    const c1 = mixRgb(palette.upperRock, palette.terrace, seededNoise(seed + i * 3.3) * 0.35);
    const c2 = mixRgb(palette.upperRock, palette.deepRock, 0.48 + seededNoise(seed + i * 7.1) * 0.25);
    const c3 = mixRgb(palette.deepRock, palette.upperRock, seededNoise(seed + i * 9.7) * 0.22);

    pushQuad(faces, outerA, ring1[i]!, ring1[next]!, outerB, [0, -0.1, 0], c1, 0.32);
    pushQuad(faces, ring1[i]!, ring2[i]!, ring2[next]!, ring1[next]!, [0, -0.42, 0], c2, 0.22);
    pushQuad(faces, ring2[i]!, ring3[i]!, ring3[next]!, ring2[next]!, [0, -0.84, 0], c3, 0.16);
    faces.push(makeOutwardTri(ring3[i]!, bottomApex, ring3[next]!, [0, -1.0, 0], palette.deepRock, 0.12));
  }

  // Seeded Summit Landmark Archetype (4 poetic architectural styles)
  const archetype = index % 4;
  const lx = terraceShiftX;
  const lz = terraceShiftZ;
  const baseY = 0.23;
  let beaconPos: Vec3 = [lx, 0.78, lz];
  let summitAnchor: Vec3 = [lx, 0.96, lz];

  if (archetype === 0) {
    // Sky Lighthouse / Beacon Tower
    pushBox(faces, lx, baseY, lz, 0.30, 0.08, 0.30, palette.structure, palette.terrace);
    pushBox(faces, lx, baseY + 0.08, lz, 0.20, 0.24, 0.20, palette.structure, palette.terrace);
    pushBox(faces, lx, baseY + 0.32, lz, 0.13, 0.20, 0.13, palette.structure, palette.terrace);
    pushOctahedron(faces, lx, baseY + 0.60, lz, 0.065, 0.09, 0.07, palette.accent, 0.85);
    // Small companion cypress silhouette
    pushPyramid(faces, lx - 0.24, baseY, lz + 0.10, 0.09, 0.26, 5, palette.top);
    beaconPos = [lx, baseY + 0.60, lz];
    summitAnchor = [lx, baseY + 0.78, lz];
  } else if (archetype === 1) {
    // Sanctuary Stone Gate / Torii + Warm Lantern
    pushBox(faces, lx - 0.14, baseY, lz, 0.055, 0.38, 0.055, palette.structure);
    pushBox(faces, lx + 0.14, baseY, lz, 0.055, 0.38, 0.055, palette.structure);
    pushBox(faces, lx, baseY + 0.36, lz, 0.42, 0.05, 0.08, palette.structure, palette.accent, 0.18);
    pushBox(faces, lx, baseY + 0.28, lz, 0.32, 0.035, 0.06, palette.structure);
    pushOctahedron(faces, lx, baseY + 0.15, lz, 0.05, 0.065, 0.05, palette.accent, 0.85);
    beaconPos = [lx, baseY + 0.24, lz];
    summitAnchor = [lx, baseY + 0.54, lz];
  } else if (archetype === 2) {
    // Observatory Pavilion + Windswept Trees
    pushBox(faces, lx + 0.04, baseY, lz, 0.32, 0.20, 0.26, palette.structure, palette.terrace);
    pushPyramid(faces, lx + 0.04, baseY + 0.20, lz, 0.26, 0.16, 4, palette.terrace, 0.12);
    // Glowing window core
    pushBox(faces, lx + 0.04, baseY + 0.06, lz - 0.135, 0.08, 0.09, 0.02, palette.accent, palette.accent, 0.9);
    pushPyramid(faces, lx - 0.23, baseY, lz + 0.06, 0.10, 0.32, 6, palette.top);
    pushPyramid(faces, lx - 0.14, baseY, lz + 0.18, 0.07, 0.21, 5, palette.terrace);
    beaconPos = [lx + 0.04, baseY + 0.12, lz - 0.1];
    summitAnchor = [lx, baseY + 0.48, lz];
  } else {
    // Levitating Crystal Spire above Plinth
    pushBox(faces, lx, baseY, lz, 0.32, 0.06, 0.32, palette.structure, palette.terrace);
    pushBox(faces, lx - 0.20, baseY + 0.06, lz - 0.10, 0.06, 0.18, 0.06, palette.structure);
    pushBox(faces, lx + 0.20, baseY + 0.06, lz + 0.10, 0.06, 0.14, 0.06, palette.structure);
    pushOctahedron(crystalFaces, lx, baseY + 0.42, lz, 0.095, 0.22, 0.16, palette.accent, 0.72);
    beaconPos = [lx, baseY + 0.42, lz];
    summitAnchor = [lx, baseY + 0.74, lz];
  }

  // Orbiting Floating Rock Shards
  const shardCount = 5;
  const shards: FloatingShard[] = Array.from({ length: shardCount }, (_, s) => {
    const angle = (s / shardCount) * Math.PI * 2 + seededNoise(seed + s * 19.4) * 0.7;
    const dist = 0.82 + seededNoise(seed + s * 23.8) * 0.52;
    const sy = -0.18 - seededNoise(seed + s * 29.1) * 0.95;
    const size = 0.065 + seededNoise(seed + s * 37.6) * 0.065;
    const shardFaces: MeshFace[] = [];
    pushOctahedron(
      shardFaces,
      0,
      0,
      0,
      size,
      size * 0.85,
      size * 1.45,
      s % 2 === 0 ? palette.upperRock : palette.deepRock,
    );
    return {
      offset: [Math.cos(angle) * dist, sy, Math.sin(angle) * dist * 0.9],
      faces: shardFaces,
      bobPhase: seededNoise(seed + s * 47.2) * Math.PI * 2,
      bobAmp: 0.035 + seededNoise(seed + s * 53.9) * 0.04,
    };
  });

  // Soft Drifting Cloud / Mist Wisps
  const mists: MistBand[] = [
    {
      offsetX: -0.32,
      offsetY: -0.45,
      rx: 1.15,
      ry: 0.24,
      alpha: 0.085,
      driftPhase: seededNoise(seed + 81.2) * Math.PI * 2,
    },
    {
      offsetX: 0.36,
      offsetY: -0.92,
      rx: 0.88,
      ry: 0.20,
      alpha: 0.07,
      driftPhase: seededNoise(seed + 93.7) * Math.PI * 2,
    },
  ];

  return {
    seed,
    accent: palette.accent,
    faces,
    crystalFaces,
    shards,
    mists,
    beaconPos,
    summitAnchor,
    bobPhase: seededNoise(seed + 105.3) * Math.PI * 2,
  };
}

/**
 * Wraps island index `i` relative to `progress` into a single continuous window
 * so every friend appears at most once and both wheel directions loop seamlessly
 * when count >= 2.
 */
export function computeRelativeSlot(index: number, progress: number, count: number): number {
  if (count <= 1) return index - progress;
  const backLimit = -Math.min(1.05, count * 0.42);
  const frontLimit = backLimit + count;
  let rel = (index - progress) % count;
  if (rel < backLimit) rel += count;
  if (rel >= frontLimit) rel -= count;
  return rel;
}

function sampleSkyTrajectory(rel: number, aspect: number): Vec3 {
  const spread = clamp(aspect * 0.74, 0.52, 1.18);
  const x = (rel * 2.02 + Math.sin(rel * 1.38) * 0.56) * spread;
  const y = rel >= 0
    ? rel * 0.86 + (1 - Math.cos(rel * 1.15)) * 0.12
    : rel * 0.92;
  const z = rel >= 0
    ? 4.45 + rel * 3.12
    : 4.45 + Math.tanh(rel * 1.12) * 2.25;
  return [x, y, z];
}

const KEY_LIGHT: Vec3 = normalize3([-0.46, 0.78, -0.42]);
const RIM_LIGHT: Vec3 = normalize3([0.62, 0.28, 0.73]);
const CAMERA_PITCH = 0.31; // ~17.8 deg downward gaze reveals plateau + cliff underside
const COS_PITCH = Math.cos(CAMERA_PITCH);
const SIN_PITCH = Math.sin(CAMERA_PITCH);

function rotateLocalPoint(p: Vec3, yaw: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p[0] * cy - p[2] * sy;
  const z1 = p[0] * sy + p[2] * cy;
  const y1 = p[1];

  // Elevated three-quarter camera gaze: back (+z) rises in +y so both plateau & inverted cliff show
  const y2 = y1 * COS_PITCH + z1 * SIN_PITCH;
  const z2 = -y1 * SIN_PITCH + z1 * COS_PITCH;
  return [x1, y2, z2];
}

export function renderSkyIslandsScene(
  canvas: HTMLCanvasElement,
  models: readonly SkyIslandModel[],
  progress: number,
  timeSec: number,
  reducedMotion: boolean,
): ProjectedIsland[] {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return [];

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const count = models.length;
  if (count === 0) return [];

  const isDesktop = w >= 1024;
  const stageLeft = w >= 1280 ? 308 : isDesktop ? 272 : 0;
  const topHeaderOffset = isDesktop ? 0 : 56;
  const stageW = Math.max(280, w - stageLeft);
  const stageH = Math.max(320, h - topHeaderOffset);

  const focalCenterX = stageLeft + stageW * (isDesktop ? 0.43 : 0.47);
  const focalCenterY = topHeaderOffset + stageH * 0.63;
  const focalPx = Math.min(stageW, stageH) * (isDesktop ? 1.02 : 0.95);
  const aspect = stageW / stageH;

  const projectWorld = (wx: number, wy: number, wz: number) => {
    const safeZ = Math.max(1.2, wz);
    const invZ = focalPx / safeZ;
    return {
      sx: focalCenterX + wx * invZ,
      sy: focalCenterY - wy * invZ,
      invZ,
    };
  };

  // 0. Atmospheric Sky Horizon Glow & Celestial Moon/Ring Backdrop
  const animTime = reducedMotion ? 0 : timeSec;
  const horizonY = topHeaderOffset + stageH * 0.56;

  const skyAtmoGrad = ctx.createRadialGradient(
    focalCenterX + stageW * 0.08,
    horizonY,
    stageW * 0.06,
    focalCenterX + stageW * 0.04,
    horizonY,
    Math.max(stageW, stageH) * 0.72,
  );
  skyAtmoGrad.addColorStop(0, 'rgba(72, 82, 138, 0.14)');
  skyAtmoGrad.addColorStop(0.45, 'rgba(34, 42, 74, 0.08)');
  skyAtmoGrad.addColorStop(1, 'rgba(11, 12, 17, 0)');
  ctx.fillStyle = skyAtmoGrad;
  ctx.fillRect(0, 0, w, h);

  // Distant celestial crescent & subtle orbital arc in the upper sky
  const moonX = stageLeft + stageW * (isDesktop ? 0.79 : 0.8);
  const moonY = topHeaderOffset + stageH * 0.18;
  const moonR = clamp(Math.min(stageW, stageH) * 0.042, 16, 30);
  const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.3, moonX, moonY, moonR * 4.2);
  moonHalo.addColorStop(0, 'rgba(157, 164, 255, 0.11)');
  moonHalo.addColorStop(0.5, 'rgba(157, 164, 255, 0.035)');
  moonHalo.addColorStop(1, 'rgba(11, 12, 17, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(218, 224, 250, 0.14)';
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(moonX - moonR * 0.36, moonY - moonR * 0.22, moonR * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle celestial horizon arc sweeping across the distant sky
  ctx.save();
  ctx.strokeStyle = 'rgba(157, 164, 255, 0.065)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(
    focalCenterX + stageW * 0.05,
    horizonY + stageH * 0.36,
    stageW * 0.62,
    stageH * 0.48,
    -0.08,
    Math.PI * 1.12,
    Math.PI * 1.88,
  );
  ctx.stroke();
  ctx.restore();

  // 1. High-altitude starfield & parallax wind motes
  for (const mote of AMBIENT_MOTES) {
    const driftX = ((mote.u * w - progress * 34 * mote.depth + Math.sin(animTime * 0.3 + mote.phase) * 7) % w + w) % w;
    const driftY = ((mote.v * h + progress * 15 * mote.depth + Math.cos(animTime * 0.24 + mote.phase) * 5) % h + h) % h;
    // Keep left sidebar quiet
    const sidebarAtten = isDesktop ? smoothstep(60, stageLeft + 40, driftX) * 0.74 + 0.26 : 1;
    const edgeFade =
      smoothstep(0, w * 0.1, driftX) *
      (1 - smoothstep(w * 0.9, w, driftX)) *
      smoothstep(0, h * 0.1, driftY) *
      (1 - smoothstep(h * 0.9, h, driftY));
    const twinkle = reducedMotion ? 0.8 : 0.52 + 0.48 * Math.sin(animTime * 1.2 + mote.phase);
    const alpha = (0.18 + mote.depth * 0.14) * twinkle * sidebarAtten * edgeFade;
    if (alpha <= 0.015) continue;
    ctx.fillStyle = `rgba(206, 215, 246, ${alpha.toFixed(3)})`;
    if (mote.streak && !reducedMotion) {
      ctx.fillRect(driftX - mote.size * 2.2, driftY, mote.size * 4.4, 0.9);
    } else {
      ctx.beginPath();
      ctx.arc(driftX, driftY, mote.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1.5 Distant Archipelago Silhouettes (world-building depth across the sky)
  for (const islet of DISTANT_ISLETS) {
    const px = islet.xBase - progress * (0.42 * (14 / islet.zDepth));
    const bob = reducedMotion ? 0 : Math.sin(animTime * 0.72 + islet.bobPhase) * 0.045;
    const py = islet.yBase + bob;
    const center = projectWorld(px, py, islet.zDepth);
    const sidebarGuard = isDesktop ? smoothstep(stageLeft - 30, stageLeft + 70, center.sx) : 1;
    const screenMargin =
      smoothstep(-40, 80, center.sx) *
      (1 - smoothstep(w - 80, w + 40, center.sx));
    const isletAlpha = clamp(sidebarGuard * screenMargin * clamp(1.3 - islet.zDepth * 0.055, 0.22, 0.68), 0, 0.72);
    if (isletAlpha <= 0.04) continue;

    const r = center.invZ * 0.82 * islet.scale;
    const topCol = `rgba(28, 33, 52, ${(isletAlpha * 0.85).toFixed(3)})`;
    const rockCol = `rgba(17, 20, 33, ${(isletAlpha * 0.92).toFixed(3)})`;
    const rimCol = `rgba(${islet.tint[0]}, ${islet.tint[1]}, ${islet.tint[2]}, ${(isletAlpha * 0.24).toFixed(3)})`;

    // Soft mist cradle beneath distant islet
    const mistGrad = ctx.createRadialGradient(center.sx, center.sy + r * 0.35, 0, center.sx, center.sy + r * 0.35, r * 1.6);
    mistGrad.addColorStop(0, `rgba(${islet.tint[0]}, ${islet.tint[1]}, ${islet.tint[2]}, ${(isletAlpha * 0.09).toFixed(3)})`);
    mistGrad.addColorStop(1, 'rgba(11, 12, 17, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(center.sx, center.sy + r * 0.35, r * 1.6, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faceted underside silhouette
    ctx.fillStyle = rockCol;
    ctx.beginPath();
    ctx.moveTo(center.sx - r, center.sy);
    ctx.lineTo(center.sx - r * 0.42, center.sy + r * 0.58);
    ctx.lineTo(center.sx + r * 0.06, center.sy + r * 1.18);
    ctx.lineTo(center.sx + r * 0.52, center.sy + r * 0.52);
    ctx.lineTo(center.sx + r, center.sy);
    ctx.closePath();
    ctx.fill();

    // Upper plateau cap
    ctx.fillStyle = topCol;
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(center.sx - r, center.sy);
    ctx.lineTo(center.sx - r * 0.38, center.sy - r * 0.16);
    ctx.lineTo(center.sx + r * 0.35, center.sy - r * 0.14);
    ctx.lineTo(center.sx + r, center.sy);
    ctx.lineTo(center.sx + r * 0.2, center.sy + r * 0.11);
    ctx.lineTo(center.sx - r * 0.25, center.sy + r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (islet.hasSpire) {
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(center.sx - r * 0.16, center.sy - r * 0.14);
      ctx.lineTo(center.sx - r * 0.04, center.sy - r * 0.58);
      ctx.lineTo(center.sx + r * 0.12, center.sy - r * 0.14);
      ctx.closePath();
      ctx.fill();
    }

    if (islet.hasWaterfall) {
      const wfGrad = ctx.createLinearGradient(center.sx + r * 0.18, center.sy + r * 0.08, center.sx + r * 0.18, center.sy + r * 1.45);
      wfGrad.addColorStop(0, `rgba(${islet.tint[0]}, ${islet.tint[1]}, ${islet.tint[2]}, ${(isletAlpha * 0.26).toFixed(3)})`);
      wfGrad.addColorStop(1, 'rgba(11, 12, 17, 0)');
      ctx.strokeStyle = wfGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(center.sx + r * 0.18, center.sy + r * 0.08);
      ctx.lineTo(center.sx + r * 0.18, center.sy + r * 1.45);
      ctx.stroke();
    }
  }

  // 1.75 Sea of Clouds & Layered Cloud Strata
  for (const bank of CLOUD_BANKS) {
    const cxRaw = stageLeft + ((bank.u - progress * 0.08 * bank.depth + (reducedMotion ? 0 : animTime * 0.004 * bank.depth)) % 1.2 + 1.2) % 1.2 * stageW - stageW * 0.1;
    const cy = topHeaderOffset + stageH * bank.yRatio;
    const rx = stageW * bank.rx;
    const ry = stageH * bank.ry;
    const sidebarGuard = isDesktop ? smoothstep(stageLeft - 60, stageLeft + 120, cxRaw) : 1;
    const cloudAlpha = bank.alpha * sidebarGuard;
    if (cloudAlpha <= 0.01) continue;

    ctx.save();
    ctx.translate(cxRaw, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    const cGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    cGrad.addColorStop(0, `rgba(${bank.tint[0]}, ${bank.tint[1]}, ${bank.tint[2]}, ${cloudAlpha.toFixed(3)})`);
    cGrad.addColorStop(0.55, `rgba(${bank.tint[0]}, ${bank.tint[1]}, ${bank.tint[2]}, ${(cloudAlpha * 0.45).toFixed(3)})`);
    cGrad.addColorStop(1, 'rgba(11, 12, 17, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Ethereal sky-stream filament connecting islands into the horizon
  if (count > 1) {
    const maxCurveRel = Math.min(count - 0.5, 3.8);
    ctx.save();
    ctx.beginPath();
    const steps = 38;
    for (let s = 0; s <= steps; s++) {
      const r = -0.55 + (s / steps) * (maxCurveRel + 0.55);
      const [wx, wy, wz] = sampleSkyTrajectory(r, aspect);
      const p = projectWorld(wx, wy - 0.12, wz);
      if (s === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    const startP = projectWorld(...sampleSkyTrajectory(0, aspect));
    const endP = projectWorld(...sampleSkyTrajectory(maxCurveRel, aspect));
    const streamGrad = ctx.createLinearGradient(startP.sx, startP.sy, endP.sx, endP.sy);
    streamGrad.addColorStop(0, 'rgba(157, 164, 255, 0.14)');
    streamGrad.addColorStop(0.55, 'rgba(157, 164, 255, 0.065)');
    streamGrad.addColorStop(1, 'rgba(157, 164, 255, 0)');
    ctx.strokeStyle = streamGrad;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.lineDashOffset = -progress * 24;
    ctx.stroke();
    ctx.restore();
  }

  // 3. Evaluate island slots & sort back-to-front (far Z -> near Z)
  const backLimit = count <= 1 ? -2.0 : -Math.min(1.05, count * 0.42);
  const frontLimit = count <= 1 ? 2.0 : Math.min(backLimit + count, 4.55);

  const activeSlots = models.map((model, index) => {
    const rel = computeRelativeSlot(index, progress, count);
    const backAlpha = count <= 1
      ? 1
      : smoothstep(backLimit, backLimit + Math.min(0.72, count * 0.34), rel);
    const frontAlpha = count <= 1
      ? 1
      : 1 - smoothstep(frontLimit - Math.min(0.95, count * 0.38), frontLimit, rel);
    const fogFactor = clamp(1 - Math.max(0, rel) * 0.16, 0.24, 1);
    const bob = reducedMotion
      ? 0
      : Math.sin(animTime * 1.15 + model.bobPhase) * 0.055;

    const [baseX, baseY, baseZ] = sampleSkyTrajectory(rel, aspect);
    const worldPos: Vec3 = [baseX, baseY + bob, baseZ];
    const centerProj = projectWorld(worldPos[0], worldPos[1], worldPos[2]);

    // Attenuate if drifting behind desktop left sidebar
    const sidebarGuard = isDesktop
      ? smoothstep(70, stageLeft + 30, centerProj.sx) * 0.72 + 0.28
      : 1;
    const alpha = clamp(backAlpha * frontAlpha * sidebarGuard, 0, 1);
    const focus = count === 1
      ? 1
      : smoothstep(0.56, 0.05, Math.abs(rel)) * alpha;

    const yaw = -0.24 + rel * 0.16 + (reducedMotion ? 0 : Math.sin(animTime * 0.42 + model.bobPhase) * 0.04);
    const summitRot = rotateLocalPoint(model.summitAnchor, yaw);
    const summitProj = projectWorld(
      worldPos[0] + summitRot[0],
      worldPos[1] + summitRot[1],
      worldPos[2] + summitRot[2],
    );

    const focalRefInvZ = focalPx / 4.45;
    const scale = centerProj.invZ / focalRefInvZ;

    return {
      model,
      index,
      rel,
      worldPos,
      yaw,
      alpha,
      fogFactor,
      focus,
      projected: {
        index,
        rel,
        screenX: centerProj.sx,
        centerY: centerProj.sy,
        summitY: summitProj.sy,
        radiusPx: centerProj.invZ * 0.98,
        scale,
        alpha,
        focus,
      } satisfies ProjectedIsland,
    };
  });

  const sortedSlots = [...activeSlots]
    .filter((slot) => slot.alpha > 0.006)
    .sort((a, b) => b.worldPos[2] - a.worldPos[2]);

  // 4. Draw each Sky Island (mist back -> 3D faceted rock & landmark -> beacon halo -> foreground mist)
  interface DrawTri {
    ax: number;
    ay: number;
    bx: number;
    by: number;
    cx: number;
    cy: number;
    depth: number;
    fill: string;
    stroke: string | null;
  }

  const fogColor: Rgb = [14, 17, 26];

  for (const slot of sortedSlots) {
    const { model, worldPos, yaw, alpha, fogFactor, focus, projected } = slot;
    const rPx = projected.radiusPx;

    // Back atmospheric cloud wisps around lower cliff
    for (const mist of model.mists) {
      const drift = reducedMotion ? 0 : Math.sin(animTime * 0.55 + mist.driftPhase) * 0.14;
      const mx = projected.screenX + (mist.offsetX + drift) * rPx;
      const my = projected.centerY - mist.offsetY * rPx * 0.72;
      const mrx = Math.max(8, mist.rx * rPx);
      const mry = Math.max(4, mist.ry * rPx);
      const mistAlpha = mist.alpha * alpha * (0.65 + focus * 0.35);
      if (mistAlpha <= 0.005) continue;

      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, mry / mrx);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, mrx);
      grad.addColorStop(0, `rgba(${model.accent[0]}, ${model.accent[1]}, ${model.accent[2]}, ${mistAlpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(110, 124, 162, ${(mistAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(11, 12, 17, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, mrx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tris: DrawTri[] = [];

    const appendFaceList = (
      faceList: readonly MeshFace[],
      localOffset: Vec3,
      extraYaw = 0,
    ) => {
      const totalYaw = yaw + extraYaw;
      for (const face of faceList) {
        const rotN = rotateLocalPoint(face.normal, totalYaw);
        // Backface cull in camera view (camera looks +Z, so visible faces generally point toward -Z or side/up)
        const p0Local = rotateLocalPoint(
          [face.v0[0] + localOffset[0], face.v0[1] + localOffset[1], face.v0[2] + localOffset[2]],
          yaw,
        );
        const p1Local = rotateLocalPoint(
          [face.v1[0] + localOffset[0], face.v1[1] + localOffset[1], face.v1[2] + localOffset[2]],
          yaw,
        );
        const p2Local = rotateLocalPoint(
          [face.v2[0] + localOffset[0], face.v2[1] + localOffset[1], face.v2[2] + localOffset[2]],
          yaw,
        );

        const s0 = projectWorld(worldPos[0] + p0Local[0], worldPos[1] + p0Local[1], worldPos[2] + p0Local[2]);
        const s1 = projectWorld(worldPos[0] + p1Local[0], worldPos[1] + p1Local[1], worldPos[2] + p1Local[2]);
        const s2 = projectWorld(worldPos[0] + p2Local[0], worldPos[1] + p2Local[1], worldPos[2] + p2Local[2]);

        // Screen-space winding check (outward faces in X-right, Y-up, Z-forward have area2 > 0)
        const area2 = (s1.sx - s0.sx) * (s2.sy - s0.sy) - (s1.sy - s0.sy) * (s2.sx - s0.sx);
        if (area2 <= 0) continue;

        const keyDiffuse = Math.max(0, dot3(rotN, KEY_LIGHT));
        const rim = Math.max(0, dot3(rotN, RIM_LIGHT));
        const skyBounce = Math.max(0, rotN[1]) * 0.22;

        const shade = 0.48 + keyDiffuse * 0.62 + skyBounce;
        let lit: Rgb = [
          face.baseColor[0] * shade,
          face.baseColor[1] * shade,
          face.baseColor[2] * shade,
        ];

        // Rim sheen + focus highlight
        const rimStrength = rim * face.rimWeight * (0.35 + focus * 0.55);
        lit = mixRgb(lit, model.accent, clamp(rimStrength + face.emissive * (0.45 + focus * 0.45), 0, 0.92));
        if (face.emissive > 0.3) {
          const boost = 1 + face.emissive * (0.35 + focus * 0.45);
          lit = [lit[0] * boost, lit[1] * boost, lit[2] * boost];
        }

        // Atmospheric depth haze
        lit = mixRgb(fogColor, lit, fogFactor);

        const r = Math.round(clamp(lit[0], 0, 255));
        const g = Math.round(clamp(lit[1], 0, 255));
        const b = Math.round(clamp(lit[2], 0, 255));
        const fill = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;

        // Subtle crisp facet seam to prevent hairline AA gaps & highlight plateau rim
        const stroke = face.rimWeight >= 0.34 && focus > 0.15
          ? `rgba(${Math.min(255, r + 18)}, ${Math.min(255, g + 20)}, ${Math.min(255, b + 28)}, ${(alpha * 0.42).toFixed(3)})`
          : fill;

        const depth = (worldPos[2] + (p0Local[2] + p1Local[2] + p2Local[2]) / 3);
        tris.push({
          ax: s0.sx,
          ay: s0.sy,
          bx: s1.sx,
          by: s1.sy,
          cx: s2.sx,
          cy: s2.sy,
          depth,
          fill,
          stroke,
        });
      }
    };

    appendFaceList(model.faces, [0, 0, 0]);

    if (model.crystalFaces.length > 0) {
      const crystalBob = reducedMotion ? 0 : Math.sin(animTime * 2.1 + model.bobPhase) * 0.04;
      const crystalSpin = reducedMotion ? 0 : animTime * 0.65;
      appendFaceList(model.crystalFaces, [0, crystalBob, 0], crystalSpin);
    }

    for (const shard of model.shards) {
      const shardBob = reducedMotion
        ? 0
        : Math.sin(animTime * 1.65 + shard.bobPhase) * shard.bobAmp;
      appendFaceList(shard.faces, [
        shard.offset[0],
        shard.offset[1] + shardBob,
        shard.offset[2],
      ]);
    }

    tris.sort((a, b) => b.depth - a.depth);

    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.65;
    for (const tri of tris) {
      ctx.beginPath();
      ctx.moveTo(tri.ax, tri.ay);
      ctx.lineTo(tri.bx, tri.by);
      ctx.lineTo(tri.cx, tri.cy);
      ctx.closePath();
      ctx.fillStyle = tri.fill;
      ctx.fill();
      if (tri.stroke) {
        ctx.strokeStyle = tri.stroke;
        ctx.stroke();
      }
    }

    // Soft beacon glow at the landmark summit (links visually to the floating Avatar & Name above)
    const beaconLocal = rotateLocalPoint(model.beaconPos, yaw);
    const beaconScreen = projectWorld(
      worldPos[0] + beaconLocal[0],
      worldPos[1] + beaconLocal[1],
      worldPos[2] + beaconLocal[2],
    );
    const glowR = Math.max(10, rPx * (0.28 + focus * 0.24));
    const glowAlpha = alpha * (0.16 + focus * 0.32);
    if (glowAlpha > 0.01) {
      const beaconGrad = ctx.createRadialGradient(
        beaconScreen.sx,
        beaconScreen.sy,
        0,
        beaconScreen.sx,
        beaconScreen.sy,
        glowR,
      );
      beaconGrad.addColorStop(
        0,
        `rgba(${model.accent[0]}, ${model.accent[1]}, ${model.accent[2]}, ${glowAlpha.toFixed(3)})`,
      );
      beaconGrad.addColorStop(
        0.45,
        `rgba(${model.accent[0]}, ${model.accent[1]}, ${model.accent[2]}, ${(glowAlpha * 0.32).toFixed(3)})`,
      );
      beaconGrad.addColorStop(1, 'rgba(11, 12, 17, 0)');
      ctx.fillStyle = beaconGrad;
      ctx.beginPath();
      ctx.arc(beaconScreen.sx, beaconScreen.sy, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return activeSlots.map((slot) => slot.projected);
}
