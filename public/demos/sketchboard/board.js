import { ALGO_PRESETS, createElement, genId, randomSeed } from "./algo-presets.js";
import {
  drawElementOnCtx,
  exportBoardToPngBlob,
  exportBoardToSvg,
  getElementBounds,
  measureElementsBoundingBox,
  normalizeRect,
  resolveCanvasColor,
  resolveFontFamily
} from "./rough-engine.js";
import {
  loadPersistedState,
  parseExcalidrawJson,
  savePersistedState,
  serializeToExcalidrawJson
} from "./store.js";

const STROKE_COLORS = ["#1e1e1e", "#e03131", "#2f9e44", "#1971c2", "#f08c00", "#6741d9"];
const FILL_COLORS = ["transparent", "#fff3bf", "#e0f2fe", "#dcfce7", "#fce7f3", "#ede9fe"];

const canvas = document.getElementById("sb-canvas");
const ctx = canvas.getContext("2d");
const appEl = document.getElementById("sb-app");
const textEditor = document.getElementById("sb-text-editor");
const inspectorEl = document.getElementById("sb-inspector");
const toastEl = document.getElementById("sb-toast");
const srStatusEl = document.getElementById("sb-sr-status");

const btnBoards = document.getElementById("btn-boards");
const activeBoardNameEl = document.getElementById("active-board-name");
const btnStyleToggle = document.getElementById("btn-style-toggle");
const btnAlgoMenu = document.getElementById("btn-algo-menu");
const btnCopyPng = document.getElementById("btn-copy-png");
const btnExportOpen = document.getElementById("btn-export-open");
const exportPopover = document.getElementById("export-menu-popover");
const btnExpandTab = document.getElementById("btn-expand-tab");
const fileImportInput = document.getElementById("file-import-json");

const btnUndo = document.getElementById("btn-undo");
const btnRedo = document.getElementById("btn-redo");
const btnZoomOut = document.getElementById("btn-zoom-out");
const btnZoomReset = document.getElementById("btn-zoom-reset");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomFit = document.getElementById("btn-zoom-fit");

const dlgAlgo = document.getElementById("dlg-algo");
const dlgBoards = document.getElementById("dlg-boards");
const dlgShortcuts = document.getElementById("dlg-shortcuts");

const imageCache = new Map();
const mediaDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

const ui = {
  state: null,
  tool: "select",
  style: {
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "hachure",
    strokeWidth: 2,
    strokeStyle: "solid",
    fontFamily: "hand",
    fontSize: 16
  },
  selectedIds: new Set(),
  clipboard: [],
  history: [],
  historyIdx: -1,
  spaceDown: false,
  interaction: null,
  hoverSnap: null,
  guides: [],
  eraserTouched: false,
  saveTimer: null,
  toastTimer: null,
  editingTarget: null,
  needsRender: true
};

// =========================================================
// Helpers: Active Board, Theme, Status Feedback & Storage
// =========================================================

function getActiveBoard() {
  if (!ui.state) return null;
  let b = ui.state.boards.find((x) => x.id === ui.state.activeBoardId);
  if (!b) {
    b = ui.state.boards[0];
    ui.state.activeBoardId = b?.id || null;
  }
  return b || null;
}

function resolveEffectiveTheme() {
  const pref = ui.state?.theme || "system";
  if (pref === "dark" || pref === "light") return pref;
  return mediaDarkQuery.matches ? "dark" : "light";
}

function applyThemeAttributes() {
  const pref = ui.state?.theme || "system";
  const html = document.documentElement;
  if (pref === "light" || pref === "dark") {
    html.setAttribute("data-theme", pref);
  } else {
    html.removeAttribute("data-theme");
  }
  const labelEl = document.getElementById("menu-theme-label");
  if (labelEl) {
    const names = { system: "跟隨系統", light: "淺色白板", dark: "深灰夜間" };
    labelEl.textContent = `色彩主題：${names[pref] || names.system}`;
  }
  const gridEl = document.getElementById("menu-grid-label");
  if (gridEl) {
    gridEl.textContent = `顯示點陣格線：${ui.state?.showGrid !== false ? "開啟" : "關閉"}`;
  }
}

function announce(msg, showVisualToast = true) {
  if (srStatusEl) {
    srStatusEl.textContent = "";
    requestAnimationFrame(() => {
      srStatusEl.textContent = msg;
    });
  }
  if (!showVisualToast || !toastEl) return;
  clearTimeout(ui.toastTimer);
  toastEl.textContent = msg;
  toastEl.hidden = false;
  ui.toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function scheduleSave() {
  clearTimeout(ui.saveTimer);
  ui.saveTimer = setTimeout(async () => {
    if (ui.state) {
      await savePersistedState(ui.state);
    }
  }, 260);
}

function requestRender() {
  ui.needsRender = true;
}

// =========================================================
// History Stack (Undo / Redo)
// =========================================================

function cloneElements(els) {
  return JSON.parse(JSON.stringify(els || []));
}

function resetHistoryForActiveBoard() {
  const b = getActiveBoard();
  ui.history = b ? [cloneElements(b.elements)] : [];
  ui.historyIdx = b ? 0 : -1;
  syncUndoRedoUi();
}

function pushHistory() {
  const b = getActiveBoard();
  if (!b) return;
  const snap = cloneElements(b.elements);
  ui.history = ui.history.slice(0, ui.historyIdx + 1);
  ui.history.push(snap);
  if (ui.history.length > 60) {
    ui.history.shift();
  }
  ui.historyIdx = ui.history.length - 1;
  b.updatedAt = Date.now();
  syncUndoRedoUi();
  scheduleSave();
}

function undo() {
  if (ui.historyIdx <= 0) return;
  const b = getActiveBoard();
  if (!b) return;
  ui.historyIdx -= 1;
  b.elements = cloneElements(ui.history[ui.historyIdx]);
  ui.selectedIds.clear();
  syncUndoRedoUi();
  syncInspectorUi();
  scheduleSave();
  requestRender();
  announce("已復原", false);
}

function redo() {
  if (ui.historyIdx >= ui.history.length - 1) return;
  const b = getActiveBoard();
  if (!b) return;
  ui.historyIdx += 1;
  b.elements = cloneElements(ui.history[ui.historyIdx]);
  ui.selectedIds.clear();
  syncUndoRedoUi();
  syncInspectorUi();
  scheduleSave();
  requestRender();
  announce("已重做", false);
}

function syncUndoRedoUi() {
  btnUndo.setAttribute("aria-disabled", String(ui.historyIdx <= 0));
  btnRedo.setAttribute("aria-disabled", String(ui.historyIdx >= ui.history.length - 1));
}

// =========================================================
// Viewport Coordinate Conversions & Centering
// =========================================================

function screenToWorld(sx, sy) {
  const vp = getActiveBoard()?.viewport || { x: 0, y: 0, zoom: 1 };
  return {
    x: (sx - vp.x) / vp.zoom,
    y: (sy - vp.y) / vp.zoom
  };
}

function worldToScreen(wx, wy) {
  const vp = getActiveBoard()?.viewport || { x: 0, y: 0, zoom: 1 };
  return {
    x: wx * vp.zoom + vp.x,
    y: wy * vp.zoom + vp.y
  };
}

function syncZoomReadout() {
  const z = getActiveBoard()?.viewport?.zoom || 1;
  btnZoomReset.textContent = `${Math.round(z * 100)}%`;
}

function zoomByFactor(factor, anchorSx = null, anchorSy = null) {
  const b = getActiveBoard();
  if (!b) return;
  const rect = canvas.getBoundingClientRect();
  const sx = anchorSx ?? rect.width / 2;
  const sy = anchorSy ?? rect.height / 2;
  const before = screenToWorld(sx, sy);
  const nextZoom = Math.min(4, Math.max(0.2, b.viewport.zoom * factor));
  b.viewport.zoom = nextZoom;
  b.viewport.x = sx - before.x * nextZoom;
  b.viewport.y = sy - before.y * nextZoom;
  syncZoomReadout();
  scheduleSave();
  requestRender();
}

function zoomToFitContent(padding = 60) {
  const b = getActiveBoard();
  if (!b) return;
  const rect = canvas.getBoundingClientRect();
  const active = b.elements.filter((e) => !e.isDeleted);
  if (active.length === 0) {
    b.viewport = { x: rect.width / 2, y: rect.height / 2, zoom: 1 };
    syncZoomReadout();
    requestRender();
    return;
  }
  const bbox = measureElementsBoundingBox(active);
  const availW = Math.max(120, rect.width - padding * 2);
  const availH = Math.max(120, rect.height - padding * 2);
  const nextZoom = Math.min(1.6, Math.max(0.25, Math.min(availW / bbox.width, availH / bbox.height)));
  const cx = bbox.x + bbox.width / 2;
  const cy = bbox.y + bbox.height / 2;
  b.viewport = {
    x: rect.width / 2 - cx * nextZoom,
    y: rect.height / 2 - cy * nextZoom,
    zoom: nextZoom
  };
  syncZoomReadout();
  scheduleSave();
  requestRender();
}

function ensureBoardCentered(board) {
  if (!board) return;
  const rect = canvas.getBoundingClientRect();
  if (!board.viewport || (board.viewport.x === 0 && board.viewport.y === 0)) {
    board.viewport = {
      x: Math.round(rect.width / 2),
      y: Math.round(rect.height / 2),
      zoom: board.viewport?.zoom || 1
    };
  }
}

// =========================================================
// Geometry, Hit Testing, Snapping & Resize Handles
// =========================================================

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTestElement(el, wx, wy, tol = 8) {
  if (!el || el.isDeleted) return false;
  if (el.type === "line" || el.type === "arrow" || el.type === "freedraw") {
    const pts = el.points || [];
    const hitTol = Math.max(tol, (el.strokeWidth || 2) * 1.5);
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(wx, wy, el.x + pts[i].x, el.y + pts[i].y, el.x + pts[i + 1].x, el.y + pts[i + 1].y);
      if (d <= hitTol) return true;
    }
    if (pts.length === 1) {
      return Math.hypot(wx - (el.x + pts[0].x), wy - (el.y + pts[0].y)) <= hitTol;
    }
    return false;
  }

  const { x, y, w, h } = normalizeRect(el);
  if (el.type === "diamond") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const norm = Math.abs(wx - cx) / Math.max(1, w / 2) + Math.abs(wy - cy) / Math.max(1, h / 2);
    return norm <= 1.08;
  }
  if (el.type === "ellipse") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = Math.max(1, w / 2) + tol * 0.5;
    const ry = Math.max(1, h / 2) + tol * 0.5;
    return ((wx - cx) / rx) ** 2 + ((wy - cy) / ry) ** 2 <= 1;
  }
  return wx >= x - tol * 0.6 && wx <= x + w + tol * 0.6 && wy >= y - tol * 0.6 && wy <= y + h + tol * 0.6;
}

