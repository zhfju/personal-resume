(() => {
  "use strict";

  const SUPPORTED_LANGUAGES = [
    { id: "java", label: "Java" },
    { id: "python", label: "Python" },
    { id: "cpp", label: "C / C++" },
    { id: "javascript", label: "JavaScript" },
    { id: "sql", label: "SQL" },
    { id: "mermaid", label: "Mermaid" },
    { id: "text", label: "Code" }
  ];

  const LANG_ALIASES = {
    java: "java",
    py: "python",
    python: "python",
    python3: "python",
    c: "cpp",
    cpp: "cpp",
    "c++": "cpp",
    cc: "cpp",
    cxx: "cpp",
    js: "javascript",
    javascript: "javascript",
    ts: "javascript",
    typescript: "javascript",
    sql: "sql",
    mermaid: "mermaid",
    puml: "mermaid",
    plantuml: "mermaid",
    code: "text",
    text: "text",
    plaintext: "text",
    txt: "text"
  };

  const LANG_LABELS = {
    java: "java",
    python: "python",
    cpp: "c++",
    javascript: "js",
    sql: "sql",
    mermaid: "mermaid",
    text: "code"
  };

  function getLanguageLabel(lang) {
    const norm = normalizeExplicitLang(lang);
    return LANG_LABELS[norm] || norm || "code";
  }

  function normalizeExplicitLang(rawLang) {
    const clean = String(rawLang || "").trim().toLowerCase();
    if (!clean) return "";
    return LANG_ALIASES[clean] || clean;
  }

  function stripStringsAndLineComments(line) {
    // Replace string/char literals with empty quotes and strip // or /*...*/ comments
    // so CJK inside strings/comments won't disqualify a line from being code.
    let out = "";
    let i = 0;
    const n = line.length;
    while (i < n) {
      const ch = line[i];
      const next = line[i + 1];
      if (ch === "/" && next === "/") {
        break;
      }
      if (ch === "/" && next === "*") {
        const endIdx = line.indexOf("*/", i + 2);
        if (endIdx === -1) break;
        i = endIdx + 2;
        out += " ";
        continue;
      }
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i += 1;
        while (i < n) {
          if (line[i] === "\\") {
            i += i + 1 < n ? 2 : 1;
            continue;
          }
          if (line[i] === quote) {
            i += 1;
            break;
          }
          i += 1;
        }
        out += quote + quote;
        continue;
      }
      out += ch;
      i += 1;
    }
    return out;
  }

  function hasUnquotedCjk(line) {
    const stripped = stripStringsAndLineComments(line);
    return /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(stripped);
  }

  function countBraceDelta(line) {
    const stripped = stripStringsAndLineComments(line);
    let delta = 0;
    for (let i = 0; i < stripped.length; i += 1) {
      if (stripped[i] === "{") delta += 1;
      else if (stripped[i] === "}") delta -= 1;
    }
    return delta;
  }

  function analyzeCodeLine(rawLine) {
    const trimmed = String(rawLine || "").trim();
    if (!trimmed) {
      return { empty: true, score: 0, structural: false, cjkProse: false };
    }

    if (hasUnquotedCjk(trimmed)) {
      return { empty: false, score: -5, structural: false, cjkProse: true };
    }

    // Comment-only lines
    if (/^(\/\/|\/\*|\*\/|\*\s)/.test(trimmed) || trimmed === "*") {
      return { empty: false, score: 1, structural: false, cjkProse: false, comment: true };
    }

    let score = 0;
    let structural = false;

    // Strong Java / C-style / Python declarations & control flow
    if (
      /^(public|private|protected)\s+(static\s+)?(final\s+)?(abstract\s+)?(class|interface|enum|void|int|long|double|float|boolean|char|byte|short|String|List|Map|Set|ArrayList|HashMap|[\w<>[\]]+)\b/.test(
        trimmed
      )
    ) {
      score += 3;
      structural = true;
    } else if (/^(for|while|if|else\s+if)\s*\(/.test(trimmed)) {
      score += 3;
      structural = true;
    } else if (/^switch\s*\([^)]+\)\s*\{?$/.test(trimmed)) {
      score += 3;
      structural = true;
    } else if (
      /^(int|long|double|float|boolean|char|byte|short|String|Integer|Character|Boolean|Double|List|Map|Set|ArrayList|HashMap|HashSet|StringBuilder|Scanner|Object|var)\b(\s*<[^>]+>)?(\s*\[\s*\])*\s+[a-zA-Z_$][\w$]*\s*(=|;|,|\)|:)/.test(
        trimmed
      )
    ) {
      score += 3;
      structural = true;
    } else if (/^System\.out\.(print|println|printf)\s*\(/.test(trimmed)) {
      score += 3;
      structural = true;
    } else if (/^#(include|define|ifdef|ifndef|endif|pragma)\b/.test(trimmed)) {
      score += 3;
      structural = true;
    } else if (/^(using|namespace|typedef)\b.*;\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^(def|class)\s+[a-zA-Z_]\w*\s*(\([^)]*\))?\s*:\s*$/.test(trimmed)) {
      score += 3;
      structural = true;
    } else if (/^(const|let)\s+[a-zA-Z_$][\w$]*\s*=/.test(trimmed)) {
      score += 3;
      structural = true;
    }

    // Medium structural signals
    if (/^\}\s*(else\b.*)?\{?\s*;?\s*$/.test(trimmed) || /^\}\s*;?\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^else\s*\{\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^(case\s+.+?(?:->|→)|case\s+.+?:|default\s*(?:->|→|:))/.test(trimmed)) {
      // Lowercase `case`/`default` only so English "Case 1:" is not matched
      score += 2;
      structural = true;
    } else if (/^(return|break|continue|throw)\b.*;\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^(import|package)\s+[\w.*]+;\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^(try|catch|finally)\b.*\{?\s*$/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (/^(elif|except)\b.*:\s*$/.test(trimmed) || /^print\s*\(/.test(trimmed)) {
      score += 2;
      structural = true;
    } else if (
      (/^(if|elif|while)\s+[^:\n]+:\s*$/.test(trimmed) && !/^(if|while)\s+(you|we|they|it|so|not|possible|needed)\b/i.test(trimmed)) ||
      /^for\s+[a-zA-Z_][\w,\s]*\s+in\s+.+:\s*$/.test(trimmed) ||
      /^(else|try|finally)\s*:\s*$/.test(trimmed) ||
      /^(with|except)\b.*:\s*$/.test(trimmed)
    ) {
      score += 2;
      structural = true;
    } else if (/^return\b(\s+\S.*)?$/.test(trimmed)) {
      score += 1;
    } else if (/^(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(trimmed)) {
      score += 2;
      structural = true;
    }

    // Syntax endings & operators
    const stripped = stripStringsAndLineComments(trimmed).trim();
    if (stripped.endsWith(";")) {
      if (/[=()[\].+\-*/<>]/.test(stripped) || /^(return|break|continue)\s*;/.test(stripped)) {
        score += 2;
        structural = true;
      }
    }
    if (stripped.endsWith("{") && !structural) {
      if (/^[a-zA-Z_$@({]/.test(stripped)) {
        score += 2;
        structural = true;
      }
    }
    if (/^@[A-Z]\w*(\([^)]*\))?$/.test(stripped)) {
      score += 2;
      structural = true;
    }
    if (
      score === 0 &&
      (/^[a-zA-Z_$][\w$.[\]]*\s*([+\-*/%&|^]?=|\+\+|--)/.test(stripped) ||
        /^[a-zA-Z_$][\w$.]*\([^)]*\)\s*;?$/.test(stripped))
    ) {
      // Avoid matching "Input: s = ..." or "s = 'IV'" unless part of a block
      if (!/^(Input|Output|Example|Note|Explanation)\s*:/i.test(trimmed)) {
        score += 1;
      }
    }

    return { empty: false, score, structural, cjkProse: false };
  }

  function detectCodeLanguage(codeText) {
    const src = String(codeText || "");
    if (!src.trim()) return "java";

    if (/^\s*(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|mindmap)\b/m.test(src)) {
      return "mermaid";
    }
    if (/#include\s*[<"]|\bstd::|\bcout\s*<<|\bcin\s*>>|\bprintf\s*\(/.test(src)) {
      return "cpp";
    }
    if (
      /\bdef\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*:|\belif\b.*:|\bprint\s*\(|^\s*from\s+\w+\s+import\b/m.test(
        src
      )
    ) {
      return "python";
    }
    if (
      /\b(const|let)\s+[a-zA-Z_$]\w*\s*=|\bconsole\.log\s*\(|\bfunction\s+[a-zA-Z_$]\w*\s*\(/.test(
        src
      )
    ) {
      return "javascript";
    }
    if (/^\s*(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/im.test(src)) {
      return "sql";
    }
    if (
      /System\.out\.|\.(charAt|length|substring|indexOf|equals|toCharArray)\s*\(|\b(public|private|protected)\s+(static\s+)?(class|interface|void|int|String|boolean|char)\b|\b(String|ArrayList|HashMap|HashSet|StringBuilder|Scanner|Integer|Character|Arrays|Collections)\b|\bswitch\s*\([^)]+\)\s*\{|\bcase\s+.+?(?:->|→)|\b(int|long|double|float|boolean|char)\s*(\[\s*\])?\s+[a-zA-Z_$][\w$]*\s*=|\bfor\s*\(\s*(int|char|String|var)\b/.test(
        src
      )
    ) {
      return "java";
    }
    if (/[{};]/.test(src)) {
      return "java";
    }
    return "text";
  }

  function isQualifiedCodeBlock(lines, stats) {
    const nonEmptyCount = stats.filter((s) => !s.empty).length;
    if (nonEmptyCount < 2) return false;
    const totalScore = stats.reduce((sum, s) => sum + (s.score > 0 ? s.score : 0), 0);
    const hasStructural = stats.some((s) => s.structural);
    return hasStructural && totalScore >= 4;
  }

  function computeLineRanges(text) {
    const lines = text.split("\n");
    const ranges = [];
    let pos = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const start = pos;
      const end = start + lines[i].length;
      ranges.push({ line: lines[i], start, end });
      pos = end + 1;
    }
    return { lines, ranges };
  }

  function segmentAutoDetectedCode(plainText, baseOffset = 0) {
    const normalized = String(plainText || "").replace(/\r\n?/g, "\n");
    const { lines, ranges } = computeLineRanges(normalized);
    const analyses = lines.map(analyzeCodeLine);
    const segments = [];

    let i = 0;
    let proseStartIdx = -1;

    const flushProse = (endExclusive) => {
      if (proseStartIdx < 0 || endExclusive <= proseStartIdx) {
        proseStartIdx = -1;
        return;
      }
      let first = proseStartIdx;
      let last = endExclusive - 1;
      while (first <= last && !lines[first].trim()) first += 1;
      while (last >= first && !lines[last].trim()) last -= 1;
      if (first <= last) {
        segments.push({
          type: "text",
          text: lines.slice(first, last + 1).join("\n"),
          rawStart: baseOffset + ranges[first].start,
          rawEnd: baseOffset + ranges[last].end,
          contentStart: baseOffset + ranges[first].start,
          contentEnd: baseOffset + ranges[last].end
        });
      }
      proseStartIdx = -1;
    };

    while (i < lines.length) {
      const a = analyses[i];
      if (!a.empty && a.score >= 1 && !a.cjkProse) {
        let j = i;
        let braceDepth = Math.max(0, countBraceDelta(lines[i]));
        const firstIndent = (lines[i].match(/^(\s*)/) || ["", ""])[1].length;
        let inIndentBlock = /:\s*$/.test(lines[i].trim()) && a.structural;
        const groupLines = [lines[i]];
        const groupStats = [a];
        j += 1;

        while (j < lines.length) {
          const curLine = lines[j];
          const curStat = analyses[j];

          if (curStat.cjkProse) {
            break;
          }

          if (curStat.empty) {
            // Inside open braces, bridge any number of blank lines; outside braces, bridge up to 6 blank lines
            let peek = j + 1;
            while (peek < lines.length && analyses[peek].empty) {
              peek += 1;
            }
            const maxBlankBridge = braceDepth > 0 ? Infinity : 6;
            const peekIndent = peek < lines.length ? (lines[peek].match(/^(\s*)/) || ["", ""])[1].length : 0;
            if (
              peek < lines.length &&
              peek - j <= maxBlankBridge &&
              !analyses[peek].cjkProse &&
              (braceDepth > 0
                ? analyses[peek].score >= 1 || countBraceDelta(lines[peek]) < 0 || peekIndent > firstIndent
                : analyses[peek].score >= 2 || analyses[peek].structural)
            ) {
              while (j < peek) {
                groupLines.push(lines[j]);
                groupStats.push(analyses[j]);
                j += 1;
              }
              continue;
            }
            break;
          }

          const curIndent = (curLine.match(/^(\s*)/) || ["", ""])[1].length;
          if (braceDepth > 0 || curStat.score >= 1 || (inIndentBlock && curIndent > firstIndent)) {
            groupLines.push(curLine);
            groupStats.push(curStat);
            braceDepth = Math.max(0, braceDepth + countBraceDelta(curLine));
            if (/:\s*$/.test(curLine.trim()) && curStat.structural) {
              inIndentBlock = true;
            } else if (curIndent <= firstIndent && curStat.score < 1) {
              inIndentBlock = false;
            }
            j += 1;
            continue;
          }

          break;
        }

        // Trim trailing blank lines from group
        while (groupLines.length > 0 && !groupLines[groupLines.length - 1].trim()) {
          groupLines.pop();
          groupStats.pop();
          j -= 1;
        }

        if (isQualifiedCodeBlock(groupLines, groupStats)) {
          flushProse(i);
          const codeStr = groupLines.join("\n");
          const firstIdx = i;
          const lastIdx = i + groupLines.length - 1;
          segments.push({
            type: "code",
            lang: detectCodeLanguage(codeStr),
            code: codeStr,
            fenced: false,
            rawStart: baseOffset + ranges[firstIdx].start,
            rawEnd: baseOffset + ranges[lastIdx].end,
            contentStart: baseOffset + ranges[firstIdx].start,
            contentEnd: baseOffset + ranges[lastIdx].end
          });
          i = j;
          continue;
        }
      }

      if (proseStartIdx < 0) proseStartIdx = i;
      i += 1;
    }

    flushProse(lines.length);

    // Merge consecutive raw code blocks when only blank lines separated them
    const mergedSegs = [];
    for (const seg of segments) {
      const prev = mergedSegs[mergedSegs.length - 1];
      if (prev && prev.type === "code" && seg.type === "code" && !prev.fenced && !seg.fenced) {
        const gap = normalized.slice(prev.contentEnd - baseOffset, seg.contentStart - baseOffset);
        prev.code = `${prev.code}${gap}${seg.code}`;
        prev.rawEnd = seg.rawEnd;
        prev.contentEnd = seg.contentEnd;
        prev.lang = detectCodeLanguage(prev.code);
      } else {
        mergedSegs.push(seg);
      }
    }
    return mergedSegs;
  }

  function parseMessageToSegments(rawText, options = {}) {
    const {
      autoDetectRawCode = true,
      allowUnclosedTrailingFence = true
    } = options;

    const text = String(rawText || "").replace(/\r\n?/g, "\n");
    if (!text) return [];

    const { lines, ranges } = computeLineRanges(text);
    const rawSegments = [];
    let proseStartIdx = -1;
    let inFence = false;
    let fenceLang = "";
    let fenceOpenIdx = -1;
    let fenceLines = [];

    const flushProse = (endExclusive) => {
      if (proseStartIdx < 0 || endExclusive <= proseStartIdx) {
        proseStartIdx = -1;
        return;
      }
      const chunk = lines.slice(proseStartIdx, endExclusive).join("\n");
      const baseOffset = ranges[proseStartIdx].start;
      if (autoDetectRawCode) {
        const sub = segmentAutoDetectedCode(chunk, baseOffset);
        for (const s of sub) rawSegments.push(s);
      } else {
        let first = proseStartIdx;
        let last = endExclusive - 1;
        while (first <= last && !lines[first].trim()) first += 1;
        while (last >= first && !lines[last].trim()) last -= 1;
        if (first <= last) {
          rawSegments.push({
            type: "text",
            text: lines.slice(first, last + 1).join("\n"),
            rawStart: ranges[first].start,
            rawEnd: ranges[last].end,
            contentStart: ranges[first].start,
            contentEnd: ranges[last].end
          });
        }
      }
      proseStartIdx = -1;
    };

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!inFence) {
        const openMatch = line.match(/^\s*```([a-zA-Z0-9_+#.-]*)\s*$/);
        if (openMatch) {
          flushProse(i);
          inFence = true;
          fenceLang = normalizeExplicitLang(openMatch[1]);
          fenceOpenIdx = i;
          fenceLines = [];
          continue;
        }
        if (proseStartIdx < 0) proseStartIdx = i;
      } else {
        const closeMatch = line.match(/^\s*```\s*$/);
        if (closeMatch) {
          const codeStr = fenceLines.join("\n");
          const resolvedLang = fenceLang || detectCodeLanguage(codeStr);
          const hasBody = fenceLines.length > 0;
          rawSegments.push({
            type: "code",
            lang: resolvedLang,
            code: codeStr,
            fenced: true,
            rawStart: ranges[fenceOpenIdx].start,
            rawEnd: ranges[i].end,
            contentStart: hasBody ? ranges[fenceOpenIdx + 1].start : ranges[i].start,
            contentEnd: hasBody ? ranges[i - 1].end : ranges[i].start
          });
          inFence = false;
          fenceLang = "";
          fenceOpenIdx = -1;
          fenceLines = [];
          continue;
        }
        fenceLines.push(line);
      }
    }

    if (inFence) {
      if (allowUnclosedTrailingFence) {
        const codeStr = fenceLines.join("\n");
        const hasBody = fenceLines.length > 0;
        const lastIdx = lines.length - 1;
        rawSegments.push({
          type: "code",
          lang: fenceLang || detectCodeLanguage(codeStr),
          code: codeStr,
          fenced: true,
          rawStart: ranges[fenceOpenIdx].start,
          rawEnd: ranges[lastIdx].end,
          contentStart: hasBody ? ranges[fenceOpenIdx + 1].start : ranges[lastIdx].end,
          contentEnd: hasBody ? ranges[lastIdx].end : ranges[lastIdx].end
        });
      } else {
        proseStartIdx = fenceOpenIdx;
      }
    }

    flushProse(lines.length);

    // Merge adjacent text segments
    const merged = [];
    for (const seg of rawSegments) {
      if (seg.type === "text") {
        if (!seg.text.trim()) continue;
        const prev = merged[merged.length - 1];
        if (prev && prev.type === "text") {
          const gap = text.slice(prev.contentEnd, seg.contentStart);
          prev.text = `${prev.text}${gap.includes("\n") ? gap : "\n"}${seg.text}`;
          prev.rawEnd = seg.rawEnd;
          prev.contentEnd = seg.contentEnd;
        } else {
          merged.push({ ...seg });
        }
      } else {
        merged.push(seg);
      }
    }
    return merged;
  }

  function detectSingleLineCodeCandidate(rawText) {
    const text = String(rawText || "").replace(/\r\n?/g, "\n");
    const lines = text.split("\n");
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    if (nonEmpty.length === 0) return null;

    // If last line or any non-empty line is strong single-line code (e.g. while typing line 1)
    for (let i = 0; i < lines.length; i += 1) {
      const stat = analyzeCodeLine(lines[i]);
      if (stat.structural && stat.score >= 2) {
        return {
          lang: detectCodeLanguage(lines[i]),
          lineIndex: i
        };
      }
    }
    return null;
  }

  function detectOpenFenceLine(textBeforeCursor) {
    const normalized = String(textBeforeCursor || "").replace(/\r\n?/g, "\n");
    const lines = normalized.split("\n");
    if (lines.length === 0) return null;
    const lastLine = lines[lines.length - 1];
    const m = lastLine.match(/^\s*```([a-zA-Z0-9_+#.-]*)\s*$/);
    if (!m) return null;
    const prefixText = lines.slice(0, -1).join("\n");
    return {
      lang: normalizeExplicitLang(m[1]) || "java",
      prefixText
    };
  }

  function serializeBlocks(blocks) {
    const parts = [];
    for (const block of blocks || []) {
      if (!block) continue;
      if (block.type === "code") {
        const code = String(block.value ?? block.code ?? "").replace(/\r\n?/g, "\n");
        if (!code.trim()) continue;
        const lang = normalizeExplicitLang(block.lang) || "java";
        const fenceTag = lang === "text" ? "" : lang;
        parts.push(`\`\`\`${fenceTag}\n${code}\n\`\`\``);
      } else if (block.type === "text") {
        const txt = String(block.value ?? block.text ?? "").replace(/\r\n?/g, "\n");
        if (txt.trim()) {
          parts.push(txt.trim());
        }
      }
    }
    return parts.join("\n\n");
  }

  // =========================================================
  // Safe DOM Syntax Highlighter (No innerHTML — TextNode + Span)
  // =========================================================

  const KEYWORDS_SET = new Set([
    "abstract", "assert", "break", "case", "catch", "class", "const", "continue",
    "default", "do", "else", "enum", "extends", "final", "finally", "for", "goto",
    "if", "implements", "import", "instanceof", "interface", "native", "new",
    "package", "private", "protected", "public", "record", "return", "sealed",
    "static", "strictfp", "super", "switch", "synchronized", "this", "throw",
    "throws", "transient", "try", "volatile", "while", "yield", "permits",
    "true", "false", "null",
    // Python / JS / SQL extras
    "def", "elif", "except", "from", "as", "in", "is", "not", "and", "or",
    "lambda", "pass", "raise", "with", "async", "await", "let", "function",
    "export", "typeof", "undefined", "None", "True", "False",
    "SELECT", "FROM", "WHERE", "INSERT", "INTO", "VALUES", "UPDATE", "SET",
    "DELETE", "CREATE", "TABLE", "JOIN", "ON", "GROUP", "BY", "ORDER", "LIMIT"
  ]);

  const TYPES_SET = new Set([
    "boolean", "byte", "char", "double", "float", "int", "long", "short", "void", "var",
    "String", "Integer", "Long", "Double", "Float", "Boolean", "Character", "Byte",
    "Short", "Object", "System", "Math", "Arrays", "Collections", "List", "ArrayList",
    "LinkedList", "Map", "HashMap", "TreeMap", "Set", "HashSet", "TreeSet", "Queue",
    "Deque", "ArrayDeque", "Stack", "StringBuilder", "StringBuffer", "Scanner",
    "Exception", "RuntimeException", "Override", "Console"
  ]);

  function pushToken(lineFrag, cls, text) {
    if (!text) return;
    if (!cls) {
      lineFrag.appendChild(document.createTextNode(text));
      return;
    }
    const span = document.createElement("span");
    span.className = cls;
    span.textContent = text;
    lineFrag.appendChild(span);
  }

  function tokenizeCodeToLines(codeText, lang) {
    const normalized = String(codeText || "").replace(/\r\n?/g, "\n");
    const lines = [];
    let curLine = document.createDocumentFragment();
    let inBlockComment = false;
    const isPy = lang === "python";
    const isSql = lang === "sql";

    const flushLine = () => {
      lines.push(curLine);
      curLine = document.createDocumentFragment();
    };

    let i = 0;
    const n = normalized.length;

    while (i < n) {
      const ch = normalized[i];
      if (ch === "\n") {
        flushLine();
        i += 1;
        continue;
      }

      if (inBlockComment) {
        let j = i;
        while (j < n && normalized[j] !== "\n") {
          if (normalized[j] === "*" && normalized[j + 1] === "/") {
            j += 2;
            inBlockComment = false;
            break;
          }
          j += 1;
        }
        pushToken(curLine, "zt-hl-comment", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Single-line comments
      if (
        (ch === "/" && normalized[i + 1] === "/") ||
        (isPy && ch === "#") ||
        (isSql && ch === "-" && normalized[i + 1] === "-")
      ) {
        let j = i;
        while (j < n && normalized[j] !== "\n") j += 1;
        pushToken(curLine, "zt-hl-comment", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Block comment start
      if (ch === "/" && normalized[i + 1] === "*") {
        inBlockComment = true;
        let j = i + 2;
        while (j < n && normalized[j] !== "\n") {
          if (normalized[j] === "*" && normalized[j + 1] === "/") {
            j += 2;
            inBlockComment = false;
            break;
          }
          j += 1;
        }
        pushToken(curLine, "zt-hl-comment", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Strings & char literals
      if (ch === '"' || ch === "'" || ch === "`") {
        const quote = ch;
        let j = i + 1;
        while (j < n && normalized[j] !== "\n") {
          if (normalized[j] === "\\") {
            j += j + 1 < n && normalized[j + 1] !== "\n" ? 2 : 1;
            continue;
          }
          if (normalized[j] === quote) {
            j += 1;
            break;
          }
          j += 1;
        }
        pushToken(curLine, "zt-hl-string", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Annotations (@Override)
      if (ch === "@" && /[a-zA-Z_]/.test(normalized[i + 1] || "")) {
        let j = i + 1;
        while (j < n && /[\w]/.test(normalized[j])) j += 1;
        pushToken(curLine, "zt-hl-meta", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Numbers
      if (/\d/.test(ch) && (i === 0 || !/[\w$]/.test(normalized[i - 1]))) {
        let j = i;
        while (j < n && /[\da-fA-FxXoObB._lLfFdD]/.test(normalized[j])) j += 1;
        pushToken(curLine, "zt-hl-number", normalized.slice(i, j));
        i = j;
        continue;
      }

      // Identifiers / keywords / types / function calls
      if (/[a-zA-Z_$]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[\w$]/.test(normalized[j])) j += 1;
        const word = normalized.slice(i, j);
        // Peek past whitespace for '('
        let k = j;
        while (k < n && (normalized[k] === " " || normalized[k] === "\t")) k += 1;
        const isCall = normalized[k] === "(";

        if (KEYWORDS_SET.has(word) || (isSql && KEYWORDS_SET.has(word.toUpperCase()))) {
          pushToken(curLine, "zt-hl-keyword", word);
        } else if (TYPES_SET.has(word) || (!isCall && /^[A-Z][a-zA-Z0-9]*$/.test(word) && word.length > 1)) {
          pushToken(curLine, "zt-hl-type", word);
        } else if (isCall) {
          pushToken(curLine, "zt-hl-func", word);
        } else {
          pushToken(curLine, null, word);
        }
        i = j;
        continue;
      }

      // Multi-char operators
      const twoChar = normalized.slice(i, i + 2);
      if (
        twoChar === "->" ||
        twoChar === "=>" ||
        twoChar === "==" ||
        twoChar === "!=" ||
        twoChar === "<=" ||
        twoChar === ">=" ||
        twoChar === "&&" ||
        twoChar === "||" ||
        twoChar === "++" ||
        twoChar === "--"
      ) {
        pushToken(curLine, "zt-hl-op", twoChar);
        i += 2;
        continue;
      }

      // Plain character run
      let j = i + 1;
      while (
        j < n &&
        !/[\n"'`/@\d a-zA-Z_$-]/.test(normalized[j]) &&
        normalized[j] !== "=" &&
        normalized[j] !== "!" &&
        normalized[j] !== "<" &&
        normalized[j] !== ">" &&
        normalized[j] !== "&" &&
        normalized[j] !== "|" &&
        normalized[j] !== "+"
      ) {
        j += 1;
      }
      pushToken(curLine, null, normalized.slice(i, j));
      i = j;
    }

    flushLine();
    return lines;
  }

  window.ZhituCodeBlocks = {
    SUPPORTED_LANGUAGES,
    getLanguageLabel,
    normalizeExplicitLang,
    detectCodeLanguage,
    analyzeCodeLine,
    detectSingleLineCodeCandidate,
    detectOpenFenceLine,
    parseMessageToSegments,
    serializeBlocks,
    tokenizeCodeToLines
  };
})();
