// Deterministic Excalidraw-style Rough Vector Renderer & Exporters (Zero external deps)

export const HAND_FONT_FAMILY =
  '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", cursive, sans-serif';
export const MONO_FONT_FAMILY =
  '"JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, "Noto Sans Mono CJK TC", ui-monospace, monospace';
export const SANS_FONT_FAMILY =
  '"Inter", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';

export function resolveFontFamily(key) {
  if (key === "mono") return MONO_FONT_FAMILY;
  if (key === "sans") return SANS_FONT_FAMILY;
  return HAND_FONT_FAMILY;
}

export function createRng(seed) {
  let a = (seed >>> 0) || 1337;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, min, max) {
  return min + (max - min) * rng();
}

const DARK_INK_MAP = {
  "#1e1e1e": "#e7e9ee",
  "#1e293b": "#e2e8f0",
  "#343a40": "#cbd5e1",
  "#475569": "#94a3b8",
  "#64748b": "#94a3b8",
  "#ffffff": "#1e2028",
  "#fff3bf": "#3c371c",
  "#fff9c4": "#3c371c",
  "#e0f2fe": "#183346",
  "#dcfce7": "#193829",
  "#fce7f3": "#3d2031",
  "#ede9fe": "#2c2448",
  "#ffedd5": "#422c1b"
};

export function resolveCanvasColor(color, theme = "light") {
  if (!color || color === "transparent") return "transparent";
  if (theme !== "dark") return color;
  const lower = String(color).toLowerCase();
  if (DARK_INK_MAP[lower]) return DARK_INK_MAP[lower];
  return color;
}

export function resolveStrokeDash(strokeStyle, strokeWidth) {
  const w = Math.max(1, strokeWidth || 2);
  if (strokeStyle === "dashed") return [Math.max(8, w * 4), Math.max(6, w * 3)];
  if (strokeStyle === "dotted") return [Math.max(1.5, w * 0.8), Math.max(5, w * 2.6)];
  return [];
}

/**
 * Generates organic SVG-style curve segments representing one hand-drawn line.
 */
function buildRoughLineSegments(x1, y1, x2, y2, roughness, rng) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return [];

  const r = Math.min(2.6, Math.max(0, roughness));
  if (r === 0) {
    return [{ type: "L", sx: x1, sy: y1, x: x2, y: y2 }];
  }

  let offset = r * 1.45;
  if (len < offset * 12) {
    offset = len / 12;
  }

  const mid1T = 0.5 + randRange(rng, -0.05, 0.05);
  const mid2T = 0.5 + randRange(rng, -0.05, 0.05);
  const diverge = Math.min(len * 0.025, r * 2.2);

  // Two slightly varied organic cubic passes create Excalidraw's sketchy double-stroke
  const passes = [];
  for (let pass = 0; pass < 2; pass++) {
    const jitterScale = pass === 0 ? offset : offset * 0.85;
    const sx = x1 + randRange(rng, -jitterScale * 0.55, jitterScale * 0.55);
    const sy = y1 + randRange(rng, -jitterScale * 0.55, jitterScale * 0.55);
    const ex = x2 + randRange(rng, -jitterScale * 0.55, jitterScale * 0.55);
    const ey = y2 + randRange(rng, -jitterScale * 0.55, jitterScale * 0.55);

    const nx = -dy / len;
    const ny = dx / len;
    const bow = randRange(rng, -diverge, diverge);
    const t = pass === 0 ? mid1T : mid2T;
    const cx = x1 + dx * t + nx * bow + randRange(rng, -jitterScale, jitterScale);
    const cy = y1 + dy * t + ny * bow + randRange(rng, -jitterScale, jitterScale);

    passes.push({ type: "Q", sx, sy, cx, cy, x: ex, y: ey });
  }
  return passes;
}

