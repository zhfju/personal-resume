// CS & Algorithm Diagram Presets for SketchBoard (Excalidraw-compatible elements)

let uidCounter = 1;

export function genId(prefix = "el") {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function randomSeed() {
  return Math.floor(Math.random() * 2147483646) + 1;
}

export function createElement(type, props = {}) {
  return {
    id: genId(type),
    type,
    x: 0,
    y: 0,
    width: 100,
    height: 60,
    angle: 0,
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "hachure",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 1.15,
    roundness: type === "rect" ? 8 : 0,
    opacity: 100,
    fontFamily: "hand",
    fontSize: 16,
    label: "",
    seed: randomSeed(),
    groupId: null,
    isDeleted: false,
    ...props
  };
}

function parseList(input, fallback) {
  const raw = String(input || "")
    .split(/[\s,，]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return raw.length > 0 ? raw : fallback;
}

export function buildArrayWithPointers(cx, cy, inputStr = "2, 7, 11, 15") {
  const items = parseList(inputStr, ["2", "7", "11", "15"]).slice(0, 12);
  const cellW = 58;
  const cellH = 52;
  const totalW = items.length * cellW;
  const startX = Math.round(cx - totalW / 2);
  const startY = Math.round(cy - cellH / 2);
  const gid = genId("grp");
  const els = [];

  for (let i = 0; i < items.length; i++) {
    const x = startX + i * cellW;
    els.push(
      createElement("rect", {
        x,
        y: startY,
        width: cellW,
        height: cellH,
        backgroundColor: "#e0f2fe",
        fillStyle: "solid",
        roundness: 4,
        fontFamily: "mono",
        fontSize: 17,
        label: items[i],
        groupId: gid
      }),
      createElement("text", {
        x: x + cellW / 2 - 8,
        y: startY + cellH + 8,
        width: 24,
        height: 20,
        strokeColor: "#64748b",
        fontFamily: "mono",
        fontSize: 13,
        text: String(i),
        groupId: gid
      })
    );
  }

  // Left pointer (L) & Right pointer (R) — intentionally ungrouped from array so user can drag pointers easily
  const leftX = startX + cellW / 2;
  const rightX = startX + (items.length - 1) * cellW + cellW / 2;
  const topY = startY - 46;

  els.push(
    createElement("text", {
      x: leftX - 10,
      y: topY - 24,
      width: 24,
      height: 22,
      strokeColor: "#059669",
      fontFamily: "mono",
      fontSize: 16,
      text: "L"
    }),
    createElement("arrow", {
      x: leftX,
      y: topY,
      width: 0,
      height: 38,
      strokeColor: "#059669",
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 38 }
      ]
    })
  );

  if (items.length > 1) {
    els.push(
      createElement("text", {
        x: rightX - 10,
        y: topY - 24,
        width: 24,
        height: 22,
        strokeColor: "#e11d48",
        fontFamily: "mono",
        fontSize: 16,
        text: "R"
      }),
      createElement("arrow", {
        x: rightX,
        y: topY,
        width: 0,
        height: 38,
        strokeColor: "#e11d48",
        points: [
          { x: 0, y: 0 },
          { x: 0, y: 38 }
        ]
      })
    );
  }

  return els;
}

export function buildLinkedList(cx, cy, inputStr = "1, 2, 3, 4") {
  const items = parseList(inputStr, ["1", "2", "3", "4"]).slice(0, 7);
  const nodeW = 66;
  const nodeH = 44;
  const gap = 36;
  const totalW = items.length * (nodeW + gap) + 46;
  const startX = Math.round(cx - totalW / 2);
  const startY = Math.round(cy - nodeH / 2);
  const els = [];

  // head label + arrow
  els.push(
    createElement("text", {
      x: startX + 10,
      y: startY - 56,
      width: 48,
      height: 22,
      strokeColor: "#2563eb",
      fontFamily: "mono",
      fontSize: 14,
      text: "head"
    }),
    createElement("arrow", {
      x: startX + nodeW / 2,
      y: startY - 32,
      width: 0,
      height: 26,
      strokeColor: "#2563eb",
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 26 }
      ]
    })
  );

  for (let i = 0; i < items.length; i++) {
    const nx = startX + i * (nodeW + gap);
    els.push(
      createElement("rect", {
        x: nx,
        y: startY,
        width: nodeW,
        height: nodeH,
        backgroundColor: "#ede9fe",
        fillStyle: "solid",
        roundness: 10,
        fontFamily: "mono",
        fontSize: 16,
        label: items[i]
      }),
      createElement("arrow", {
        x: nx + nodeW + 3,
        y: startY + nodeH / 2,
        width: gap - 6,
        height: 0,
        points: [
          { x: 0, y: 0 },
          { x: gap - 6, y: 0 }
        ]
      })
    );
  }

  const nullX = startX + items.length * (nodeW + gap);
  els.push(
    createElement("text", {
      x: nullX,
      y: startY + nodeH / 2 - 11,
      width: 46,
      height: 24,
      strokeColor: "#64748b",
      fontFamily: "mono",
      fontSize: 15,
      text: "null"
    })
  );
  return els;
}

