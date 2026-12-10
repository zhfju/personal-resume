// Persistence, Multi-Board Manager & Excalidraw v2 JSON Import/Export

import { buildArrayWithPointers, buildHashMap, createElement, genId } from "./algo-presets.js";

const STORAGE_KEY = "sketchboard_state_v1";

function hasChromeStorage() {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
}

function createSampleTwoSumElements() {
  return [
    createElement("sticky", {
      x: -245,
      y: -155,
      width: 228,
      height: 118,
      backgroundColor: "#fff3bf",
      strokeColor: "#1e1e1e",
      label: "Two Sum (#1) 推演\ntarget = 9\n邊掃瞄邊查補數\ntarget - nums[i]",
      fontSize: 14
    }),
    ...buildArrayWithPointers(130, -80, "2, 7, 11, 15"),
    ...buildHashMap(130, 125, "2:0, 7:1")
  ];
}

export function createDefaultState() {
  const b1Id = genId("board");
  const b2Id = genId("board");
  const now = Date.now();
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const openSampleFirst = params?.get("board") === "sample";
  return {
    theme: openSampleFirst ? "dark" : "system", // "light" | "dark" | "system"
    showGrid: true,
    activeBoardId: openSampleFirst ? b2Id : b1Id,
    boards: [
      {
        id: b1Id,
        name: "未命名畫布 1",
        updatedAt: now,
        viewport: { x: 0, y: 0, zoom: 1 },
        elements: []
      },
      {
        id: b2Id,
        name: "範例：Two Sum 推演",
        updatedAt: now - 60000,
        viewport: { x: 0, y: 0, zoom: 0.9 },
        elements: createSampleTwoSumElements()
      }
    ]
  };
}

export async function loadPersistedState() {
  try {
    let raw = null;
    if (hasChromeStorage()) {
      const res = await chrome.storage.local.get(STORAGE_KEY);
      raw = res?.[STORAGE_KEY] || null;
    } else {
      const str = localStorage.getItem(STORAGE_KEY);
      raw = str ? JSON.parse(str) : null;
    }
    if (raw && Array.isArray(raw.boards) && raw.boards.length > 0) {
      return raw;
    }
  } catch (err) {
    console.warn("[SketchBoard] Failed to load persisted state:", err);
  }
  return createDefaultState();
}

export async function savePersistedState(state) {
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [STORAGE_KEY]: state });
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch (err) {
    console.warn("[SketchBoard] Failed to save persisted state:", err);
  }
}

export function serializeToExcalidrawJson(board, theme = "light") {
  const elements = (board?.elements || [])
    .filter((el) => !el.isDeleted)
    .map((el) => ({
      id: el.id,
      type: el.type === "rect" ? "rectangle" : el.type === "sticky" ? "rectangle" : el.type,
      x: Math.round(el.x * 100) / 100,
      y: Math.round(el.y * 100) / 100,
      width: Math.round((el.width || 0) * 100) / 100,
      height: Math.round((el.height || 0) * 100) / 100,
      angle: el.angle || 0,
      strokeColor: el.strokeColor || "#1e1e1e",
      backgroundColor: el.backgroundColor || "transparent",
      fillStyle: el.fillStyle || "hachure",
      strokeWidth: el.strokeWidth || 2,
      strokeStyle: el.strokeStyle || "solid",
      roughness: typeof el.roughness === "number" ? el.roughness : 1,
      opacity: typeof el.opacity === "number" ? el.opacity : 100,
      seed: el.seed || 1,
      points: el.points ? el.points.map((p) => [p.x, p.y]) : undefined,
      text: el.type === "text" ? el.text : el.label || undefined,
      fontSize: el.fontSize || 16,
      fontFamily: el.fontFamily === "mono" ? 3 : el.fontFamily === "sans" ? 2 : 1,
      groupIds: el.groupId ? [el.groupId] : [],
      sbMeta: el.type === "sticky" || el.type === "image" ? { sbType: el.type, dataUrl: el.dataUrl } : undefined,
      isDeleted: false
    }));

  return JSON.stringify(
    {
      type: "excalidraw",
      version: 2,
      source: "SketchBoard Chrome Extension",
      elements,
      appState: {
        viewBackgroundColor: theme === "dark" ? "#121318" : "#ffffff"
      }
    },
    null,
    2
  );
}

export function parseExcalidrawJson(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  const rawList = Array.isArray(parsed?.elements) ? parsed.elements : Array.isArray(parsed) ? parsed : null;
  if (!rawList) {
    throw new Error("無效的 .excalidraw 檔案格式");
  }

  return rawList
    .filter((item) => item && !item.isDeleted)
    .map((item) => {
      let type = item.sbMeta?.sbType || item.type;
      if (type === "rectangle") type = "rect";
      const pts = Array.isArray(item.points)
        ? item.points.map((p) => (Array.isArray(p) ? { x: Number(p[0]) || 0, y: Number(p[1]) || 0 } : { x: Number(p.x) || 0, y: Number(p.y) || 0 }))
        : undefined;
      const fontFamily =
        item.fontFamily === 3 || item.fontFamily === "mono"
          ? "mono"
          : item.fontFamily === 2 || item.fontFamily === "sans"
            ? "sans"
            : "hand";

      return createElement(type, {
        id: item.id || genId(type),
        x: Number(item.x) || 0,
        y: Number(item.y) || 0,
        width: Number(item.width) || 100,
        height: Number(item.height) || 60,
        angle: Number(item.angle) || 0,
        strokeColor: item.strokeColor || "#1e1e1e",
        backgroundColor: item.backgroundColor || "transparent",
        fillStyle: item.fillStyle || "hachure",
        strokeWidth: Number(item.strokeWidth) || 2,
        strokeStyle: item.strokeStyle || "solid",
        roughness: typeof item.roughness === "number" ? item.roughness : 1.15,
        roundness: item.roundness ? 8 : type === "rect" ? 8 : 0,
        opacity: typeof item.opacity === "number" ? item.opacity : 100,
        fontFamily,
        fontSize: Number(item.fontSize) || 16,
        text: type === "text" ? item.text || "" : undefined,
        label: type !== "text" ? item.label || item.text || "" : "",
        points: pts,
        dataUrl: item.sbMeta?.dataUrl || item.dataUrl,
        seed: Number(item.seed) || undefined,
        groupId: Array.isArray(item.groupIds) && item.groupIds[0] ? item.groupIds[0] : item.groupId || null
      });
    });
}