function buildRoundedRectOutlineSegments(x, y, w, h, radius, roughness, rng) {
  const rad = Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2);
  if (rad <= 2) {
    return [
      ...buildRoughLineSegments(x, y, x + w, y, roughness, rng),
      ...buildRoughLineSegments(x + w, y, x + w, y + h, roughness, rng),
      ...buildRoughLineSegments(x + w, y + h, x, y + h, roughness, rng),
      ...buildRoughLineSegments(x, y + h, x, y, roughness, rng)
    ];
  }

  const segs = [
    ...buildRoughLineSegments(x + rad, y, x + w - rad, y, roughness, rng),
    ...buildRoughLineSegments(x + w, y + rad, x + w, y + h - rad, roughness, rng),
    ...buildRoughLineSegments(x + w - rad, y + h, x + rad, y + h, roughness, rng),
    ...buildRoughLineSegments(x, y + h - rad, x, y + rad, roughness, rng)
  ];

  // Add subtle double-pass corner arcs
  const corners = [
    { cx: x + w - rad, cy: y + rad, sx: x + w - rad, sy: y, ctrlX: x + w, ctrlY: y, ex: x + w, ey: y + rad },
    { cx: x + w - rad, cy: y + h - rad, sx: x + w, sy: y + h - rad, ctrlX: x + w, ctrlY: y + h, ex: x + w - rad, ey: y + h },
    { cx: x + rad, cy: y + h - rad, sx: x + rad, sy: y + h, ctrlX: x, ctrlY: y + h, ex: x, ey: y + h - rad },
    { cx: x + rad, cy: y + rad, sx: x, sy: y + rad, ctrlX: x, ctrlY: y, ex: x + rad, ey: y }
  ];
  for (const c of corners) {
    const j = Math.min(1.4, roughness * 0.65);
    const passes = roughness === 0 ? 1 : 2;
    for (let p = 0; p < passes; p++) {
      segs.push({
        type: "Q",
        sx: c.sx + randRange(rng, -j, j),
        sy: c.sy + randRange(rng, -j, j),
        cx: c.ctrlX + randRange(rng, -j, j),
        cy: c.ctrlY + randRange(rng, -j, j),
        x: c.ex + randRange(rng, -j, j),
        y: c.ey + randRange(rng, -j, j)
      });
    }
  }
  return segs;
}

function buildRoughEllipsePoints(cx, cy, rx, ry, roughness, rng) {
  const passes = roughness === 0 ? 1 : 2;
  const approxCirc = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const steps = Math.max(20, Math.min(44, Math.round(approxCirc / 14)));
  const stepAngle = (Math.PI * 2) / steps;
  const rFactor = roughness * 1.1;
  const radNoise = Math.min(Math.min(rx, ry) * 0.055, rFactor * 1.4);

  const loops = [];
  for (let p = 0; p < passes; p++) {
    const pts = [];
    const overlap = roughness === 0 ? 0 : 2;
    const total = steps + overlap;
    const angleShift = p * 0.35 + randRange(rng, -0.1, 0.1);
    for (let i = 0; i <= total; i++) {
      const theta = i * stepAngle + angleShift;
      const rxP = Math.max(1, rx + randRange(rng, -radNoise, radNoise));
      const ryP = Math.max(1, ry + randRange(rng, -radNoise, radNoise));
      pts.push({
        x: cx + rxP * Math.cos(theta) + randRange(rng, -rFactor * 0.4, rFactor * 0.4),
        y: cy + ryP * Math.sin(theta) + randRange(rng, -rFactor * 0.4, rFactor * 0.4)
      });
    }
    loops.push(pts);
  }
  return loops;
}

function traceSegmentsOnCtx(ctx, segments) {
  ctx.beginPath();
  for (const seg of segments) {
    ctx.moveTo(seg.sx, seg.sy);
    if (seg.type === "Q") {
      ctx.quadraticCurveTo(seg.cx, seg.cy, seg.x, seg.y);
    } else {
      ctx.lineTo(seg.x, seg.y);
    }
  }
}

function traceSmoothCurveOnCtx(ctx, points, closed = false) {
  if (!points || points.length === 0) return;
  ctx.beginPath();
  if (points.length === 1) {
    ctx.arc(points[0].x, points[0].y, 0.8, 0, Math.PI * 2);
    return;
  }
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  if (closed) ctx.closePath();
}

function traceShapeClipPath(ctx, el, x, y, w, h) {
  ctx.beginPath();
  if (el.type === "ellipse") {
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
  } else if (el.type === "diamond") {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w / 2, y + h);
    ctx.lineTo(x, y + h / 2);
    ctx.closePath();
  } else {
    const rad = el.roundness ? Math.min(el.roundness, w / 2, h / 2) : 0;
    if (rad > 0 && ctx.roundRect) {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.rect(x, y, w, h);
    }
  }
}