export function buildBinaryTree(cx, cy, inputStr = "1, 2, 3, 4, 5, 6, 7") {
  const tokens = parseList(inputStr, ["1", "2", "3", "4", "5", "6", "7"]).slice(0, 15);
  const totalNodes = tokens.length;
  const maxDepth = Math.max(1, Math.floor(Math.log2(totalNodes)) + 1);
  const nodeR = 23;
  const levelH = 78;
  const totalH = (maxDepth - 1) * levelH;
  const topY = Math.round(cy - totalH / 2);
  const positions = new Map();
  const els = [];

  for (let i = 0; i < totalNodes; i++) {
    const val = tokens[i];
    if (val === "null" || val === "#") continue;
    const level = Math.floor(Math.log2(i + 1));
    const idxInLevel = i - (Math.pow(2, level) - 1);
    const nodesInLevel = Math.pow(2, level);
    const span = Math.pow(2, maxDepth - level - 1) * 60;
    const x = cx + (idxInLevel - (nodesInLevel - 1) / 2) * span;
    const y = topY + level * levelH;
    positions.set(i, { x, y });
  }

  // Draw parent->child edges first so nodes render cleanly on top
  for (const [i, pos] of positions.entries()) {
    if (i === 0) continue;
    const parentIdx = Math.floor((i - 1) / 2);
    const parentPos = positions.get(parentIdx);
    if (!parentPos) continue;
    const dx = pos.x - parentPos.x;
    const dy = pos.y - parentPos.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = parentPos.x + ux * (nodeR + 2);
    const sy = parentPos.y + uy * (nodeR + 2);
    const ex = pos.x - ux * (nodeR + 2);
    const ey = pos.y - uy * (nodeR + 2);
    els.push(
      createElement("arrow", {
        x: sx,
        y: sy,
        width: ex - sx,
        height: ey - sy,
        strokeColor: "#475569",
        points: [
          { x: 0, y: 0 },
          { x: ex - sx, y: ey - sy }
        ]
      })
    );
  }

  for (const [i, pos] of positions.entries()) {
    els.push(
      createElement("ellipse", {
        x: pos.x - nodeR,
        y: pos.y - nodeR,
        width: nodeR * 2,
        height: nodeR * 2,
        backgroundColor: "#dcfce7",
        fillStyle: "solid",
        fontFamily: "mono",
        fontSize: 16,
        label: tokens[i]
      })
    );
  }

  return els;
}

export function buildHashMap(cx, cy, inputStr = "2:0, 7:1, 11:2") {
  const pairs = parseList(inputStr, ["2:0", "7:1", "11:2"]).slice(0, 7);
  const colW = 104;
  const rowH = 36;
  const startX = Math.round(cx - colW);
  const totalH = (pairs.length + 1) * rowH;
  const startY = Math.round(cy - totalH / 2);
  const gid = genId("grp");
  const els = [
    createElement("text", {
      x: startX,
      y: startY - 26,
      width: colW * 2,
      height: 22,
      strokeColor: "#7c3aed",
      fontFamily: "mono",
      fontSize: 14,
      text: "HashMap<Key, Val>",
      groupId: gid
    }),
    createElement("rect", {
      x: startX,
      y: startY,
      width: colW,
      height: rowH,
      backgroundColor: "#ede9fe",
      fillStyle: "solid",
      roundness: 4,
      fontFamily: "mono",
      fontSize: 14,
      label: "Key",
      groupId: gid
    }),
    createElement("rect", {
      x: startX + colW,
      y: startY,
      width: colW,
      height: rowH,
      backgroundColor: "#ede9fe",
      fillStyle: "solid",
      roundness: 4,
      fontFamily: "mono",
      fontSize: 14,
      label: "Value",
      groupId: gid
    })
  ];

  pairs.forEach((raw, idx) => {
    const [k, v] = raw.includes(":") ? raw.split(":") : [raw, String(idx)];
    const y = startY + (idx + 1) * rowH;
    els.push(
      createElement("rect", {
        x: startX,
        y,
        width: colW,
        height: rowH,
        roundness: 2,
        fontFamily: "mono",
        fontSize: 15,
        label: (k || "").trim(),
        groupId: gid
      }),
      createElement("rect", {
        x: startX + colW,
        y,
        width: colW,
        height: rowH,
        roundness: 2,
        fontFamily: "mono",
        fontSize: 15,
        label: (v ?? "").trim(),
        groupId: gid
      })
    );
  });

  return els;
}