function getResizeHandles(bbox) {
  const { x, y, width: w, height: h } = bbox;
  return [
    { id: "nw", x, y, cursor: "nwse-resize" },
    { id: "n", x: x + w / 2, y, cursor: "ns-resize" },
    { id: "ne", x: x + w, y, cursor: "nesw-resize" },
    { id: "e", x: x + w, y: y + h / 2, cursor: "ew-resize" },
    { id: "se", x: x + w, y: y + h, cursor: "nwse-resize" },
    { id: "s", x: x + w / 2, y: y + h, cursor: "ns-resize" },
    { id: "sw", x, y: y + h, cursor: "nesw-resize" },
    { id: "w", x, y: y + h / 2, cursor: "ew-resize" }
  ];
}

function hitTestSelectionHandle(wx, wy) {
  const b = getActiveBoard();
  if (!b || ui.selectedIds.size !== 1) return null;
  const [onlyId] = ui.selectedIds;
  const el = b.elements.find((e) => e.id === onlyId && !e.isDeleted);
  if (!el) return null;
  const r = 8 / (b.viewport.zoom || 1);

  if (el.type === "arrow" || el.type === "line") {
    const pts = el.points || [];
    if (pts.length >= 2) {
      const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
      if (Math.hypot(wx - p0.x, wy - p0.y) <= r * 1.4) {
        return { kind: "endpoint", elId: el.id, index: 0, cursor: "grab" };
      }
      const pLast = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
      if (Math.hypot(wx - pLast.x, wy - pLast.y) <= r * 1.4) {
        return { kind: "endpoint", elId: el.id, index: pts.length - 1, cursor: "grab" };
      }
    }
    return null;
  }

  if (el.type === "freedraw") return null;

  const bbox = getElementBounds(el);
  for (const h of getResizeHandles(bbox)) {
    if (Math.abs(wx - h.x) <= r && Math.abs(wy - h.y) <= r) {
      return { kind: "resize", elId: el.id, handle: h.id, cursor: h.cursor };
    }
  }
  return null;
}

function findSnapAnchor(wx, wy, ignoreId = null) {
  const b = getActiveBoard();
  if (!b) return null;
  const thresh = 16 / (b.viewport.zoom || 1);
  for (let i = b.elements.length - 1; i >= 0; i--) {
    const el = b.elements[i];
    if (el.isDeleted || el.id === ignoreId) continue;
    if (!["rect", "diamond", "ellipse", "sticky"].includes(el.type)) continue;
    const { x, y, w, h } = normalizeRect(el);
    if (wx < x - thresh || wx > x + w + thresh || wy < y - thresh || wy > y + h + thresh) continue;
    const candidates = [
      { x: x + w / 2, y },
      { x: x + w, y: y + h / 2 },
      { x: x + w / 2, y: y + h },
      { x, y: y + h / 2 }
    ];
    let best = null;
    let bestD = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(wx - c.x, wy - c.y);
      if (d < bestD && d <= thresh * 1.8) {
        bestD = d;
        best = c;
      }
    }
    if (best) return { elementId: el.id, x: best.x, y: best.y, elBounds: { x, y, w, h } };
  }
  return null;
}

function moveElementBy(el, dx, dy) {
  el.x += dx;
  el.y += dy;
}

function computeSnapGuides(movingIds, rawDx, rawDy, initialSnapshot) {
  const b = getActiveBoard();
  if (!b) return { dx: rawDx, dy: rawDy, guides: [] };
  const zoom = b.viewport.zoom || 1;
  const snapDist = 5 / zoom;

  const moving = initialSnapshot.filter((e) => movingIds.has(e.id));
  if (moving.length === 0) return { dx: rawDx, dy: rawDy, guides: [] };

  const baseBox = measureElementsBoundingBox(moving);
  const curLeft = baseBox.x + rawDx;
  const curRight = baseBox.x + baseBox.width + rawDx;
  const curCx = curLeft + baseBox.width / 2;
  const curTop = baseBox.y + rawDy;
  const curBottom = baseBox.y + baseBox.height + rawDy;
  const curCy = curTop + baseBox.height / 2;

  let bestDx = rawDx;
  let bestDy = rawDy;
  let minDiffX = snapDist;
  let minDiffY = snapDist;
  let guideX = null;
  let guideY = null;

  for (const other of b.elements) {
    if (other.isDeleted || movingIds.has(other.id)) continue;
    const ob = getElementBounds(other);
    const oXs = [ob.x, ob.x + ob.width / 2, ob.x + ob.width];
    const mXs = [curLeft, curCx, curRight];
    for (const mx of mXs) {
      for (const ox of oXs) {
        const diff = ox - mx;
        if (Math.abs(diff) < Math.abs(minDiffX)) {
          minDiffX = diff;
          bestDx = rawDx + diff;
          guideX = { axis: "x", pos: ox };
        }
      }
    }
    const oYs = [ob.y, ob.y + ob.height / 2, ob.y + ob.height];
    const mYs = [curTop, curCy, curBottom];
    for (const my of mYs) {
      for (const oy of oYs) {
        const diff = oy - my;
        if (Math.abs(diff) < Math.abs(minDiffY)) {
          minDiffY = diff;
          bestDy = rawDy + diff;
          guideY = { axis: "y", pos: oy };
        }
      }
    }
  }

  return {
    dx: bestDx,
    dy: bestDy,
    guides: [guideX, guideY].filter(Boolean)
  };
}