function drawHachureFillOnCtx(ctx, el, x, y, w, h, fillColor, fillStyle, roughness, rng) {
  if (!fillColor || fillColor === "transparent") return;
  ctx.save();
  traceShapeClipPath(ctx, el, x, y, w, h);
  ctx.clip();

  if (fillStyle === "solid") {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.restore();
    return;
  }

  // Diagonal sketchy hachure / cross-hatch strokes
  const gap = Math.max(6, Math.min(14, Math.round((w + h) / 36) + 5));
  const diagSpan = w + h + 24;
  ctx.strokeStyle = fillColor;
  ctx.lineWidth = Math.max(1, (el.strokeWidth || 2) * 0.65);
  ctx.lineCap = "round";

  const drawPass = (reverseSlope) => {
    const segs = [];
    for (let offset = -h - 12; offset <= w + 12; offset += gap) {
      const sx = reverseSlope ? x + offset + h : x + offset;
      const sy = y - 6;
      const ex = reverseSlope ? x + offset - 6 : x + offset + h + 6;
      const ey = y + h + 6;
      const line = buildRoughLineSegments(sx, sy, ex, ey, Math.min(1, roughness * 0.7), rng);
      if (line[0]) segs.push(line[0]);
    }
    traceSegmentsOnCtx(ctx, segs);
    ctx.stroke();
  };

  if (diagSpan > 0) {
    drawPass(false);
    if (fillStyle === "cross-hatch") {
      drawPass(true);
    }
  }
  ctx.restore();
}

export function normalizeRect(el) {
  const x = el.width >= 0 ? el.x : el.x + el.width;
  const y = el.height >= 0 ? el.y : el.y + el.height;
  const w = Math.abs(el.width);
  const h = Math.abs(el.height);
  return { x, y, w, h };
}

export function getElementBounds(el) {
  if (el.type === "line" || el.type === "arrow" || el.type === "freedraw") {
    const pts = el.points || [{ x: 0, y: 0 }];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      const px = el.x + p.x;
      const py = el.y + p.y;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    if (!Number.isFinite(minX)) return { x: el.x, y: el.y, width: 0, height: 0 };
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }
  const { x, y, w, h } = normalizeRect(el);
  return { x, y, width: w, height: h };
}

export function wrapTextLines(ctx, text, maxWidth) {
  const rawParagraphs = String(text || "").split("\n");
  if (!maxWidth || maxWidth <= 12) return rawParagraphs;

  const out = [];
  for (const para of rawParagraphs) {
    if (!para) {
      out.push("");
      continue;
    }
    let line = "";
    for (const ch of para) {
      const candidate = line + ch;
      if (ctx.measureText(candidate).width > maxWidth && line.length > 0) {
        out.push(line);
        line = ch;
      } else {
        line = candidate;
      }
    }
    if (line || rawParagraphs.length === 1) out.push(line);
  }
  return out;
}

export function drawTextLinesOnCtx(ctx, text, box, opts) {
  if (!text) return;
  const {
    fontSize = 16,
    fontFamily = "hand",
    color = "#1e1e1e",
    align = "center",
    baseline = "middle",
    padding = 10
  } = opts;

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${fontSize}px ${resolveFontFamily(fontFamily)}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";

  const maxW = Math.max(24, box.w - padding * 2);
  const lines = wrapTextLines(ctx, text, maxW);
  const lineH = fontSize * 1.32;
  const totalH = lines.length * lineH;

  let startY;
  if (baseline === "top") {
    startY = box.y + padding + lineH / 2;
  } else {
    startY = box.y + box.h / 2 - totalH / 2 + lineH / 2;
  }

  let drawX = box.x + box.w / 2;
  if (align === "left") drawX = box.x + padding;
  else if (align === "right") drawX = box.x + box.w - padding;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], drawX, startY + i * lineH);
  }
  ctx.restore();
}