export function buildStack(cx, cy, inputStr = "10, 20, 30") {
  const items = parseList(inputStr, ["10", "20", "30"]).slice(0, 6);
  const itemW = 92;
  const itemH = 38;
  const bucketW = 112;
  const bucketH = Math.max(150, items.length * (itemH + 6) + 28);
  const bx = Math.round(cx - bucketW / 2);
  const by = Math.round(cy - bucketH / 2);
  const els = [
    createElement("text", {
      x: bx + 8,
      y: by - 28,
      width: 96,
      height: 22,
      strokeColor: "#d97706",
      fontFamily: "mono",
      fontSize: 14,
      text: "Stack (LIFO)"
    }),
    // U-shaped open-top bucket line
    createElement("line", {
      x: bx,
      y: by,
      width: bucketW,
      height: bucketH,
      points: [
        { x: 0, y: 0 },
        { x: 0, y: bucketH },
        { x: bucketW, y: bucketH },
        { x: bucketW, y: 0 }
      ]
    })
  ];

  // Top item is last in list
  items.forEach((val, idx) => {
    const y = by + bucketH - 10 - (idx + 1) * (itemH + 4);
    els.push(
      createElement("rect", {
        x: bx + (bucketW - itemW) / 2,
        y,
        width: itemW,
        height: itemH,
        backgroundColor: "#ffedd5",
        fillStyle: "solid",
        roundness: 6,
        fontFamily: "mono",
        fontSize: 15,
        label: val
      })
    );
  });
  return els;
}

export function buildMatrixGrid(cx, cy, dimsStr = "3x4") {
  const m = String(dimsStr || "3x4").match(/(\d+)\s*[xX*×,]\s*(\d+)/);
  const rows = Math.max(2, Math.min(7, Number.parseInt(m?.[1] || "3", 10)));
  const cols = Math.max(2, Math.min(8, Number.parseInt(m?.[2] || "4", 10)));
  const cell = 46;
  const startX = Math.round(cx - (cols * cell) / 2);
  const startY = Math.round(cy - (rows * cell) / 2);
  const gid = genId("grp");
  const els = [];

  for (let c = 0; c < cols; c++) {
    els.push(
      createElement("text", {
        x: startX + c * cell + cell / 2 - 10,
        y: startY - 24,
        width: 24,
        height: 20,
        strokeColor: "#64748b",
        fontFamily: "mono",
        fontSize: 12,
        text: `c${c}`,
        groupId: gid
      })
    );
  }

  for (let r = 0; r < rows; r++) {
    els.push(
      createElement("text", {
        x: startX - 28,
        y: startY + r * cell + cell / 2 - 8,
        width: 24,
        height: 20,
        strokeColor: "#64748b",
        fontFamily: "mono",
        fontSize: 12,
        text: `r${r}`,
        groupId: gid
      })
    );
    for (let c = 0; c < cols; c++) {
      els.push(
        createElement("rect", {
          x: startX + c * cell,
          y: startY + r * cell,
          width: cell,
          height: cell,
          roundness: 2,
          fontFamily: "mono",
          fontSize: 14,
          label: r === 0 || c === 0 ? "0" : "",
          groupId: gid
        })
      );
    }
  }
  return els;
}

export const ALGO_PRESETS = [
  {
    id: "array",
    title: "陣列 + L / R 雙指標",
    subtitle: "輸入元素以逗號分隔（如 2, 7, 11, 15）",
    defaultInput: "2, 7, 11, 15",
    build: buildArrayWithPointers
  },
  {
    id: "linked-list",
    title: "Linked List 鏈結串列",
    subtitle: "節點序列（如 1, 2, 3, 4）",
    defaultInput: "1, 2, 3, 4",
    build: buildLinkedList
  },
  {
    id: "binary-tree",
    title: "二元樹 Binary Tree",
    subtitle: "支援 LeetCode 層序格式（null 代表空節點）",
    defaultInput: "3, 9, 20, null, null, 15, 7",
    build: buildBinaryTree
  },
  {
    id: "hashmap",
    title: "HashMap 雜湊表",
    subtitle: "輸入 key:val 配對（如 2:0, 7:1）",
    defaultInput: "2:0, 7:1, 11:2",
    build: buildHashMap
  },
  {
    id: "stack",
    title: "Stack 堆疊 (LIFO)",
    subtitle: "由底到頂的元素清單",
    defaultInput: "10, 20, 30",
    build: buildStack
  },
  {
    id: "dp-grid",
    title: "DP / 二維矩陣格",
    subtitle: "輸入列×行規格（如 3x4 或 4x5）",
    defaultInput: "3x4",
    build: buildMatrixGrid
  }
];