// =========================================================
// Canvas Render Loop
// =========================================================

function drawGridBackground(rect, vp, theme) {
  if (ui.state?.showGrid === false) return;
  const stepWorld = 24;
  const stepScreen = stepWorld * vp.zoom;
  if (stepScreen < 8) return;

  const startX = ((vp.x % stepScreen) + stepScreen) % stepScreen;
  const startY = ((vp.y % stepScreen) + stepScreen) % stepScreen;
  ctx.fillStyle = theme === "dark" ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.14)";
  const r = vp.zoom >= 0.7 ? 1.15 : 0.9;

  for (let x = startX; x < rect.width; x += stepScreen) {
    for (let y = startY; y < rect.height; y += stepScreen) {
      ctx.fillRect(x - r * 0.5, y - r * 0.5, r, r);
    }
  }
}

function drawSelectionOverlays(b, theme) {
  const zoom = b.viewport.zoom || 1;
  const accent = theme === "dark" ? "#7c7cf0" : "#5b5bd6";

  // Snap target highlight while aiming arrows/lines
  if (ui.hoverSnap) {
    const { x, y, w, h } = ui.hoverSnap.elBounds;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(x - 4 / zoom, y - 4 / zoom, w + 8 / zoom, h + 8 / zoom);
    ctx.beginPath();
    ctx.arc(ui.hoverSnap.x, ui.hoverSnap.y, 5 / zoom, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();
  }

  // Alignment guides
  if (ui.guides.length > 0) {
    ctx.save();
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 1 / zoom;
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    for (const g of ui.guides) {
      ctx.beginPath();
      if (g.axis === "x") {
        ctx.moveTo(g.pos, -1e5);
        ctx.lineTo(g.pos, 1e5);
      } else {
        ctx.moveTo(-1e5, g.pos);
        ctx.lineTo(1e5, g.pos);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Selection bounding box & handles
  const selected = b.elements.filter((e) => !e.isDeleted && ui.selectedIds.has(e.id));
  if (selected.length > 0) {
    const pad = 5 / zoom;
    if (selected.length === 1 && (selected[0].type === "arrow" || selected[0].type === "line")) {
      const el = selected[0];
      const pts = el.points || [];
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2 / zoom;
      for (const idx of [0, pts.length - 1]) {
        if (!pts[idx]) continue;
        ctx.beginPath();
        ctx.arc(el.x + pts[idx].x, el.y + pts[idx].y, 5 / zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else {
      const bbox = measureElementsBoundingBox(selected);
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4 / zoom;
      ctx.setLineDash(selected.length > 1 ? [5 / zoom, 3 / zoom] : []);
      ctx.strokeRect(bbox.x - pad, bbox.y - pad, bbox.width + pad * 2, bbox.height + pad * 2);
      ctx.setLineDash([]);

      if (selected.length === 1 && selected[0].type !== "freedraw") {
        const hs = 7 / zoom;
        ctx.fillStyle = "#ffffff";
        for (const h of getResizeHandles(bbox)) {
          ctx.fillRect(h.x - hs / 2, h.y - hs / 2, hs, hs);
          ctx.strokeRect(h.x - hs / 2, h.y - hs / 2, hs, hs);
        }
      }
      ctx.restore();
    }
  }

  // Marquee drag box
  if (ui.interaction?.kind === "marquee") {
    const { sx, sy, cx, cy } = ui.interaction;
    const x = Math.min(sx, cx);
    const y = Math.min(sy, cy);
    const w = Math.abs(cx - sx);
    const h = Math.abs(cy - sy);
    ctx.save();
    ctx.fillStyle = theme === "dark" ? "rgba(124,124,240,0.12)" : "rgba(91,91,214,0.1)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2 / zoom;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}

function renderFrame() {
  if (!ui.needsRender || !ui.state) {
    requestAnimationFrame(renderFrame);
    return;
  }
  ui.needsRender = false;

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    requestAnimationFrame(renderFrame);
    return;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }

  const theme = resolveEffectiveTheme();
  const b = getActiveBoard();

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme === "dark" ? "#121318" : "#ffffff";
  ctx.fillRect(0, 0, rect.width, rect.height);

  if (b) {
    drawGridBackground(rect, b.viewport, theme);
    ctx.save();
    ctx.translate(b.viewport.x, b.viewport.y);
    ctx.scale(b.viewport.zoom, b.viewport.zoom);

    for (const el of b.elements) {
      if (el.isDeleted) continue;
      if (ui.editingTarget?.element?.id === el.id && el.type === "text") continue;
      drawElementOnCtx(ctx, el, theme, imageCache);
    }

    drawSelectionOverlays(b, theme);
    ctx.restore();
  }

  ctx.restore();
  requestAnimationFrame(renderFrame);
}

// =========================================================
// Inline Text Editor (Double-Click or Text Tool)
// =========================================================

function openInlineTextEditor(el, isNewText = false) {
  const b = getActiveBoard();
  if (!b || !el) return;
  const theme = resolveEffectiveTheme();
  const zoom = b.viewport.zoom || 1;
  const box = normalizeRect(el);
  const isLabelHost = el.type !== "text";

  const wx = isLabelHost ? box.x + Math.min(box.w * 0.1, 10) : box.x;
  const wy = isLabelHost ? box.y + (el.type === "sticky" ? 10 : Math.max(4, box.h / 2 - 14)) : box.y;
  const screenPos = worldToScreen(wx, wy);
  const fs = (el.fontSize || (el.type === "text" ? 20 : 16)) * zoom;

  textEditor.hidden = false;
  textEditor.value = isLabelHost ? el.label || "" : el.text || "";
  textEditor.style.left = `${Math.round(screenPos.x)}px`;
  textEditor.style.top = `${Math.round(screenPos.y)}px`;
  textEditor.style.fontSize = `${Math.max(11, Math.round(fs))}px`;
  textEditor.style.fontFamily = resolveFontFamily(el.fontFamily || ui.style.fontFamily);
  textEditor.style.color = resolveCanvasColor(el.strokeColor || ui.style.strokeColor, theme);
  textEditor.style.textAlign = isLabelHost && el.type !== "sticky" ? "center" : "left";
  if (isLabelHost) {
    textEditor.style.width = `${Math.max(96, Math.round((box.w - 16) * zoom))}px`;
  } else {
    textEditor.style.width = "180px";
  }

  const autoGrow = () => {
    textEditor.style.height = "auto";
    textEditor.style.height = `${Math.max(28, textEditor.scrollHeight + 4)}px`;
  };
  autoGrow();
  textEditor.oninput = autoGrow;

  ui.editingTarget = { element: el, isNewText, isLabelHost };
  requestRender();
  textEditor.focus();
  textEditor.select();
}

function commitInlineTextEditor(cancel = false) {
  if (!ui.editingTarget || textEditor.hidden) return;
  const { element: el, isNewText, isLabelHost } = ui.editingTarget;
  const val = textEditor.value;
  ui.editingTarget = null;
  textEditor.hidden = true;
  textEditor.oninput = null;

  const b = getActiveBoard();
  if (!b) return;

  if (cancel) {
    if (isNewText) {
      b.elements = b.elements.filter((x) => x.id !== el.id);
    }
    requestRender();
    return;
  }

  if (isLabelHost) {
    el.label = val;
    pushHistory();
  } else {
    const trimmed = val.trimEnd();
    if (!trimmed) {
      b.elements = b.elements.filter((x) => x.id !== el.id);
      ui.selectedIds.delete(el.id);
    } else {
      el.text = trimmed;
      const lines = trimmed.split("\n");
      const maxChars = Math.max(...lines.map((l) => [...l].length), 2);
      const fs = el.fontSize || 20;
      el.width = Math.max(40, Math.round(maxChars * fs * 0.72 + 16));
      el.height = Math.max(26, Math.round(lines.length * fs * 1.32 + 6));
      pushHistory();
    }
  }
  setActiveTool("select");
  requestRender();
}

// =========================================================
// Tool Switching & Inspector Sync
// =========================================================

function setActiveTool(toolId) {
  ui.tool = toolId;
  document.querySelectorAll("#sb-main-toolbar .sb-tool-btn[data-tool]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.tool === toolId));
  });
  updateCanvasCursor();
}

function updateCanvasCursor() {
  if (ui.spaceDown || ui.tool === "hand") {
    canvas.style.cursor = ui.interaction?.kind === "pan" ? "grabbing" : "grab";
  } else if (ui.tool === "select") {
    canvas.style.cursor = "default";
  } else if (ui.tool === "text") {
    canvas.style.cursor = "text";
  } else {
    canvas.style.cursor = "crosshair";
  }
}

function getSelectedElements() {
  const b = getActiveBoard();
  if (!b) return [];
  return b.elements.filter((e) => !e.isDeleted && ui.selectedIds.has(e.id));
}

function applyStylePatchToSelection(patch) {
  Object.assign(ui.style, patch);
  const sel = getSelectedElements();
  if (sel.length > 0) {
    for (const el of sel) {
      Object.assign(el, patch);
    }
    pushHistory();
    requestRender();
  }
  syncInspectorUi();
}

function syncInspectorUi() {
  const sel = getSelectedElements();
  const ref = sel[0] || ui.style;
  const actionsEl = document.getElementById("insp-selection-actions");
  if (actionsEl) actionsEl.hidden = sel.length === 0;

  document.querySelectorAll("#stroke-swatches .sb-swatch").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.color === (ref.strokeColor || ui.style.strokeColor)));
  });
  document.querySelectorAll("#fill-swatches .sb-swatch").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.color === (ref.backgroundColor || ui.style.backgroundColor)));
  });
  document.querySelectorAll("#stroke-width-seg button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(Number(btn.dataset.sw) === Number(ref.strokeWidth || ui.style.strokeWidth)));
  });
  document.querySelectorAll("#stroke-style-seg button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.ss === (ref.strokeStyle || ui.style.strokeStyle)));
  });
  document.querySelectorAll("#font-family-seg button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.ff === (ref.fontFamily || ui.style.fontFamily)));
  });
  document.querySelectorAll("#fill-style-seg button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.fs === (ref.fillStyle || ui.style.fillStyle)));
  });
}