export function drawElementOnCtx(ctx, el, theme = "light", imageCache = null) {
  if (!el || el.isDeleted) return;
  const rng = createRng(el.seed || 101);
  const strokeColor = resolveCanvasColor(el.strokeColor || "#1e1e1e", theme);
  const bgColor = resolveCanvasColor(el.backgroundColor || "transparent", theme);
  const roughness = typeof el.roughness === "number" ? el.roughness : 1.2;
  const strokeWidth = el.strokeWidth || 2;
  const opacity = typeof el.opacity === "number" ? el.opacity / 100 : 1;

  ctx.save();
  ctx.globalAlpha = opacity;

  const { x, y, w, h } = normalizeRect(el);
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (el.angle) {
    ctx.translate(cx, cy);
    ctx.rotate(el.angle);
    ctx.translate(-cx, -cy);
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(resolveStrokeDash(el.strokeStyle, strokeWidth));

  if (el.type === "rect") {
    drawHachureFillOnCtx(ctx, el, x, y, w, h, bgColor, el.fillStyle || "hachure", roughness, rng);
    const radius = typeof el.roundness === "number" ? el.roundness : 8;
    const segs = buildRoundedRectOutlineSegments(x, y, w, h, radius, roughness, rng);
    traceSegmentsOnCtx(ctx, segs);
    ctx.stroke();
    if (el.label) {
      drawTextLinesOnCtx(ctx, el.label, { x, y, w, h }, {
        fontSize: el.fontSize || 16,
        fontFamily: el.fontFamily || "hand",
        color: strokeColor
      });
    }
  } else if (el.type === "sticky") {
    // Sticky note: warm pastel card with subtle folded corner
    const fillHex = resolveCanvasColor(el.backgroundColor || "#fff3bf", theme);
    const fold = Math.min(18, Math.max(10, Math.min(w, h) * 0.16));
    ctx.save();
    ctx.shadowColor = theme === "dark" ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.12)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - fold);
    ctx.lineTo(x + w - fold, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = fillHex;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - fold);
    ctx.lineTo(x + w - fold, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.strokeStyle = theme === "dark" ? "rgba(255,255,255,0.2)" : "rgba(15,23,42,0.16)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([]);
    ctx.stroke();

    // Folded triangle flap
    ctx.beginPath();
    ctx.moveTo(x + w - fold, y + h);
    ctx.lineTo(x + w - fold, y + h - fold);
    ctx.lineTo(x + w, y + h - fold);
    ctx.closePath();
    ctx.fillStyle = theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)";
    ctx.fill();

    if (el.label || el.text) {
      drawTextLinesOnCtx(ctx, el.label || el.text, { x, y, w, h }, {
        fontSize: el.fontSize || 15,
        fontFamily: el.fontFamily || "hand",
        color: strokeColor,
        align: "left",
        baseline: "top",
        padding: 12
      });
    }
  } else if (el.type === "diamond") {
    drawHachureFillOnCtx(ctx, el, x, y, w, h, bgColor, el.fillStyle || "hachure", roughness, rng);
    const top = { x: x + w / 2, y };
    const right = { x: x + w, y: y + h / 2 };
    const bottom = { x: x + w / 2, y: y + h };
    const left = { x, y: y + h / 2 };
    const segs = [
      ...buildRoughLineSegments(top.x, top.y, right.x, right.y, roughness, rng),
      ...buildRoughLineSegments(right.x, right.y, bottom.x, bottom.y, roughness, rng),
      ...buildRoughLineSegments(bottom.x, bottom.y, left.x, left.y, roughness, rng),
      ...buildRoughLineSegments(left.x, left.y, top.x, top.y, roughness, rng)
    ];
    traceSegmentsOnCtx(ctx, segs);
    ctx.stroke();
    if (el.label) {
      drawTextLinesOnCtx(ctx, el.label, { x: x + w * 0.14, y: y + h * 0.14, w: w * 0.72, h: h * 0.72 }, {
        fontSize: el.fontSize || 15,
        fontFamily: el.fontFamily || "hand",
        color: strokeColor
      });
    }
  } else if (el.type === "ellipse") {
    drawHachureFillOnCtx(ctx, el, x, y, w, h, bgColor, el.fillStyle || "hachure", roughness, rng);
    const loops = buildRoughEllipsePoints(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), roughness, rng);
    for (const loop of loops) {
      traceSmoothCurveOnCtx(ctx, loop, false);
      ctx.stroke();
    }
    if (el.label) {
      drawTextLinesOnCtx(ctx, el.label, { x: x + w * 0.1, y: y + h * 0.1, w: w * 0.8, h: h * 0.8 }, {
        fontSize: el.fontSize || 16,
        fontFamily: el.fontFamily || "hand",
        color: strokeColor
      });
    }
  } else if (el.type === "line" || el.type === "arrow") {
    const pts = el.points || [{ x: 0, y: 0 }, { x: 80, y: 0 }];
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = el.x + pts[i].x;
      const ay = el.y + pts[i].y;
      const bx = el.x + pts[i + 1].x;
      const by = el.y + pts[i + 1].y;
      segs.push(...buildRoughLineSegments(ax, ay, bx, by, roughness, rng));
    }
    traceSegmentsOnCtx(ctx, segs);
    ctx.stroke();

    if (el.type === "arrow" && pts.length >= 2) {
      const end = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
      const prev = { x: el.x + pts[pts.length - 2].x, y: el.y + pts[pts.length - 2].y };
      const angle = Math.atan2(end.y - prev.y, end.x - prev.x);
      const len = Math.max(10, Math.min(20, strokeWidth * 5.2));
      const wingAngle = 0.52;
      const w1 = { x: end.x - len * Math.cos(angle - wingAngle), y: end.y - len * Math.sin(angle - wingAngle) };
      const w2 = { x: end.x - len * Math.cos(angle + wingAngle), y: end.y - len * Math.sin(angle + wingAngle) };
      ctx.setLineDash([]);
      const arrowSegs = [
        ...buildRoughLineSegments(w1.x, w1.y, end.x, end.y, roughness * 0.85, rng),
        ...buildRoughLineSegments(w2.x, w2.y, end.x, end.y, roughness * 0.85, rng)
      ];
      traceSegmentsOnCtx(ctx, arrowSegs);
      ctx.stroke();
    }

    if (el.label && pts.length >= 2) {
      const midIdx = Math.floor((pts.length - 1) / 2);
      const pA = pts[midIdx];
      const pB = pts[midIdx + 1];
      const mx = el.x + (pA.x + pB.x) / 2;
      const my = el.y + (pA.y + pB.y) / 2;
      const fontSize = el.fontSize || 14;
      ctx.save();
      ctx.font = `${fontSize}px ${resolveFontFamily(el.fontFamily || "mono")}`;
      const tw = ctx.measureText(el.label).width;
      ctx.fillStyle = theme === "dark" ? "#15161c" : "#ffffff";
      ctx.fillRect(mx - tw / 2 - 5, my - fontSize * 0.72, tw + 10, fontSize * 1.44);
      ctx.fillStyle = strokeColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.label, mx, my);
      ctx.restore();
    }
  } else if (el.type === "freedraw") {
    const absPts = (el.points || []).map((p) => ({ x: el.x + p.x, y: el.y + p.y }));
    ctx.setLineDash([]);
    traceSmoothCurveOnCtx(ctx, absPts, false);
    ctx.stroke();
  } else if (el.type === "text") {
    drawTextLinesOnCtx(ctx, el.text || "", { x, y, w: Math.max(w, 20), h: Math.max(h, 20) }, {
      fontSize: el.fontSize || 20,
      fontFamily: el.fontFamily || "hand",
      color: strokeColor,
      align: el.textAlign || "left",
      baseline: "top",
      padding: 2
    });
  } else if (el.type === "image" && el.dataUrl && imageCache) {
    let img = imageCache.get(el.dataUrl);
    if (!img) {
      img = new Image();
      img.src = el.dataUrl;
      imageCache.set(el.dataUrl, img);
    }
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x, y, w, h);
    } else {
      ctx.strokeStyle = "#888";
      ctx.strokeRect(x, y, w, h);
    }
  }

  ctx.restore();
}

export function measureElementsBoundingBox(elements) {
  const active = (elements || []).filter((e) => !e.isDeleted);
  if (active.length === 0) return { x: 0, y: 0, width: 400, height: 260 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of active) {
    const b = getElementBounds(el);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(16, maxX - minX),
    height: Math.max(16, maxY - minY)
  };
}

export async function exportBoardToPngBlob(elements, {
  theme = "light",
  transparent = false,
  padding = 24,
  scale = 2,
  imageCache = null
} = {}) {
  const active = (elements || []).filter((e) => !e.isDeleted);
  if (active.length === 0) {
    throw new Error("目前畫布沒有內容可匯出");
  }

  const bbox = measureElementsBoundingBox(active);
  const w = Math.ceil(bbox.width + padding * 2);
  const h = Math.ceil(bbox.height + padding * 2);

  const offscreen = document.createElement("canvas");
  offscreen.width = Math.max(1, w * scale);
  offscreen.height = Math.max(1, h * scale);
  const ctx = offscreen.getContext("2d");
  ctx.scale(scale, scale);

  if (!transparent) {
    ctx.fillStyle = theme === "dark" ? "#121318" : "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }

  ctx.translate(-bbox.x + padding, -bbox.y + padding);
  for (const el of active) {
    drawElementOnCtx(ctx, el, theme, imageCache);
  }

  return new Promise((resolve, reject) => {
    offscreen.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG 編碼失敗"));
    }, "image/png");
  });
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function segmentsToSvgPath(segments) {
  return segments
    .map((s) =>
      s.type === "Q"
        ? `M ${s.sx.toFixed(1)} ${s.sy.toFixed(1)} Q ${s.cx.toFixed(1)} ${s.cy.toFixed(1)} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`
        : `M ${s.sx.toFixed(1)} ${s.sy.toFixed(1)} L ${s.x.toFixed(1)} ${s.y.toFixed(1)}`
    )
    .join(" ");
}