function buildSwatches() {
  const strokeWrap = document.getElementById("stroke-swatches");
  const fillWrap = document.getElementById("fill-swatches");

  for (const hex of STROKE_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sb-swatch";
    btn.dataset.color = hex;
    btn.style.background = hex;
    btn.setAttribute("aria-label", `筆畫顏色 ${hex}`);
    btn.addEventListener("click", () => applyStylePatchToSelection({ strokeColor: hex }));
    strokeWrap.appendChild(btn);
  }

  for (const hex of FILL_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sb-swatch${hex === "transparent" ? " is-transparent" : ""}`;
    btn.dataset.color = hex;
    if (hex !== "transparent") btn.style.background = hex;
    btn.setAttribute("aria-label", hex === "transparent" ? "無填色（透明）" : `填充色 ${hex}`);
    btn.addEventListener("click", () => applyStylePatchToSelection({ backgroundColor: hex }));
    fillWrap.appendChild(btn);
  }
}

// =========================================================
// Selection Operations: Delete, Duplicate, Copy/Paste, Layering
// =========================================================

function deleteSelected() {
  const b = getActiveBoard();
  if (!b || ui.selectedIds.size === 0) return;
  b.elements = b.elements.filter((e) => !ui.selectedIds.has(e.id));
  ui.selectedIds.clear();
  pushHistory();
  syncInspectorUi();
  requestRender();
  announce("已刪除選取物件", false);
}

function duplicateSelected() {
  const b = getActiveBoard();
  const sel = getSelectedElements();
  if (!b || sel.length === 0) return;
  const groupRemap = new Map();
  const clones = [];
  ui.selectedIds.clear();

  for (const src of sel) {
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = genId(copy.type);
    copy.seed = randomSeed();
    copy.x += 22;
    copy.y += 22;
    if (copy.groupId) {
      if (!groupRemap.has(copy.groupId)) {
        groupRemap.set(copy.groupId, genId("grp"));
      }
      copy.groupId = groupRemap.get(copy.groupId);
    }
    clones.push(copy);
    ui.selectedIds.add(copy.id);
  }
  b.elements.push(...clones);
  pushHistory();
  syncInspectorUi();
  requestRender();
}

function reorderSelected(direction) {
  const b = getActiveBoard();
  if (!b || ui.selectedIds.size === 0) return;
  const rest = b.elements.filter((e) => !ui.selectedIds.has(e.id));
  const picked = b.elements.filter((e) => ui.selectedIds.has(e.id));
  b.elements = direction === "front" ? [...rest, ...picked] : [...picked, ...rest];
  pushHistory();
  requestRender();
}

// =========================================================
// Pointer Interactions on Canvas
// =========================================================

function getCanvasPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
}

function setupCanvasPointerEvents() {
  canvas.addEventListener("pointerdown", (e) => {
    if (textEditor && !textEditor.hidden) {
      commitInlineTextEditor(false);
    }
    const b = getActiveBoard();
    if (!b) return;
    const { sx, sy } = getCanvasPointerPos(e);
    const wpt = screenToWorld(sx, sy);

    // Close inspector mobile drawer on canvas draw
    inspectorEl.classList.remove("is-open");
    btnStyleToggle?.setAttribute("aria-pressed", "false");

    // Panning via Space / Hand / Middle Mouse
    if (ui.spaceDown || ui.tool === "hand" || e.button === 1) {
      canvas.setPointerCapture(e.pointerId);
      ui.interaction = {
        kind: "pan",
        pointerId: e.pointerId,
        startSx: sx,
        startSy: sy,
        origVpX: b.viewport.x,
        origVpY: b.viewport.y
      };
      updateCanvasCursor();
      return;
    }

    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);

    if (ui.tool === "eraser") {
      ui.eraserTouched = false;
      ui.interaction = { kind: "eraser", pointerId: e.pointerId };
      eraseAtPoint(wpt.x, wpt.y);
      return;
    }

    if (ui.tool === "text") {
      const textEl = createElement("text", {
        x: wpt.x,
        y: wpt.y,
        width: 140,
        height: 28,
        strokeColor: ui.style.strokeColor,
        fontFamily: ui.style.fontFamily,
        fontSize: Math.max(14, ui.style.fontSize + 2),
        text: ""
      });
      b.elements.push(textEl);
      ui.selectedIds = new Set([textEl.id]);
      syncInspectorUi();
      openInlineTextEditor(textEl, true);
      return;
    }

    if (ui.tool === "select") {
      const handleHit = hitTestSelectionHandle(wpt.x, wpt.y);
      if (handleHit) {
        const target = b.elements.find((x) => x.id === handleHit.elId);
        if (handleHit.kind === "resize") {
          ui.interaction = {
            kind: "resize",
            pointerId: e.pointerId,
            elId: target.id,
            handle: handleHit.handle,
            origBox: normalizeRect(target)
          };
        } else {
          ui.interaction = {
            kind: "drag-endpoint",
            pointerId: e.pointerId,
            elId: target.id,
            index: handleHit.index,
            origX: target.x,
            origY: target.y,
            origPts: JSON.parse(JSON.stringify(target.points))
          };
        }
        return;
      }

      const tol = 9 / (b.viewport.zoom || 1);
      let hit = null;
      for (let i = b.elements.length - 1; i >= 0; i--) {
        if (hitTestElement(b.elements[i], wpt.x, wpt.y, tol)) {
          hit = b.elements[i];
          break;
        }
      }

      if (hit) {
        const idsForHit =
          hit.groupId && !e.altKey
            ? b.elements.filter((x) => !x.isDeleted && x.groupId === hit.groupId).map((x) => x.id)
            : [hit.id];

        if (e.shiftKey) {
          if (ui.selectedIds.has(hit.id)) {
            idsForHit.forEach((id) => ui.selectedIds.delete(id));
          } else {
            idsForHit.forEach((id) => ui.selectedIds.add(id));
          }
        } else if (!ui.selectedIds.has(hit.id)) {
          ui.selectedIds = new Set(idsForHit);
        }

        const snapshot = cloneElements(b.elements.filter((x) => ui.selectedIds.has(x.id)));
        ui.interaction = {
          kind: "move",
          pointerId: e.pointerId,
          startWx: wpt.x,
          startWy: wpt.y,
          snapshot,
          moved: false
        };
        syncInspectorUi();
        requestRender();
        return;
      }

      if (!e.shiftKey) ui.selectedIds.clear();
      syncInspectorUi();
      ui.interaction = {
        kind: "marquee",
        pointerId: e.pointerId,
        sx: wpt.x,
        sy: wpt.y,
        cx: wpt.x,
        cy: wpt.y
      };
      requestRender();
      return;
    }

    // Creating a new shape / line / freedraw
    let sxWorld = wpt.x;
    let syWorld = wpt.y;
    if (ui.tool === "arrow" || ui.tool === "line") {
      const snap = findSnapAnchor(wpt.x, wpt.y);
      if (snap) {
        sxWorld = snap.x;
        syWorld = snap.y;
      }
    }

    const baseProps = {
      x: sxWorld,
      y: syWorld,
      width: 0,
      height: 0,
      strokeColor: ui.style.strokeColor,
      backgroundColor: ui.tool === "sticky" && ui.style.backgroundColor === "transparent" ? "#fff3bf" : ui.style.backgroundColor,
      fillStyle: ui.style.fillStyle,
      strokeWidth: ui.style.strokeWidth,
      strokeStyle: ui.style.strokeStyle,
      fontFamily: ui.style.fontFamily,
      fontSize: ui.style.fontSize
    };

    if (ui.tool === "arrow" || ui.tool === "line" || ui.tool === "freedraw") {
      baseProps.points = [{ x: 0, y: 0 }];
      if (ui.tool !== "freedraw") {
        baseProps.points.push({ x: 0, y: 0 });
      }
    }

    const created = createElement(ui.tool, baseProps);
    b.elements.push(created);
    ui.selectedIds = new Set([created.id]);
    ui.interaction = {
      kind: "create",
      pointerId: e.pointerId,
      elId: created.id,
      startWx: sxWorld,
      startWy: syWorld
    };
    requestRender();
  });

  canvas.addEventListener("pointermove", (e) => {
    const b = getActiveBoard();
    if (!b) return;
    const { sx, sy } = getCanvasPointerPos(e);
    const wpt = screenToWorld(sx, sy);

    if (!ui.interaction) {
      if (ui.tool === "arrow" || ui.tool === "line") {
        const snap = findSnapAnchor(wpt.x, wpt.y);
        if ((snap?.elementId || null) !== (ui.hoverSnap?.elementId || null) || snap?.x !== ui.hoverSnap?.x) {
          ui.hoverSnap = snap;
          requestRender();
        }
      } else if (ui.hoverSnap) {
        ui.hoverSnap = null;
        requestRender();
      }
      if (ui.tool === "select" && !ui.spaceDown) {
        const h = hitTestSelectionHandle(wpt.x, wpt.y);
        canvas.style.cursor = h ? h.cursor : "default";
      }
      return;
    }

    const act = ui.interaction;

    if (act.kind === "pan") {
      b.viewport.x = act.origVpX + (sx - act.startSx);
      b.viewport.y = act.origVpY + (sy - act.startSy);
      requestRender();
      return;
    }

    if (act.kind === "eraser") {
      eraseAtPoint(wpt.x, wpt.y);
      return;
    }

    if (act.kind === "move") {
      const rawDx = wpt.x - act.startWx;
      const rawDy = wpt.y - act.startWy;
      const { dx, dy, guides } = computeSnapGuides(ui.selectedIds, rawDx, rawDy, act.snapshot);
      ui.guides = guides;
      for (const orig of act.snapshot) {
        const target = b.elements.find((x) => x.id === orig.id);
        if (target) {
          target.x = orig.x + dx;
          target.y = orig.y + dy;
        }
      }
      act.moved = Math.hypot(rawDx, rawDy) > 1.5;
      requestRender();
      return;
    }

    if (act.kind === "resize") {
      const target = b.elements.find((x) => x.id === act.elId);
      if (!target) return;
      const { x, y, w, h } = act.origBox;
      let nx = x;
      let ny = y;
      let nw = w;
      let nh = h;
      const hdl = act.handle;
      if (hdl.includes("e")) nw = Math.max(16, wpt.x - x);
      if (hdl.includes("s")) nh = Math.max(16, wpt.y - y);
      if (hdl.includes("w")) {
        const right = x + w;
        nx = Math.min(right - 16, wpt.x);
        nw = right - nx;
      }
      if (hdl.includes("n")) {
        const bottom = y + h;
        ny = Math.min(bottom - 16, wpt.y);
        nh = bottom - ny;
      }
      target.x = nx;
      target.y = ny;
      target.width = nw;
      target.height = nh;
      requestRender();
      return;
    }

    if (act.kind === "drag-endpoint") {
      const target = b.elements.find((x) => x.id === act.elId);
      if (!target) return;
      const snap = findSnapAnchor(wpt.x, wpt.y, target.id);
      ui.hoverSnap = snap;
      const tx = snap ? snap.x : wpt.x;
      const ty = snap ? snap.y : wpt.y;
      if (act.index === 0) {
        const dx = tx - target.x;
        const dy = ty - target.y;
        target.x = tx;
        target.y = ty;
        for (let i = 1; i < target.points.length; i++) {
          target.points[i] = { x: target.points[i].x - dx, y: target.points[i].y - dy };
        }
        target.points[0] = { x: 0, y: 0 };
      } else {
        target.points[act.index] = { x: tx - target.x, y: ty - target.y };
      }
      requestRender();
      return;
    }

    if (act.kind === "marquee") {
      act.cx = wpt.x;
      act.cy = wpt.y;
      const rx = Math.min(act.sx, act.cx);
      const ry = Math.min(act.sy, act.cy);
      const rw = Math.abs(act.cx - act.sx);
      const rh = Math.abs(act.cy - act.sy);
      ui.selectedIds.clear();
      for (const el of b.elements) {
        if (el.isDeleted) continue;
        const eb = getElementBounds(el);
        const overlaps =
          eb.x <= rx + rw && eb.x + eb.width >= rx && eb.y <= ry + rh && eb.y + eb.height >= ry;
        if (overlaps) ui.selectedIds.add(el.id);
      }
      requestRender();
      return;
    }

    if (act.kind === "create") {
      const target = b.elements.find((x) => x.id === act.elId);
      if (!target) return;
      if (target.type === "freedraw") {
        const last = target.points[target.points.length - 1];
        const rx = wpt.x - target.x;
        const ry = wpt.y - target.y;
        if (!last || Math.hypot(rx - last.x, ry - last.y) >= 2.2) {
          target.points.push({ x: rx, y: ry });
        }
      } else if (target.type === "arrow" || target.type === "line") {
        const snap = findSnapAnchor(wpt.x, wpt.y, target.id);
        ui.hoverSnap = snap;
        const ex = snap ? snap.x : wpt.x;
        const ey = snap ? snap.y : wpt.y;
        target.points[1] = { x: ex - target.x, y: ey - target.y };
        target.width = Math.abs(ex - target.x);
        target.height = Math.abs(ey - target.y);
      } else {
        let w = wpt.x - act.startWx;
        let h = wpt.y - act.startWy;
        if (e.shiftKey) {
          const side = Math.max(Math.abs(w), Math.abs(h));
          w = (w >= 0 ? 1 : -1) * side;
          h = (h >= 0 ? 1 : -1) * side;
        }
        target.x = w >= 0 ? act.startWx : act.startWx + w;
        target.y = h >= 0 ? act.startWy : act.startWy + h;
        target.width = Math.abs(w);
        target.height = Math.abs(h);
      }
      requestRender();
    }
  });

  const finishPointer = (e) => {
    const b = getActiveBoard();
    const act = ui.interaction;
    if (!act || !b) return;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    ui.interaction = null;
    ui.guides = [];
    ui.hoverSnap = null;

    if (act.kind === "pan") {
      scheduleSave();
      updateCanvasCursor();
      return;
    }

    if (act.kind === "eraser") {
      if (ui.eraserTouched) pushHistory();
      ui.eraserTouched = false;
      requestRender();
      return;
    }

    if (act.kind === "move") {
      if (act.moved) pushHistory();
      requestRender();
      return;
    }

    if (act.kind === "resize" || act.kind === "drag-endpoint") {
      pushHistory();
      requestRender();
      return;
    }

    if (act.kind === "marquee") {
      syncInspectorUi();
      requestRender();
      return;
    }

    if (act.kind === "create") {
      const target = b.elements.find((x) => x.id === act.elId);
      if (target) {
        if (target.type === "freedraw") {
          // Normalize points relative to bounding min
          const pts = target.points || [];
          if (pts.length < 2) {
            b.elements = b.elements.filter((x) => x.id !== target.id);
            ui.selectedIds.clear();
          } else {
            const minX = Math.min(...pts.map((p) => p.x));
            const minY = Math.min(...pts.map((p) => p.y));
            const maxX = Math.max(...pts.map((p) => p.x));
            const maxY = Math.max(...pts.map((p) => p.y));
            target.x += minX;
            target.y += minY;
            target.points = pts.map((p) => ({ x: p.x - minX, y: p.y - minY }));
            target.width = maxX - minX;
            target.height = maxY - minY;
            pushHistory();
          }
          // Keep freedraw active for continuous handwriting
          requestRender();
          return;
        }

        if (target.type === "arrow" || target.type === "line") {
          const p1 = target.points?.[1] || { x: 0, y: 0 };
          if (Math.hypot(p1.x, p1.y) < 6) {
            target.points[1] = { x: 110, y: 0 };
            target.width = 110;
          }
        } else if (target.width < 10 && target.height < 10) {
          // Click-without-drag spawns pleasant default card size
          target.width = target.type === "sticky" ? 170 : 120;
          target.height = target.type === "sticky" ? 120 : 72;
          target.x -= target.width / 2;
          target.y -= target.height / 2;
        }
        pushHistory();
        setActiveTool("select");
        syncInspectorUi();
        requestRender();
      }
    }
  };

  canvas.addEventListener("pointerup", finishPointer);
  canvas.addEventListener("pointercancel", finishPointer);

  // Double-click to edit inner shape label or create text
  canvas.addEventListener("dblclick", (e) => {
    const b = getActiveBoard();
    if (!b) return;
    const { sx, sy } = getCanvasPointerPos(e);
    const wpt = screenToWorld(sx, sy);
    const tol = 8 / (b.viewport.zoom || 1);

    let hit = null;
    for (let i = b.elements.length - 1; i >= 0; i--) {
      if (hitTestElement(b.elements[i], wpt.x, wpt.y, tol)) {
        hit = b.elements[i];
        break;
      }
    }

    if (hit && ["rect", "diamond", "ellipse", "sticky", "text", "arrow"].includes(hit.type)) {
      ui.selectedIds = new Set([hit.id]);
      syncInspectorUi();
      openInlineTextEditor(hit, false);
    } else if (!hit) {
      const textEl = createElement("text", {
        x: wpt.x,
        y: wpt.y,
        width: 140,
        height: 28,
        strokeColor: ui.style.strokeColor,
        fontFamily: ui.style.fontFamily,
        fontSize: Math.max(14, ui.style.fontSize + 2),
        text: ""
      });
      b.elements.push(textEl);
      ui.selectedIds = new Set([textEl.id]);
      openInlineTextEditor(textEl, true);
    }
  });

  // Wheel Zoom (Ctrl/Cmd) & Pan
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const b = getActiveBoard();
      if (!b) return;
      if (e.ctrlKey || e.metaKey) {
        const { sx, sy } = getCanvasPointerPos(e);
        const factor = e.deltaY < 0 ? 1.09 : 0.91;
        zoomByFactor(factor, sx, sy);
      } else {
        b.viewport.x -= e.shiftKey ? e.deltaY : e.deltaX;
        b.viewport.y -= e.shiftKey ? 0 : e.deltaY;
        scheduleSave();
        requestRender();
      }
    },
    { passive: false }
  );
}

function eraseAtPoint(wx, wy) {
  const b = getActiveBoard();
  if (!b) return;
  const tol = 10 / (b.viewport.zoom || 1);
  for (let i = b.elements.length - 1; i >= 0; i--) {
    const el = b.elements[i];
    if (!el.isDeleted && hitTestElement(el, wx, wy, tol)) {
      b.elements.splice(i, 1);
      ui.selectedIds.delete(el.id);
      ui.eraserTouched = true;
      requestRender();
    }
  }
}

// =========================================================
// Algorithm Presets, Board Manager & Dialog Fallbacks
// =========================================================

function insertElementsAtViewportCenter(elements) {
  const b = getActiveBoard();
  if (!b || !elements?.length) return;
  const rect = canvas.getBoundingClientRect();
  const centerWorld = screenToWorld(rect.width / 2, rect.height / 2);
  const box = measureElementsBoundingBox(elements);
  const dx = centerWorld.x - (box.x + box.width / 2);
  const dy = centerWorld.y - (box.y + box.height / 2);

  ui.selectedIds.clear();
  for (const el of elements) {
    moveElementBy(el, dx, dy);
    b.elements.push(el);
    ui.selectedIds.add(el.id);
  }
  pushHistory();
  setActiveTool("select");
  syncInspectorUi();
  requestRender();
}

function renderAlgoDialog() {
  const list = document.getElementById("algo-preset-list");
  list.textContent = "";
  for (const preset of ALGO_PRESETS) {
    const card = document.createElement("div");
    card.className = "sb-algo-card";

    const head = document.createElement("div");
    head.className = "sb-algo-card-head";
    const title = document.createElement("span");
    title.className = "sb-algo-card-title";
    title.textContent = preset.title;
    const sub = document.createElement("span");
    sub.className = "sb-algo-card-sub";
    sub.textContent = preset.subtitle;
    head.append(title, sub);

    const row = document.createElement("div");
    row.className = "sb-algo-row";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "sb-input";
    input.value = preset.defaultInput;
    input.setAttribute("aria-label", `${preset.title} 參數輸入`);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sb-pill-btn sb-primary-btn";
    btn.textContent = "插入畫布";
    btn.addEventListener("click", () => {
      const built = preset.build(0, 0, input.value);
      insertElementsAtViewportCenter(built);
      dlgAlgo.close();
      announce(`已插入：${preset.title}`);
    });

    row.append(input, btn);
    card.append(head, row);
    list.appendChild(card);
  }
}

function renderBoardsDialog() {
  const list = document.getElementById("board-list");
  list.textContent = "";
  if (!ui.state) return;

  for (const board of ui.state.boards) {
    const row = document.createElement("div");
    row.className = `sb-board-item${board.id === ui.state.activeBoardId ? " is-active" : ""}`;

    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "sb-board-item-main";
    const title = document.createElement("div");
    title.className = "sb-board-item-title";
    title.textContent = board.name;
    const meta = document.createElement("div");
    meta.className = "sb-board-item-meta";
    meta.textContent = `${board.elements.length} 個物件 · 更新於 ${new Date(board.updatedAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    mainBtn.append(title, meta);
    mainBtn.addEventListener("click", () => {
      switchBoard(board.id);
      dlgBoards.close();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "sb-mini-btn is-danger";
    delBtn.textContent = "刪除";
    delBtn.disabled = ui.state.boards.length <= 1;
    delBtn.addEventListener("click", async () => {
      if (ui.state.boards.length <= 1) return;
      ui.state.boards = ui.state.boards.filter((x) => x.id !== board.id);
      if (ui.state.activeBoardId === board.id) {
        switchBoard(ui.state.boards[0].id);
      } else {
        await savePersistedState(ui.state);
      }
      renderBoardsDialog();
    });

    row.append(mainBtn, delBtn);
    list.appendChild(row);
  }
}

function switchBoard(boardId) {
  ui.state.activeBoardId = boardId;
  ui.selectedIds.clear();
  const b = getActiveBoard();
  ensureBoardCentered(b);
  activeBoardNameEl.textContent = b?.name || "未命名畫布";
  resetHistoryForActiveBoard();
  syncZoomReadout();
  syncInspectorUi();
  scheduleSave();
  requestRender();
}

function attachDialogFallbacks() {
  for (const dlg of [dlgAlgo, dlgBoards, dlgShortcuts]) {
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dlg.addEventListener("click", (event) => {
        if (event.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dlg.close();
      });
    }
  }
  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeDialog)?.close();
    });
  });
}