function smoothPointsToSvgPath(points) {
  if (!points || points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} l 0.5 0`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
    const my = ((points[i].y + points[i + 1].y) / 2).toFixed(1);
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${mx} ${my}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function exportBoardToSvg(elements, { theme = "light", padding = 24 } = {}) {
  const active = (elements || []).filter((e) => !e.isDeleted);
  const bbox = measureElementsBoundingBox(active);
  const w = Math.ceil(bbox.width + padding * 2);
  const h = Math.ceil(bbox.height + padding * 2);
  const bg = theme === "dark" ? "#121318" : "#ffffff";

  const nodes = [];
  for (const el of active) {
    const rng = createRng(el.seed || 101);
    const stroke = resolveCanvasColor(el.strokeColor || "#1e1e1e", theme);
    const fill = resolveCanvasColor(el.backgroundColor || "transparent", theme);
    const sw = el.strokeWidth || 2;
    const roughness = typeof el.roughness === "number" ? el.roughness : 1.2;
    const opacity = typeof el.opacity === "number" ? el.opacity / 100 : 1;
    const dash = resolveStrokeDash(el.strokeStyle, sw).join(",");
    const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
    const { x, y, w: ew, h: eh } = normalizeRect(el);
    const rot = el.angle ? ` transform="rotate(${(el.angle * 180) / Math.PI} ${x + ew / 2} ${y + eh / 2})"` : "";

    let shapeMarkup = "";
    if (el.type === "rect" || el.type === "sticky") {
      const segs = buildRoundedRectOutlineSegments(x, y, ew, eh, el.type === "sticky" ? 0 : (el.roundness || 8), el.type === "sticky" ? 0 : roughness, rng);
      const fillXml = fill !== "transparent" ? `<rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${el.type === "sticky" ? 2 : (el.roundness || 8)}" fill="${fill}" fill-opacity="${el.fillStyle === "solid" ? 1 : 0.35}"/>` : "";
      shapeMarkup = `${fillXml}<path d="${segmentsToSvgPath(segs)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    } else if (el.type === "diamond") {
      const segs = [
        ...buildRoughLineSegments(x + ew / 2, y, x + ew, y + eh / 2, roughness, rng),
        ...buildRoughLineSegments(x + ew, y + eh / 2, x + ew / 2, y + eh, roughness, rng),
        ...buildRoughLineSegments(x + ew / 2, y + eh, x, y + eh / 2, roughness, rng),
        ...buildRoughLineSegments(x, y + eh / 2, x + ew / 2, y, roughness, rng)
      ];
      const poly = `${x + ew / 2},${y} ${x + ew},${y + eh / 2} ${x + ew / 2},${y + eh} ${x},${y + eh / 2}`;
      const fillXml = fill !== "transparent" ? `<polygon points="${poly}" fill="${fill}" fill-opacity="0.35"/>` : "";
      shapeMarkup = `${fillXml}<path d="${segmentsToSvgPath(segs)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    } else if (el.type === "ellipse") {
      const loops = buildRoughEllipsePoints(x + ew / 2, y + eh / 2, ew / 2, eh / 2, roughness, rng);
      const fillXml = fill !== "transparent" ? `<ellipse cx="${x + ew / 2}" cy="${y + eh / 2}" rx="${ew / 2}" ry="${eh / 2}" fill="${fill}" fill-opacity="0.35"/>` : "";
      shapeMarkup = `${fillXml}${loops.map((lp) => `<path d="${smoothPointsToSvgPath(lp)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dashAttr}/>`).join("")}`;
    } else if (el.type === "line" || el.type === "arrow") {
      const pts = el.points || [{ x: 0, y: 0 }, { x: 80, y: 0 }];
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        segs.push(...buildRoughLineSegments(el.x + pts[i].x, el.y + pts[i].y, el.x + pts[i + 1].x, el.y + pts[i + 1].y, roughness, rng));
      }
      if (el.type === "arrow" && pts.length >= 2) {
        const end = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
        const prev = { x: el.x + pts[pts.length - 2].x, y: el.y + pts[pts.length - 2].y };
        const angle = Math.atan2(end.y - prev.y, end.x - prev.x);
        const len = Math.max(10, Math.min(20, sw * 5.2));
        segs.push(
          ...buildRoughLineSegments(end.x - len * Math.cos(angle - 0.52), end.y - len * Math.sin(angle - 0.52), end.x, end.y, roughness * 0.85, rng),
          ...buildRoughLineSegments(end.x - len * Math.cos(angle + 0.52), end.y - len * Math.sin(angle + 0.52), end.x, end.y, roughness * 0.85, rng)
        );
      }
      shapeMarkup = `<path d="${segmentsToSvgPath(segs)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dashAttr}/>`;
    } else if (el.type === "freedraw") {
      const absPts = (el.points || []).map((p) => ({ x: el.x + p.x, y: el.y + p.y }));
      shapeMarkup = `<path d="${smoothPointsToSvgPath(absPts)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (el.type === "text") {
      const fs = el.fontSize || 20;
      const lines = String(el.text || "").split("\n");
      shapeMarkup = lines
        .map((ln, idx) => `<text x="${x}" y="${y + fs + idx * fs * 1.3}" fill="${stroke}" font-size="${fs}" font-family="${escapeXml(resolveFontFamily(el.fontFamily))}">${escapeXml(ln)}</text>`)
        .join("");
    } else if (el.type === "image" && el.dataUrl) {
      shapeMarkup = `<image href="${escapeXml(el.dataUrl)}" x="${x}" y="${y}" width="${ew}" height="${eh}" preserveAspectRatio="none"/>`;
    }

    if ((el.type === "rect" || el.type === "diamond" || el.type === "ellipse" || el.type === "sticky") && el.label) {
      const fs = el.fontSize || 16;
      const lines = String(el.label).split("\n");
      const startY = y + eh / 2 - ((lines.length - 1) * fs * 1.3) / 2 + fs * 0.35;
      shapeMarkup += lines
        .map((ln, idx) => `<text x="${x + ew / 2}" y="${startY + idx * fs * 1.3}" text-anchor="middle" fill="${stroke}" font-size="${fs}" font-family="${escapeXml(resolveFontFamily(el.fontFamily))}">${escapeXml(ln)}</text>`)
        .join("");
    }

    if (shapeMarkup) {
      nodes.push(`<g opacity="${opacity}"${rot}>${shapeMarkup}</g>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bbox.x - padding} ${bbox.y - padding} ${w} ${h}" width="${w}" height="${h}">\n  <rect x="${bbox.x - padding}" y="${bbox.y - padding}" width="${w}" height="${h}" fill="${bg}"/>\n  ${nodes.join("\n  ")}\n</svg>`;
}