// =========================================================
// Clipboard Copy PNG & File Exports
// =========================================================

async function copyCanvasPng() {
  const b = getActiveBoard();
  if (!b) return;
  try {
    const blob = await exportBoardToPngBlob(b.elements, {
      theme: resolveEffectiveTheme(),
      transparent: false,
      scale: 2,
      imageCache
    });
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      throw new Error("此環境不支援圖片剪貼簿寫入");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    announce("已複製 PNG 圖片，可直接到知途 / Notion 按 Ctrl+V 貼上");
  } catch (err) {
    announce(err?.message || "複製失敗，請改用右上選單下載 PNG");
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function handleMenuAction(action) {
  const b = getActiveBoard();
  if (!b) return;
  const safeName = (b.name || "sketchboard").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
  const theme = resolveEffectiveTheme();

  if (action === "export-png" || action === "export-png-transparent") {
    try {
      const blob = await exportBoardToPngBlob(b.elements, {
        theme,
        transparent: action === "export-png-transparent",
        scale: 2,
        imageCache
      });
      triggerDownload(blob, `${safeName}.png`);
      announce("已下載高解析度 PNG");
    } catch (err) {
      announce(err?.message || "目前畫布沒有物件");
    }
  } else if (action === "export-svg") {
    if (b.elements.length === 0) {
      announce("目前畫布沒有物件");
      return;
    }
    const svg = exportBoardToSvg(b.elements, { theme });
    triggerDownload(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${safeName}.svg`);
    announce("已下載 SVG 向量圖");
  } else if (action === "export-json") {
    const json = serializeToExcalidrawJson(b, theme);
    triggerDownload(new Blob([json], { type: "application/json" }), `${safeName}.excalidraw`);
    announce("已匯出 .excalidraw 檔案");
  } else if (action === "import-json") {
    fileImportInput.click();
  } else if (action === "toggle-grid") {
    ui.state.showGrid = ui.state.showGrid === false;
    applyThemeAttributes();
    scheduleSave();
    requestRender();
  } else if (action === "cycle-theme") {
    const order = ["system", "light", "dark"];
    const cur = ui.state.theme || "system";
    ui.state.theme = order[(order.indexOf(cur) + 1) % order.length];
    applyThemeAttributes();
    scheduleSave();
    requestRender();
  } else if (action === "open-shortcuts") {
    dlgShortcuts.showModal();
  } else if (action === "clear-board") {
    if (b.elements.length === 0 || window.confirm("確定要清空目前畫布的所有物件嗎？（可按 Ctrl+Z 復原）")) {
      b.elements = [];
      ui.selectedIds.clear();
      pushHistory();
      syncInspectorUi();
      requestRender();
      announce("已清空畫布");
    }
  }
}

// =========================================================
// Accessibility Toolbars (focusgroup fallback) & Popover Positioning
// =========================================================

function installRovingTabindexFallback(bar) {
  if ("focusGroup" in HTMLElement.prototype || !bar) return;
  const items = Array.from(bar.querySelectorAll("button"));
  if (items.length === 0) return;

  items.forEach((btn, idx) => {
    btn.tabIndex = idx === 0 ? 0 : -1;
  });

  bar.addEventListener("focusin", ({ target }) => {
    if (items.includes(target)) {
      items.forEach((btn) => {
        btn.tabIndex = btn === target ? 0 : -1;
      });
    }
  });

  bar.addEventListener("keydown", (e) => {
    const vertical = bar.getAttribute("aria-orientation") === "vertical";
    const rtl = getComputedStyle(bar).direction === "rtl";
    const steps = vertical
      ? { ArrowDown: 1, ArrowUp: -1 }
      : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };

    let nextIdx = -1;
    const curIdx = items.indexOf(document.activeElement);
    if (curIdx === -1) return;

    if (steps[e.key] !== undefined) {
      nextIdx = (curIdx + steps[e.key] + items.length) % items.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = items.length - 1;
    }

    if (nextIdx >= 0) {
      e.preventDefault();
      items[nextIdx].focus();
    }
  });
}

function setupMenusAndControls() {
  buildSwatches();
  attachDialogFallbacks();

  installRovingTabindexFallback(document.getElementById("sb-main-toolbar"));
  installRovingTabindexFallback(document.querySelector(".sb-bottom-left"));

  // Popover fallback positioning & aria-expanded sync
  exportPopover.addEventListener("toggle", (e) => {
    btnExportOpen.setAttribute("aria-expanded", String(e.newState === "open"));
    if (e.newState !== "open" || CSS.supports("position-area", "block-end")) return;
    const t = btnExportOpen.getBoundingClientRect();
    const m = exportPopover.getBoundingClientRect();
    const below = t.bottom + 6 + m.height <= window.innerHeight;
    exportPopover.style.top = `${Math.round(below ? t.bottom + 6 : t.top - m.height - 6)}px`;
    exportPopover.style.left = `${Math.max(8, Math.min(t.right - m.width, window.innerWidth - m.width - 8))}px`;
  });

  exportPopover.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.action;
      if (act !== "cycle-theme" && act !== "toggle-grid") {
        exportPopover.hidePopover?.();
      }
      handleMenuAction(act);
    });
  });

  btnAlgoMenu.addEventListener("click", () => {
    renderAlgoDialog();
    dlgAlgo.showModal();
  });

  btnBoards.addEventListener("click", () => {
    renderBoardsDialog();
    dlgBoards.showModal();
  });

  document.getElementById("form-new-board").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = document.getElementById("input-new-board");
    const name = inp.value.trim() || `未命名畫布 ${ui.state.boards.length + 1}`;
    inp.value = "";
    const newBoard = {
      id: genId("board"),
      name,
      updatedAt: Date.now(),
      viewport: { x: 0, y: 0, zoom: 1 },
      elements: []
    };
    ui.state.boards.unshift(newBoard);
    switchBoard(newBoard.id);
    await savePersistedState(ui.state);
    dlgBoards.close();
    announce(`已建立畫布：${name}`);
  });

  btnCopyPng.addEventListener("click", copyCanvasPng);

  btnStyleToggle.addEventListener("click", () => {
    const open = inspectorEl.classList.toggle("is-open");
    btnStyleToggle.setAttribute("aria-pressed", String(open));
  });

  btnExpandTab.addEventListener("click", async () => {
    await savePersistedState(ui.state);
    if (typeof chrome !== "undefined" && chrome.tabs?.create && chrome.runtime?.getURL) {
      await chrome.tabs.create({ url: chrome.runtime.getURL("board/board.html?full=1") });
    } else {
      window.open(`${window.location.pathname}?full=1`, "_blank");
    }
  });

  fileImportInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const txt = await file.text();
      const imported = parseExcalidrawJson(txt);
      const b = getActiveBoard();
      if (!b) return;
      b.elements.push(...imported);
      pushHistory();
      zoomToFitContent();
      announce(`已匯入 ${imported.length} 個物件`);
    } catch (err) {
      announce(err?.message || "匯入失敗");
    }
  });

  // Main toolbar tools
  document.querySelectorAll("#sb-main-toolbar .sb-tool-btn[data-tool]").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
  });

  // Style segmented buttons
  document.querySelectorAll("#stroke-width-seg button").forEach((b) =>
    b.addEventListener("click", () => applyStylePatchToSelection({ strokeWidth: Number(b.dataset.sw) }))
  );
  document.querySelectorAll("#stroke-style-seg button").forEach((b) =>
    b.addEventListener("click", () => applyStylePatchToSelection({ strokeStyle: b.dataset.ss }))
  );
  document.querySelectorAll("#font-family-seg button").forEach((b) =>
    b.addEventListener("click", () => applyStylePatchToSelection({ fontFamily: b.dataset.ff }))
  );
  document.querySelectorAll("#fill-style-seg button").forEach((b) =>
    b.addEventListener("click", () => applyStylePatchToSelection({ fillStyle: b.dataset.fs }))
  );

  // Selection action buttons
  document.querySelectorAll("#insp-selection-actions [data-sel-act]").forEach((b) =>
    b.addEventListener("click", () => {
      const act = b.dataset.selAct;
      if (act === "front") reorderSelected("front");
      else if (act === "back") reorderSelected("back");
      else if (act === "duplicate") duplicateSelected();
      else if (act === "delete") deleteSelected();
    })
  );

  // Undo / Redo & Zoom bar
  btnUndo.addEventListener("click", undo);
  btnRedo.addEventListener("click", redo);
  btnZoomOut.addEventListener("click", () => zoomByFactor(0.85));
  btnZoomIn.addEventListener("click", () => zoomByFactor(1.18));
  btnZoomFit.addEventListener("click", () => zoomToFitContent());
  btnZoomReset.addEventListener("click", () => {
    const b = getActiveBoard();
    if (!b) return;
    b.viewport.zoom = 1;
    syncZoomReadout();
    scheduleSave();
    requestRender();
  });

  // Text editor blur/keys
  textEditor.addEventListener("blur", () => commitInlineTextEditor(false));
  textEditor.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      commitInlineTextEditor(true);
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey || (ui.editingTarget?.isLabelHost && ui.editingTarget?.element?.type !== "sticky"))) {
      e.preventDefault();
      commitInlineTextEditor(false);
    }
  });
}

// =========================================================
// Global Keyboard Shortcuts & Clipboard Paste (Image / Elements)
// =========================================================

function setupKeyboardAndClipboard() {
  window.addEventListener("keydown", (e) => {
    const activeEl = document.activeElement;
    const editingInput =
      activeEl === textEditor ||
      activeEl?.tagName === "INPUT" ||
      activeEl?.tagName === "TEXTAREA";

    if (editingInput) return;
    if (dlgAlgo.open || dlgBoards.open || dlgShortcuts.open) return;

    const isMod = e.ctrlKey || e.metaKey;

    if (e.code === "Space" && !ui.spaceDown) {
      e.preventDefault();
      ui.spaceDown = true;
      updateCanvasCursor();
      return;
    }

    if (isMod && e.shiftKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      copyCanvasPng();
      return;
    }
    if (isMod && e.key.toLowerCase() === "c") {
      const sel = getSelectedElements();
      if (sel.length > 0) {
        e.preventDefault();
        ui.clipboard = cloneElements(sel);
        announce(`已複製 ${sel.length} 個物件`, false);
      }
      return;
    }
    if (isMod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (isMod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if (isMod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      duplicateSelected();
      return;
    }
    if (isMod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      const b = getActiveBoard();
      if (b) {
        ui.selectedIds = new Set(b.elements.filter((x) => !x.isDeleted).map((x) => x.id));
        syncInspectorUi();
        requestRender();
      }
      return;
    }
    if (isMod && e.key === "'") {
      e.preventDefault();
      handleMenuAction("toggle-grid");
      return;
    }
    if (e.shiftKey && e.key === "!") {
      e.preventDefault();
      zoomToFitContent();
      return;
    }

    if (e.key === "Delete" || e.key === "Backspace") {
      if (ui.selectedIds.size > 0) {
        e.preventDefault();
        deleteSelected();
      }
      return;
    }

    if (e.key === "Escape") {
      ui.selectedIds.clear();
      setActiveTool("select");
      syncInspectorUi();
      requestRender();
      return;
    }

    if (!isMod && !e.altKey) {
      const keyToolMap = {
        h: "hand",
        "0": "hand",
        v: "select",
        "1": "select",
        r: "rect",
        "2": "rect",
        d: "diamond",
        "3": "diamond",
        o: "ellipse",
        "4": "ellipse",
        a: "arrow",
        "5": "arrow",
        l: "line",
        "6": "line",
        p: "freedraw",
        "7": "freedraw",
        t: "text",
        "8": "text",
        n: "sticky",
        "9": "sticky",
        e: "eraser"
      };
      const k = e.key.toLowerCase();
      if (keyToolMap[k]) {
        setActiveTool(keyToolMap[k]);
      } else if (k === "i") {
        renderAlgoDialog();
        dlgAlgo.showModal();
      } else if (e.key === "?") {
        dlgShortcuts.showModal();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && ui.spaceDown) {
      ui.spaceDown = false;
      updateCanvasCursor();
    }
  });

  window.addEventListener("paste", async (e) => {
    const activeEl = document.activeElement;
    if (activeEl === textEditor || activeEl?.tagName === "INPUT") return;

    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith("image/"));
    if (imgItem) {
      e.preventDefault();
      const blob = imgItem.getAsFile();
      if (!blob) return;
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const el = createElement("image", {
          width: Math.round(img.width * scale),
          height: Math.round(img.height * scale),
          dataUrl: String(dataUrl)
        });
        insertElementsAtViewportCenter([el]);
        announce("已貼上圖片至畫布");
      };
      img.src = String(dataUrl);
      return;
    }

    if (ui.clipboard.length > 0) {
      e.preventDefault();
      const b = getActiveBoard();
      if (!b) return;
      ui.selectedIds.clear();
      for (const item of ui.clipboard) {
        const copy = JSON.parse(JSON.stringify(item));
        copy.id = genId(copy.type);
        copy.seed = randomSeed();
        copy.x += 24;
        copy.y += 24;
        b.elements.push(copy);
        ui.selectedIds.add(copy.id);
      }
      pushHistory();
      syncInspectorUi();
      requestRender();
    }
  });
}

// =========================================================
// Bootstrap
// =========================================================

async function bootstrap() {
  ui.state = await loadPersistedState();
  applyThemeAttributes();

  mediaDarkQuery.addEventListener("change", () => {
    if ((ui.state?.theme || "system") === "system") {
      applyThemeAttributes();
      requestRender();
    }
  });

  // Hide "Expand to full tab" when already running inside a full tab
  const params = new URLSearchParams(window.location.search);
  let inFullTab = params.get("full") === "1";
  if (!inFullTab && typeof chrome !== "undefined" && chrome.tabs?.getCurrent) {
    const currentTab = await chrome.tabs.getCurrent();
    inFullTab = Boolean(currentTab);
  }
  if (inFullTab && btnExpandTab) {
    btnExpandTab.hidden = true;
  }

  setupMenusAndControls();
  setupCanvasPointerEvents();
  setupKeyboardAndClipboard();

  const b = getActiveBoard();
  ensureBoardCentered(b);
  activeBoardNameEl.textContent = b?.name || "未命名畫布";
  resetHistoryForActiveBoard();
  syncZoomReadout();
  syncInspectorUi();

  const ro = new ResizeObserver(() => requestRender());
  ro.observe(appEl);

  if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local" || !changes.sketchboard_state_v1?.newValue) return;
      // Avoid overwriting during active drawing
      if (ui.interaction) return;
      const incoming = changes.sketchboard_state_v1.newValue;
      const incomingBoard = incoming.boards?.find((x) => x.id === ui.state.activeBoardId);
      const localBoard = getActiveBoard();
      if (incomingBoard && localBoard && incomingBoard.updatedAt > (localBoard.updatedAt || 0)) {
        ui.state = incoming;
        applyThemeAttributes();
        activeBoardNameEl.textContent = getActiveBoard()?.name || "未命名畫布";
        requestRender();
      }
    });
  }

  requestRender();
  requestAnimationFrame(renderFrame);
}

bootstrap();
