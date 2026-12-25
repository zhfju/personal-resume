import {
  articles,
  getArticleBySlug,
  getProjectBySlug,
  home,
  musicTracks,
  primaryEmailChannel,
  profile,
  PROJECT_STATUS_LABELS,
  projects,
  site,
  skills,
  timeline,
  tools,
} from '@/content';
import type { RoutePath } from '@/content/schemas';
import { formatTrackTime } from '@/lib/use-ambient-audio';

export type TerminalLineTone =
  | 'default'
  | 'muted'
  | 'accent'
  | 'warm'
  | 'error'
  | 'success'
  | 'ascii';

export interface TerminalLine {
  text: string;
  tone?: TerminalLineTone;
}

export interface CommandStream {
  intervalMs: number;
  frames: TerminalLine[][];
}

export interface CommandResult {
  lines: TerminalLine[];
  clear?: boolean;
  close?: boolean;
  stream?: CommandStream;
}

export interface TerminalAudioBridge {
  isPlaying: boolean;
  trackTitle: string;
  trackArtist?: string;
  trackIndex: number;
  trackCount: number;
  currentTime: number;
  duration: number;
  muted: boolean;
  volume: number;
  playMode: 'sequence' | 'repeat' | 'shuffle';
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrack: (index: number, autoPlay?: boolean) => void;
}

export interface TerminalContext {
  currentPath: string;
  sessionStartMs: number;
  history: readonly string[];
  audio: TerminalAudioBridge;
  navigateRoute: (to: RoutePath) => void;
  navigateProject: (slug: string) => void;
  navigateArticle: (slug: string) => void;
  navigateRawPath: (path: string) => void;
  copyToClipboard: (text: string, label: string) => Promise<boolean>;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  hint: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first-boot',
    title: 'Shell Awakened',
    description: '開啟了隱藏終端機介面',
    hint: '按下 ` 或 Ctrl+Shift+K',
  },
  {
    id: 'curious-cat',
    title: 'Cat Whisperer',
    description: '在終端機召喚了線條貓',
    hint: '試試跟貓咪打招呼',
  },
  {
    id: 'sys-inspector',
    title: 'System Inspector',
    description: '檢視了網站與系統規格資訊',
    hint: 'Linux 玩家最愛的第一個指令',
  },
  {
    id: 'navigator',
    title: 'Warp Traveler',
    description: '透過指令切換網站頁面或開啟作品',
    hint: '使用 cd 或 open 進行導覽',
  },
  {
    id: 'dj-booth',
    title: 'Ambient DJ',
    description: '從終端機控制首頁環境音樂播放',
    hint: '試試 music / play / next / prev',
  },
  {
    id: 'code-breaker',
    title: 'Packet Decoder',
    description: '執行了模擬封包解碼序列',
    hint: '試試 hack <target>',
  },
  {
    id: 'matrix-walker',
    title: 'Green Rain',
    description: '在終端機觸發了字元瀑布雨',
    hint: '進入母體看看',
  },
  {
    id: 'arcade-hopper',
    title: '404 Arcade',
    description: '從終端機直達 404 貪食蛇遊戲',
    hint: '輸入經典街機遊戲名稱',
  },
  {
    id: 'math-wizard',
    title: 'Safe Evaluator',
    description: '使用無 eval 算術引擎完成計算',
    hint: '試試 calc (2 + 3) * 8',
  },
  {
    id: 'lucky-roller',
    title: 'RNG Believer',
    description: '在終端機擲了骰子或拋了硬幣',
    hint: '試試 dice 2d20 或 coin',
  },
  {
    id: 'contact-grab',
    title: 'Direct Line',
    description: '透過指令複製了聯絡電子郵件',
    hint: '試試 copy email',
  },
  {
    id: 'power-user',
    title: 'Command Collector',
    description: '單次會話中執行了 10 次以上指令',
    hint: '多探索幾個不同指令',
  },
];

const ACHIEVEMENTS_STORAGE_KEY = 'zhou:terminal-achievements:v1';

export function readUnlockedAchievements(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const validIds = new Set(ACHIEVEMENTS.map((a) => a.id));
    return new Set(
      parsed.filter((item): item is string => typeof item === 'string' && validIds.has(item)),
    );
  } catch {
    return new Set();
  }
}

export function unlockAchievement(id: string): AchievementDef | null {
  const def = ACHIEVEMENTS.find((item) => item.id === id);
  if (!def) return null;
  const current = readUnlockedAchievements();
  if (current.has(id)) return null;
  current.add(id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify([...current]));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }
  return def;
}

function line(text: string, tone: TerminalLineTone = 'default'): TerminalLine {
  return { text, tone };
}

function blank(): TerminalLine {
  return { text: '', tone: 'default' };
}

function padRight(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

const ROUTE_ALIASES: Record<string, RoutePath> = {
  '/': '/',
  '~': '/',
  home: '/',
  index: '/',
  about: '/about',
  '/about': '/about',
  projects: '/projects',
  '/projects': '/projects',
  articles: '/articles',
  '/articles': '/articles',
  tools: '/tools',
  '/tools': '/tools',
  friends: '/friends',
  '/friends': '/friends',
  contact: '/contact',
  '/contact': '/contact',
  sources: '/sources',
  '/sources': '/sources',
  colophon: '/colophon',
  '/colophon': '/colophon',
  changelog: '/changelog',
  '/changelog': '/changelog',
  now: '/now',
  '/now': '/now',
  uses: '/uses',
  '/uses': '/uses',
  guestbook: '/guestbook',
  '/guestbook': '/guestbook',
};

const CAT_TARGETS = [
  'about',
  'skills',
  'contact',
  'projects',
  'articles',
  'friends',
  'tools',
  'tracks',
  'timeline',
  'sources',
] as const;

const MEOW_QUOTES: readonly { face: string; text: string }[] = [
  { face: '/ᐠ｡‸｡ᐟ\\', text: 'meow. 你的 TypeScript 型別看起來很乾淨，今天可以早點睡。' },
  { face: '/ᐠ ◝ ˕ ◜マ Ⳋ', text: '輔大醫資一的日常：一邊讀醫學資訊，一邊順手寫個 Chrome 擴充功能。' },
  { face: '(=^・ω・^=)', text: 'Keep it simple, keep it real. 少一點過度設計，多一點真正會用的工具。' },
  { face: '(=｀ω´=)', text: '誰又在正式環境忘記跑 pnpm typecheck 了？本貓盯著你。' },
  { face: '/ᐠ - ˕ -マ ᶻ 𝗓 zz', text: '系統待命中……如果沒有 urgent bug，請勿打擾午睡進程。' },
  { face: 'ฅ^•ﻌ•^ฅ', text: '提示：試試 `snake` 去 404 頁面打貪食蛇，或輸入 `achievements` 看隱藏成就。' },
  { face: '(˶• ֊ •˶)', text: '寫程式跟解 OSINT 一樣，線索永遠藏在最不起眼的細節裡。' },
  { face: 'ദ്ദി/ᐠ｡‸｡ᐟ\\', text: 'pnpm check 全綠的瞬間，是這顆星球上最治癒的畫面之一。' },
];

const FORTUNES: readonly string[] = [
  '「先把真正會被用到的功能做好，再來煩惱它夠不夠炫。」',
  '「好的工具不需要 40 頁說明書，打開就知道怎麼用。」',
  '「寫給三個月後的自己看的程式碼，比寫給編譯器看的更難，也更重要。」',
  '「遇到卡關的 bug 時，先喝口水離開螢幕五分鐘，答案通常會自己浮出來。」',
  '「醫學資訊的魅力在於：把零散的資料整理成能幫人做決定的脈絡。」',
  '「自動化不是為了偷懶，是把時間留給值得動腦的事。」',
  '「Simplicity is a feature, not a missing requirement.」',
  '「Every great side project starts with: 欸，這個缺一個小工具欸。」',
];

const HACK_PRESETS = ['mainframe', 'fju-wifi', 'coffee-machine', 'cat-nip', 'matrix'] as const;

const NEOFETCH_CAT: readonly string[] = [
  '      /\\_____/\\      ',
  '     /  o   o  \\     ',
  '    ( ==  ^  == )    ',
  '     )         (     ',
  '    (           )    ',
  '   ( (  )   (  ) )   ',
  '  (__(__)___(__)__)  ',
];

// --- Safe Arithmetic Expression Evaluator (recursive descent, zero eval/Function) ---

type MathToken =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const MATH_FUNCTIONS: Record<string, (args: number[]) => number> = {
  sqrt: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('sqrt(x) 需要 1 個參數');
    if (a[0] < 0) throw new Error('sqrt(x) 不接受負數');
    return Math.sqrt(a[0]);
  },
  abs: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('abs(x) 需要 1 個參數');
    return Math.abs(a[0]);
  },
  round: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('round(x) 需要 1 個參數');
    return Math.round(a[0]);
  },
  floor: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('floor(x) 需要 1 個參數');
    return Math.floor(a[0]);
  },
  ceil: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('ceil(x) 需要 1 個參數');
    return Math.ceil(a[0]);
  },
  sin: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('sin(x) 需要 1 個參數');
    return Math.sin(a[0]);
  },
  cos: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('cos(x) 需要 1 個參數');
    return Math.cos(a[0]);
  },
  tan: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('tan(x) 需要 1 個參數');
    return Math.tan(a[0]);
  },
  log: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('log(x) 需要 1 個參數');
    if (a[0] <= 0) throw new Error('log(x) 需要正數');
    return Math.log10(a[0]);
  },
  ln: (a) => {
    if (a.length !== 1 || a[0] === undefined) throw new Error('ln(x) 需要 1 個參數');
    if (a[0] <= 0) throw new Error('ln(x) 需要正數');
    return Math.log(a[0]);
  },
  min: (a) => {
    if (a.length < 1) throw new Error('min(...) 至少需要 1 個參數');
    return Math.min(...a);
  },
  max: (a) => {
    if (a.length < 1) throw new Error('max(...) 至少需要 1 個參數');
    return Math.max(...a);
  },
};

function tokenizeMath(input: string): MathToken[] {
  const tokens: MathToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (!ch) break;

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let start = i;
      let dotCount = 0;
      while (i < input.length) {
        const c = input[i];
        if (!c || !/[0-9.]/.test(c)) break;
        if (c === '.') dotCount += 1;
        i += 1;
      }
      if (dotCount > 1) throw new Error(`無效的數字格式: ${input.slice(start, i)}`);
      const num = Number(input.slice(start, i));
      if (!Number.isFinite(num)) throw new Error(`無效的數值: ${input.slice(start, i)}`);
      tokens.push({ type: 'num', value: num });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < input.length) {
        const c = input[i];
        if (!c || !/[a-zA-Z0-9_]/.test(c)) break;
        i += 1;
      }
      tokens.push({ type: 'ident', value: input.slice(start, i).toLowerCase() });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }

    throw new Error(`不支援的字元: "${ch}"`);
  }

  return tokens;
}

export function evaluateMathExpression(expr: string): number {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('請輸入算式，例如: calc (12 + 8) * 3');
  if (trimmed.length > 200) throw new Error('算式過長（上限 200 字元）');

  const tokens = tokenizeMath(trimmed);
  let pos = 0;

  const peek = (): MathToken | undefined => tokens[pos];
  const consume = (): MathToken | undefined => {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  };

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        consume();
        const right = parsePower();
        if ((tok.value === '/' || tok.value === '%') && right === 0) {
          throw new Error('不可除以 0');
        }
        if (tok.value === '*') left *= right;
        else if (tok.value === '/') left /= right;
        else left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const tok = peek();
    if (tok?.type === 'op' && tok.value === '^') {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const tok = peek();
    if (tok?.type === 'op' && tok.value === '+') {
      consume();
      return parseUnary();
    }
    if (tok?.type === 'op' && tok.value === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = consume();
    if (!tok) throw new Error('算式不完整');

    if (tok.type === 'num') return tok.value;

    if (tok.type === 'ident') {
      const next = peek();
      if (next?.type === 'lparen') {
        const fn = MATH_FUNCTIONS[tok.value];
        if (!fn) throw new Error(`未知函式: ${tok.value}`);
        consume(); // '('
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        if (consume()?.type !== 'rparen') {
          throw new Error(`缺少右括號 ")"`);
        }
        return fn(args);
      }
      const constant = MATH_CONSTANTS[tok.value];
      if (constant !== undefined) return constant;
      throw new Error(`未知識別字: ${tok.value}`);
    }

    if (tok.type === 'lparen') {
      const val = parseExpression();
      if (consume()?.type !== 'rparen') {
        throw new Error('缺少右括號 ")"');
      }
      return val;
    }

    throw new Error('語法錯誤，請檢查算式');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('算式尾端有多餘符號');
  }
  if (!Number.isFinite(result)) {
    throw new Error('計算結果超出有限數值範圍');
  }
  return result;
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(10)).toString();
}

function formatUptime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

function renderProgressBar(ratio: number, width = 16): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  return `[${'#'.repeat(filled)}${'-'.repeat(width - filled)}]`;
}

// --- Matrix Rain Generator ---

const MATRIX_GLYPHS = '0123456789ABCDEFabcdef<>/\\|[]{}*+-=_:;~';

function buildMatrixFrames(): TerminalLine[][] {
  const cols = 48;
  const rows = 7;
  const frameCount = 6;
  const frames: TerminalLine[][] = [];

  for (let f = 0; f < frameCount; f += 1) {
    const lines: TerminalLine[] = [
      line(`[MATRIX] stream frame ${f + 1}/${frameCount} -- signal locked`, 'muted'),
    ];
    for (let r = 0; r < rows; r += 1) {
      let rowStr = '';
      for (let c = 0; c < cols; c += 1) {
        const wave = (c * 7 + f * 5 + r * 3) % 13;
        if (wave < 5) {
          const idx = (c * 11 + r * 17 + f * 23 + Math.floor(Math.random() * 19)) % MATRIX_GLYPHS.length;
          rowStr += MATRIX_GLYPHS[idx] ?? '1';
        } else {
          rowStr += ' ';
        }
      }
      lines.push(line(rowStr, r === rows - 1 ? 'accent' : 'success'));
    }
    if (f === frameCount - 1) {
      lines.push(line('Wake up, zhou... The site has you.', 'warm'));
    }
    frames.push(lines);
  }
  return frames;
}

function buildHackFrames(target: string): TerminalLine[][] {
  const cleanTarget = target.slice(0, 32);
  const hexSeed = Array.from(cleanTarget)
    .map((ch) => ch.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 12)
    .padEnd(12, 'a');

  return [
    [
      line(`[INIT] target="${cleanTarget}" · resolving route...`, 'muted'),
      line(`  -> handshake 0x${hexSeed} [200 OK]`, 'default'),
    ],
    [
      line(`[INIT] target="${cleanTarget}" · resolving route...`, 'muted'),
      line(`  -> handshake 0x${hexSeed} [200 OK]`, 'default'),
      line(`[SCAN] probing ports 80, 443, 3000, 5173...`, 'muted'),
      line(`  -> open: 443/tls (dark-frosted-glass v4)`, 'accent'),
    ],
    [
      line(`[INIT] target="${cleanTarget}" · resolving route...`, 'muted'),
      line(`  -> handshake 0x${hexSeed} [200 OK]`, 'default'),
      line(`[SCAN] probing ports 80, 443, 3000, 5173...`, 'muted'),
      line(`  -> open: 443/tls (dark-frosted-glass v4)`, 'accent'),
      line(`[DECODE] ${renderProgressBar(0.62, 20)} 62% · decrypting catnip payload...`, 'warm'),
    ],
    [
      line(`[INIT] target="${cleanTarget}" · resolving route...`, 'muted'),
      line(`  -> handshake 0x${hexSeed} [200 OK]`, 'default'),
      line(`[SCAN] probing ports 80, 443, 3000, 5173...`, 'muted'),
      line(`  -> open: 443/tls (dark-frosted-glass v4)`, 'accent'),
      line(`[DECODE] ${renderProgressBar(1, 20)} 100% · payload decoded`, 'success'),
      line(`  -> RESULT: "${cleanTarget}" 其實只是靜態前端網站，沒有機密但有一隻貓 /ᐠ｡‸｡ᐟ\\`, 'accent'),
    ],
  ];
}

// --- Command Definitions ---

export interface CommandDoc {
  name: string;
  aliases?: readonly string[];
  usage: string;
  category: 'nav' | 'fun' | 'site';
  summary: string;
}

export const COMMAND_DOCS: readonly CommandDoc[] = [
  // Navigation & filesystem
  { name: 'help', aliases: ['?'], usage: 'help [cmd]', category: 'nav', summary: '顯示所有可用指令或單一指令說明' },
  { name: 'ls', usage: 'ls [section]', category: 'nav', summary: '列出網站虛擬目錄或子項目（projects/articles/tools/tracks）' },
  { name: 'pwd', usage: 'pwd', category: 'nav', summary: '顯示目前所在的頁面路徑' },
  { name: 'cd', usage: 'cd <route>', category: 'nav', summary: '切換到指定頁面（about / projects / articles / tools / friends / contact / sources）' },
  { name: 'open', usage: 'open <slug>', category: 'nav', summary: '依 slug 開啟指定作品、文章或工具' },
  { name: 'cat', usage: 'cat <section|slug>', category: 'nav', summary: '在終端機直接檢視網站資料（about/skills/contact/projects/articles/friends/tools/tracks）' },

  // Identity & fun
  { name: 'whoami', usage: 'whoami', category: 'fun', summary: '顯示站長基本資訊與簡介' },
  { name: 'neofetch', usage: 'neofetch', category: 'fun', summary: '以 ASCII 貓與系統規格面板顯示本站技術棧' },
  { name: 'meow', usage: 'meow', category: 'fun', summary: '召喚隨機顏文字貓與醫資系開發者語錄' },
  { name: 'fortune', usage: 'fortune', category: 'fun', summary: '抽取一句開發與生活短語' },
  { name: 'matrix', usage: 'matrix', category: 'fun', summary: '在終端機播放一段短暫的字元瀑布雨' },
  { name: 'hack', usage: 'hack <target>', category: 'fun', summary: '對指定目標執行無害的模擬解碼演出' },
  { name: 'calc', usage: 'calc <expr>', category: 'fun', summary: '安全四則與科學算術計算機（支援 + - * / % ^ 括號與 sqrt/sin/cos）' },
  { name: 'dice', aliases: ['roll'], usage: 'dice [NdM]', category: 'fun', summary: '擲骰子（預設 1d6，支援如 2d20、4d6+2）' },
  { name: 'coin', aliases: ['flip'], usage: 'coin', category: 'fun', summary: '拋硬幣決定正反面' },
  { name: 'date', usage: 'date', category: 'fun', summary: '顯示目前本地日期、時間與時區' },
  { name: 'uptime', usage: 'uptime', category: 'fun', summary: '顯示本次瀏覽階段運行時間與視窗狀態' },

  // Site integrations
  { name: 'music', usage: 'music [play|pause|next|prev|status]', category: 'site', summary: '查看或控制首頁環境音樂播放器' },
  { name: 'play', usage: 'play [n]', category: 'site', summary: '開始播放音樂，或指定播放第 n 首曲目' },
  { name: 'pause', usage: 'pause', category: 'site', summary: '暫停目前的音樂播放' },
  { name: 'next', usage: 'next', category: 'site', summary: '切換到下一首曲目' },
  { name: 'prev', usage: 'prev', category: 'site', summary: '切換到上一首曲目' },
  { name: 'tracks', usage: 'tracks', category: 'site', summary: '列出站內所有收錄曲目' },
  { name: 'copy', usage: 'copy email', category: 'site', summary: '複製聯絡信箱或社群連結到剪貼簿' },
  { name: 'snake', usage: 'snake', category: 'site', summary: '前往 /404-snake 遊玩隱藏的 404 貪食蛇遊戲' },
  { name: 'achievements', aliases: ['ach'], usage: 'achievements', category: 'site', summary: '查看已解鎖的終端機隱藏成就進度' },
  { name: 'history', usage: 'history', category: 'site', summary: '顯示本次會話輸入過的指令紀錄' },
  { name: 'clear', aliases: ['cls'], usage: 'clear', category: 'site', summary: '清空終端機輸出畫面' },
  { name: 'exit', aliases: ['quit', 'q'], usage: 'exit', category: 'site', summary: '關閉終端機視窗' },
];

export const QUICK_HINT_COMMANDS: readonly string[] = [
  'help',
  'neofetch',
  'ls',
  'cat about',
  'meow',
  'tracks',
  'dice 2d20',
  'snake',
  'achievements',
];

function appendUnlockNotice(lines: TerminalLine[], unlocked: AchievementDef | null): void {
  if (!unlocked) return;
  lines.push(blank());
  lines.push(
    line(
      `[ACHIEVEMENT UNLOCKED] ${unlocked.title} -- ${unlocked.description}`,
      'warm',
    ),
  );
}

function tokenizeInput(raw: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (!ch) break;

    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) tokens.push(current);
  return tokens;
}

function renderCatSection(target: string): TerminalLine[] | null {
  const key = target.toLowerCase();

  if (key === 'about') {
    const out: TerminalLine[] = [
      line(`# ${profile.about.heading} -- ${profile.name} (${profile.handle})`, 'accent'),
      line(`${profile.subtitle}${profile.location ? ` · ${profile.location}` : ''}`, 'muted'),
      blank(),
      ...profile.about.introParagraphs.map((p) => line(p)),
    ];
    if (profile.about.principles.length > 0) {
      out.push(blank());
      for (const principle of profile.about.principles) {
        out.push(line(`- ${principle.title}: ${principle.description}`, 'muted'));
      }
    }
    return out;
  }

  if (key === 'skills') {
    const out: TerminalLine[] = [
      line(`# ${skills.heading} (${skills.items.length} 項)`, 'accent'),
      blank(),
    ];
    for (const cat of skills.categories) {
      const items = skills.items.filter((s) => s.category === cat.id);
      if (items.length === 0) continue;
      out.push(line(`[${cat.label}]`, 'warm'));
      out.push(line(`  ${items.map((s) => s.name).join(' · ')}`));
    }
    return out;
  }

  if (key === 'timeline') {
    const out: TerminalLine[] = [
      line(`# ${timeline.heading} (${timeline.items.length} 項)`, 'accent'),
      blank(),
    ];
    for (const item of timeline.items) {
      out.push(line(`${padRight(item.period, 16)} ${item.title} (${item.stage})`, 'accent'));
      out.push(line(`  ${item.summary}`, 'muted'));
    }
    return out;
  }

  if (key === 'contact') {
    const out: TerminalLine[] = [
      line(`# ${profile.contact.heading}`, 'accent'),
      blank(),
    ];
    for (const ch of profile.contact.channels) {
      const hint = ch.copyValue ? '  (可用 `copy email` 複製)' : '';
      out.push(line(`${padRight(ch.label, 12)} ${ch.displayText}${hint}`));
      if (ch.href) out.push(line(`             ${ch.href}`, 'muted'));
    }
    return out;
  }

  if (key === 'projects') {
    const out: TerminalLine[] = [
      line(`# 作品集 (${projects.length} 件) -- 輸入 \`open <slug>\` 前往詳情`, 'accent'),
      blank(),
    ];
    for (const p of projects) {
      const status = PROJECT_STATUS_LABELS[p.status];
      out.push(line(`${padRight(p.slug, 22)} [${status}] ${p.title}`, 'accent'));
      out.push(line(`  ${p.summary}`, 'muted'));
      out.push(line(`  tags: ${p.tags.join(', ')}`, 'muted'));
    }
    return out;
  }

  if (key === 'articles') {
    const out: TerminalLine[] = [
      line(`# ${site.articles.heading} (${articles.length} 篇) -- 輸入 \`open <slug>\` 閱讀`, 'accent'),
      blank(),
    ];
    for (const a of articles) {
      out.push(line(`${padRight(a.slug, 26)} ${a.publishedAt} · ${a.title}`, 'accent'));
      out.push(line(`  ${a.summary}`, 'muted'));
    }
    return out;
  }

  if (key === 'tools') {
    const out: TerminalLine[] = [
      line(`# ${site.tools.heading} (${tools.length} 項) -- 輸入 \`cd tools\` 開啟工具頁`, 'accent'),
      blank(),
    ];
    for (const t of tools) {
      out.push(line(`${padRight(t.slug, 22)} ${t.version} · ${t.title}`, 'accent'));
      out.push(line(`  ${t.summary}`, 'muted'));
    }
    return out;
  }

  if (key === 'friends') {
    const out: TerminalLine[] = [
      line(`# ${site.friends.heading} (${site.friends.items.length} 位)`, 'accent'),
      blank(),
    ];
    for (const f of site.friends.items) {
      out.push(line(`${padRight(f.name, 18)} ${f.href}`, 'accent'));
      if (f.description) out.push(line(`  ${f.description}`, 'muted'));
    }
    return out;
  }

  if (key === 'tracks') {
    const out: TerminalLine[] = [
      line(`# ${home.music.heading} 歌單 (${musicTracks.length} 首)`, 'accent'),
      blank(),
    ];
    musicTracks.forEach((t, idx) => {
      const artist = t.artist ? ` -- ${t.artist}` : '';
      out.push(line(`  ${idx + 1}. ${t.title}${artist} (${t.durationLabel})`));
    });
    return out;
  }

  if (key === 'sources') {
    const out: TerminalLine[] = [
      line(`# ${site.sources.heading} (${site.sources.items.length} 項)`, 'accent'),
      blank(),
    ];
    for (const s of site.sources.items) {
      out.push(line(`- ${s.name}`, 'accent'));
      if (s.description) out.push(line(`  ${s.description}`, 'muted'));
    }
    return out;
  }

  // Allow `cat <project-slug>` or `cat <article-slug>`
  const project = getProjectBySlug(key);
  if (project) {
    const out: TerminalLine[] = [
      line(`# ${project.title} [${PROJECT_STATUS_LABELS[project.status]}]`, 'accent'),
      line(`role: ${project.role} · category: ${project.category}${project.period ? ` · ${project.period}` : ''}`, 'muted'),
      blank(),
      line(project.summary),
    ];
    if (project.details?.overview) {
      out.push(blank(), line(project.details.overview));
    }
    if (project.details?.techStack?.length) {
      out.push(blank(), line(`stack: ${project.details.techStack.join(' · ')}`, 'muted'));
    }
    out.push(blank(), line(`輸入 \`open ${project.slug}\` 前往作品頁面`, 'warm'));
    return out;
  }

  const article = getArticleBySlug(key);
  if (article) {
    const out: TerminalLine[] = [
      line(`# ${article.title}`, 'accent'),
      line(`${article.publishedAt} · ${article.readingTime}${article.tags.length ? ` · ${article.tags.join(', ')}` : ''}`, 'muted'),
      blank(),
      line(article.summary),
      blank(),
      line(`輸入 \`open ${article.slug}\` 開啟全文`, 'warm'),
    ];
    return out;
  }

  return null;
}

function renderMusicStatus(audio: TerminalAudioBridge): TerminalLine[] {
  const status = audio.isPlaying ? 'PLAYING' : 'PAUSED';
  const ratio = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
  const artist = audio.trackArtist ? ` -- ${audio.trackArtist}` : '';
  const vol = audio.muted ? 'MUTED' : `${audio.volume}%`;
  return [
    line(`[${status}] #${audio.trackIndex + 1}/${audio.trackCount} ${audio.trackTitle}${artist}`, 'accent'),
    line(
      `  ${renderProgressBar(ratio, 20)} ${formatTrackTime(audio.currentTime)} / ${formatTrackTime(audio.duration)}  vol:${vol}  mode:${audio.playMode}`,
      'muted',
    ),
  ];
}

export async function executeCommand(
  rawInput: string,
  ctx: TerminalContext,
): Promise<CommandResult> {
  const trimmed = rawInput.trim();
  if (!trimmed) return { lines: [] };

  const tokens = tokenizeInput(trimmed);
  const cmdRaw = tokens[0]?.toLowerCase() ?? '';
  const args = tokens.slice(1);
  const restText = trimmed.slice(tokens[0]?.length ?? 0).trim();

  // Track power-user achievement once session reaches 10+ commands
  let powerUserUnlock: AchievementDef | null = null;
  if (ctx.history.length + 1 >= 10) {
    powerUserUnlock = unlockAchievement('power-user');
  }

  const finalize = (result: CommandResult, extraUnlock?: AchievementDef | null): CommandResult => {
    if (result.clear || result.close) return result;
    const lines = [...result.lines];
    appendUnlockNotice(lines, extraUnlock ?? null);
    if (powerUserUnlock && powerUserUnlock.id !== extraUnlock?.id) {
      appendUnlockNotice(lines, powerUserUnlock);
    }
    return { ...result, lines };
  };

  switch (cmdRaw) {
    case 'help':
    case '?': {
      const target = args[0]?.toLowerCase();
      if (target) {
        const doc = COMMAND_DOCS.find(
          (d) => d.name === target || d.aliases?.includes(target),
        );
        if (!doc) {
          return finalize({
            lines: [line(`help: 找不到指令 "${target}"。輸入 \`help\` 查看完整清單。`, 'error')],
          });
        }
        return finalize({
          lines: [
            line(`${doc.usage}`, 'accent'),
            line(`  ${doc.summary}`),
            ...(doc.aliases?.length
              ? [line(`  aliases: ${doc.aliases.join(', ')}`, 'muted')]
              : []),
          ],
        });
      }

      const sections: { id: CommandDoc['category']; title: string }[] = [
        { id: 'nav', title: 'NAVIGATION & FILESYSTEM' },
        { id: 'fun', title: 'IDENTITY & FUN' },
        { id: 'site', title: 'SITE INTEGRATIONS' },
      ];
      const lines: TerminalLine[] = [
        line('可用指令一覽（按 Tab 自動補全 · ↑/↓ 切換歷史 · Esc 關閉）', 'muted'),
      ];
      for (const sec of sections) {
        lines.push(blank(), line(`[${sec.title}]`, 'warm'));
        for (const doc of COMMAND_DOCS.filter((d) => d.category === sec.id)) {
          lines.push(line(`  ${padRight(doc.usage, 26)} ${doc.summary}`));
        }
      }
      return finalize({ lines });
    }

    case 'pwd': {
      const normalized = ctx.currentPath.replace(/\/+$/, '') || '/';
      return finalize({ lines: [line(normalized, 'accent')] });
    }

    case 'ls': {
      const section = args[0]?.toLowerCase();
      if (!section) {
        return finalize({
          lines: [
            line('about/      projects/   articles/   tools/', 'accent'),
            line('friends/    contact/    sources/    tracks/', 'accent'),
            line('skills.txt  timeline.txt', 'default'),
            blank(),
            line('提示: 輸入 `ls projects`、`cat about` 或 `cd projects`', 'muted'),
          ],
        });
      }

      if (section === 'projects') {
        return finalize({
          lines: projects.map((p) =>
            line(`${padRight(p.slug, 24)} ${p.title} (${PROJECT_STATUS_LABELS[p.status]})`),
          ),
        });
      }
      if (section === 'articles') {
        return finalize({
          lines: articles.map((a) =>
            line(`${padRight(a.slug, 28)} ${a.publishedAt}  ${a.title}`),
          ),
        });
      }
      if (section === 'tools') {
        return finalize({
          lines: tools.map((t) => line(`${padRight(t.slug, 24)} ${t.version}  ${t.title}`)),
        });
      }
      if (section === 'tracks' || section === 'music') {
        return finalize({
          lines: musicTracks.map((t, idx) =>
            line(`${padRight(String(idx + 1).padStart(2, '0'), 4)} ${t.title} (${t.durationLabel})`),
          ),
        });
      }
      if (section === 'skills') {
        return finalize({
          lines: [line(skills.items.map((s) => s.name).join('  '))],
        });
      }
      if (section === 'friends') {
        return finalize({
          lines: site.friends.items.map((f) => line(`${padRight(f.name, 18)} ${f.href}`)),
        });
      }

      return finalize({
        lines: [line(`ls: 找不到目錄 "${section}"。可用: projects, articles, tools, tracks, skills, friends`, 'error')],
      });
    }

    case 'cd': {
      const rawDest = args[0];
      if (!rawDest || rawDest === '~' || rawDest === '/') {
        ctx.navigateRoute('/');
        return finalize(
          { lines: [line('-> navigated to /', 'success')] },
          unlockAchievement('navigator'),
        );
      }

      if (rawDest === '..') {
        const clean = ctx.currentPath.replace(/\/+$/, '');
        const parent = clean.split('/').slice(0, -1).join('/') || '/';
        const mapped = ROUTE_ALIASES[parent];
        ctx.navigateRoute(mapped ?? '/');
        return finalize(
          { lines: [line(`-> navigated to ${mapped ?? '/'}`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      const normalized = rawDest.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
      const routeMatch = ROUTE_ALIASES[normalized] ?? ROUTE_ALIASES[`/${normalized}`];
      if (routeMatch) {
        ctx.navigateRoute(routeMatch);
        return finalize(
          { lines: [line(`-> navigated to ${routeMatch}`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      if (normalized.startsWith('projects/')) {
        const slug = normalized.slice('projects/'.length);
        const proj = getProjectBySlug(slug);
        if (proj) {
          ctx.navigateProject(proj.slug);
          return finalize(
            { lines: [line(`-> navigated to /projects/${proj.slug} (${proj.title})`, 'success')] },
            unlockAchievement('navigator'),
          );
        }
      }

      if (normalized.startsWith('articles/')) {
        const slug = normalized.slice('articles/'.length);
        const art = getArticleBySlug(slug);
        if (art) {
          ctx.navigateArticle(art.slug);
          return finalize(
            { lines: [line(`-> navigated to /articles/${art.slug} (${art.title})`, 'success')] },
            unlockAchievement('navigator'),
          );
        }
      }

      return finalize({
        lines: [
          line(`cd: 找不到路徑 "${rawDest}"`, 'error'),
          line('可用路由: /, about, projects, articles, tools, friends, contact, sources, now, uses, guestbook, colophon, changelog', 'muted'),
        ],
      });
    }

    case 'open': {
      const query = args[0]?.toLowerCase();
      if (!query) {
        return finalize({
          lines: [
            line('用法: open <slug>', 'muted'),
            line(`作品 slugs: ${projects.map((p) => p.slug).join(', ')}`, 'muted'),
            line(`文章 slugs: ${articles.map((a) => a.slug).join(', ')}`, 'muted'),
          ],
        });
      }

      const exactProject = getProjectBySlug(query);
      if (exactProject) {
        ctx.navigateProject(exactProject.slug);
        return finalize(
          { lines: [line(`-> opening project: ${exactProject.title} (/projects/${exactProject.slug})`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      const exactArticle = getArticleBySlug(query);
      if (exactArticle) {
        ctx.navigateArticle(exactArticle.slug);
        return finalize(
          { lines: [line(`-> opening article: ${exactArticle.title} (/articles/${exactArticle.slug})`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      const exactTool = tools.find((t) => t.slug === query);
      if (exactTool) {
        ctx.navigateRoute('/tools');
        return finalize(
          {
            lines: [
              line(`-> navigated to /tools (${exactTool.title} ${exactTool.version})`, 'success'),
              line(`  ${exactTool.summary}`, 'muted'),
            ],
          },
          unlockAchievement('navigator'),
        );
      }

      const routeMatch = ROUTE_ALIASES[query];
      if (routeMatch) {
        ctx.navigateRoute(routeMatch);
        return finalize(
          { lines: [line(`-> opening ${routeMatch}`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      // Unique prefix match across projects and articles
      const matchedProjects = projects.filter((p) => p.slug.startsWith(query));
      const matchedArticles = articles.filter((a) => a.slug.startsWith(query));
      if (matchedProjects.length === 1 && matchedArticles.length === 0 && matchedProjects[0]) {
        const p = matchedProjects[0];
        ctx.navigateProject(p.slug);
        return finalize(
          { lines: [line(`-> opening project: ${p.title} (/projects/${p.slug})`, 'success')] },
          unlockAchievement('navigator'),
        );
      }
      if (matchedArticles.length === 1 && matchedProjects.length === 0 && matchedArticles[0]) {
        const a = matchedArticles[0];
        ctx.navigateArticle(a.slug);
        return finalize(
          { lines: [line(`-> opening article: ${a.title} (/articles/${a.slug})`, 'success')] },
          unlockAchievement('navigator'),
        );
      }

      return finalize({
        lines: [line(`open: 找不到 "${query}" 對應的作品、文章或工具。試試 \`ls projects\` 或 \`ls articles\`。`, 'error')],
      });
    }

    case 'cat': {
      const target = args[0];
      if (!target) {
        return finalize({
          lines: [
            line('用法: cat <section|slug>', 'muted'),
            line(`可用目標: ${CAT_TARGETS.join(' | ')}`, 'muted'),
          ],
        });
      }
      const cleanTarget = target.replace(/\.txt$/i, '');
      const rendered = renderCatSection(cleanTarget);
      if (!rendered) {
        return finalize({
          lines: [
            line(`cat: 找不到 "${target}"`, 'error'),
            line(`可用目標: ${CAT_TARGETS.join(', ')} 或作品/文章 slug`, 'muted'),
          ],
        });
      }
      return finalize({ lines: rendered });
    }

    case 'whoami': {
      return finalize({
        lines: [
          line(`${profile.name} (${profile.handle})`, 'accent'),
          line(`${profile.subtitle}${profile.location ? ` · ${profile.location}` : ''}`),
          line(`"${profile.hero.headline}" -- ${profile.hero.lead}`, 'muted'),
          line(`email: ${primaryEmailChannel?.copyValue ?? 'N/A'}`, 'muted'),
        ],
      });
    }

    case 'neofetch': {
      const specs = [
        `${profile.handle}@${site.brandWordmark}`,
        '--------------------------',
        `Student : ${profile.subtitle} (${profile.location ?? 'Earth'})`,
        `Stack   : React 19 · Vite · TS · Tailwind v4`,
        `UI      : @base-ui/react · TanStack Router`,
        `Content : ${projects.length} projects · ${articles.length} articles · ${tools.length} tools`,
        `Skills  : ${skills.items.length} items · ${timeline.items.length} timeline events`,
        `Audio   : ${ctx.audio.isPlaying ? `Playing "${ctx.audio.trackTitle}"` : `Idle (${musicTracks.length} tracks)`}`,
        `Theme   : Dark Frosted Glass (#0B0C11 / #9DA4FF)`,
        `Uptime  : ${formatUptime(Date.now() - ctx.sessionStartMs)}`,
      ];

      const rowCount = Math.max(NEOFETCH_CAT.length, specs.length);
      const lines: TerminalLine[] = [];
      for (let i = 0; i < rowCount; i += 1) {
        const art = NEOFETCH_CAT[i] ?? '                     ';
        const info = specs[i] ?? '';
        lines.push(
          line(`${art}  ${info}`, i === 0 ? 'accent' : i < NEOFETCH_CAT.length ? 'ascii' : 'default'),
        );
      }
      return finalize({ lines }, unlockAchievement('sys-inspector'));
    }

    case 'meow': {
      const pick = MEOW_QUOTES[Math.floor(Math.random() * MEOW_QUOTES.length)] ?? MEOW_QUOTES[0];
      if (!pick) return finalize({ lines: [line('meow.')] });
      return finalize(
        {
          lines: [
            line(pick.face, 'accent'),
            line(`  ${pick.text}`),
          ],
        },
        unlockAchievement('curious-cat'),
      );
    }

    case 'fortune': {
      const pick = FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? FORTUNES[0];
      return finalize({
        lines: [line(pick ?? 'Keep it simple, keep it real.', 'warm')],
      });
    }

    case 'matrix': {
      const frames = buildMatrixFrames();
      return finalize(
        {
          lines: frames[frames.length - 1] ?? [],
          stream: {
            intervalMs: 140,
            frames,
          },
        },
        unlockAchievement('matrix-walker'),
      );
    }

    case 'hack': {
      const target = restText || 'mainframe';
      const frames = buildHackFrames(target);
      return finalize(
        {
          lines: frames[frames.length - 1] ?? [],
          stream: {
            intervalMs: 260,
            frames,
          },
        },
        unlockAchievement('code-breaker'),
      );
    }

    case 'calc': {
      if (!restText) {
        return finalize({
          lines: [
            line('用法: calc <expr>', 'muted'),
            line('範例: calc (12 + 8) * 3  |  calc sqrt(144) + 2^5  |  calc sin(pi / 2)', 'muted'),
          ],
        });
      }
      try {
        const val = evaluateMathExpression(restText);
        return finalize(
          { lines: [line(`= ${formatNumber(val)}`, 'accent')] },
          unlockAchievement('math-wizard'),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : '計算失敗';
        return finalize({ lines: [line(`calc error: ${message}`, 'error')] });
      }
    }

    case 'dice':
    case 'roll': {
      const spec = (args[0] ?? '1d6').toLowerCase();
      const match = /^(\d*)d(\d+)([+-]\d+)?$/.exec(spec);
      if (!match) {
        return finalize({
          lines: [line('用法: dice [NdM][+/-K]，例如: dice、dice 2d20、dice 4d6+2', 'error')],
        });
      }
      const count = match[1] ? Number(match[1]) : 1;
      const sides = Number(match[2]);
      const modifier = match[3] ? Number(match[3]) : 0;

      if (count < 1 || count > 50) {
        return finalize({ lines: [line('骰子數量需介於 1 到 50 之間。', 'error')] });
      }
      if (sides < 2 || sides > 1000) {
        return finalize({ lines: [line('骰子面數需介於 2 到 1000 之間。', 'error')] });
      }

      const rolls: number[] = [];
      for (let i = 0; i < count; i += 1) {
        rolls.push(1 + Math.floor(Math.random() * sides));
      }
      const sum = rolls.reduce((acc, v) => acc + v, 0);
      const total = sum + modifier;
      const modText = modifier === 0 ? '' : modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`;
      const lines: TerminalLine[] = [
        line(`[DICE ${count}d${sides}${modText}] -> [${rolls.join(', ')}]${modText} = ${total}`, 'accent'),
      ];
      if (count === 1 && sides === 20 && rolls[0] === 20) {
        lines.push(line('  CRITICAL 20! 大成功。', 'warm'));
      } else if (count === 1 && sides === 20 && rolls[0] === 1) {
        lines.push(line('  NAT 1... 大失敗，但至少沒把 prod 搞壞。', 'muted'));
      }
      return finalize({ lines }, unlockAchievement('lucky-roller'));
    }

    case 'coin':
    case 'flip': {
      const heads = Math.random() < 0.5;
      const face = heads ? 'HEADS (正面)' : 'TAILS (反面)';
      return finalize(
        {
          lines: [
            line('   .-----.   ', 'ascii'),
            line(heads ? '  /  (H)  \\  ' : '  /  (T)  \\  ', 'accent'),
            line('   \'-----\'   ', 'ascii'),
            line(`-> ${face}`, 'accent'),
          ],
        },
        unlockAchievement('lucky-roller'),
      );
    }

    case 'date': {
      const now = new Date();
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const formatted = new Intl.DateTimeFormat('zh-TW', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);
      return finalize({
        lines: [
          line(`${formatted} (${tz})`, 'accent'),
          line(`ISO: ${now.toISOString()}`, 'muted'),
        ],
      });
    }

    case 'uptime': {
      const elapsed = Date.now() - ctx.sessionStartMs;
      const viewport =
        typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown';
      return finalize({
        lines: [
          line(`session uptime : ${formatUptime(elapsed)}`, 'accent'),
          line(`current route  : ${ctx.currentPath}`, 'muted'),
          line(`viewport       : ${viewport}`, 'muted'),
          line(`commands run   : ${ctx.history.length + 1}`, 'muted'),
        ],
      });
    }

    case 'music': {
      const sub = args[0]?.toLowerCase();
      if (!sub || sub === 'status') {
        return finalize({ lines: renderMusicStatus(ctx.audio) });
      }
      if (sub === 'play') {
        const idxArg = args[1] ? Number(args[1]) : NaN;
        if (Number.isInteger(idxArg) && idxArg >= 1 && idxArg <= musicTracks.length) {
          ctx.audio.selectTrack(idxArg - 1, true);
          const picked = musicTracks[idxArg - 1];
          return finalize(
            { lines: [line(`-> playing #${idxArg}: ${picked?.title ?? ''}`, 'success')] },
            unlockAchievement('dj-booth'),
          );
        }
        ctx.audio.play();
        return finalize(
          { lines: [line(`-> playing: ${ctx.audio.trackTitle}`, 'success')] },
          unlockAchievement('dj-booth'),
        );
      }
      if (sub === 'pause' || sub === 'stop') {
        ctx.audio.pause();
        return finalize(
          { lines: [line(`-> paused: ${ctx.audio.trackTitle}`, 'muted')] },
          unlockAchievement('dj-booth'),
        );
      }
      if (sub === 'toggle') {
        ctx.audio.togglePlay();
        return finalize(
          { lines: [line(ctx.audio.isPlaying ? '-> paused playback' : `-> playing: ${ctx.audio.trackTitle}`, 'success')] },
          unlockAchievement('dj-booth'),
        );
      }
      if (sub === 'next') {
        ctx.audio.nextTrack();
        const nextIdx = (ctx.audio.trackIndex + 1) % Math.max(1, musicTracks.length);
        return finalize(
          { lines: [line(`-> next track: ${musicTracks[nextIdx]?.title ?? ''}`, 'success')] },
          unlockAchievement('dj-booth'),
        );
      }
      if (sub === 'prev') {
        ctx.audio.prevTrack();
        const prevIdx =
          (ctx.audio.trackIndex - 1 + musicTracks.length) % Math.max(1, musicTracks.length);
        return finalize(
          { lines: [line(`-> previous track: ${musicTracks[prevIdx]?.title ?? ''}`, 'success')] },
          unlockAchievement('dj-booth'),
        );
      }
      if (sub === 'tracks' || sub === 'list') {
        return finalize({ lines: renderTracksList(ctx.audio) });
      }

      return finalize({
        lines: [line(`music: 未知子指令 "${sub}"。可用: status, play [n], pause, toggle, next, prev, tracks`, 'error')],
      });
    }

    case 'play': {
      const idxArg = args[0] ? Number(args[0]) : NaN;
      if (args[0] && (!Number.isInteger(idxArg) || idxArg < 1 || idxArg > musicTracks.length)) {
        return finalize({
          lines: [line(`play: 曲目編號需介於 1 到 ${musicTracks.length} 之間。`, 'error')],
        });
      }
      if (Number.isInteger(idxArg)) {
        ctx.audio.selectTrack(idxArg - 1, true);
        const picked = musicTracks[idxArg - 1];
        return finalize(
          { lines: [line(`-> playing #${idxArg}: ${picked?.title ?? ''}`, 'success')] },
          unlockAchievement('dj-booth'),
        );
      }
      ctx.audio.play();
      return finalize(
        { lines: [line(`-> playing: ${ctx.audio.trackTitle}`, 'success')] },
        unlockAchievement('dj-booth'),
      );
    }

    case 'pause': {
      ctx.audio.pause();
      return finalize(
        { lines: [line(`-> paused: ${ctx.audio.trackTitle}`, 'muted')] },
        unlockAchievement('dj-booth'),
      );
    }

    case 'next': {
      ctx.audio.nextTrack();
      const nextIdx = (ctx.audio.trackIndex + 1) % Math.max(1, musicTracks.length);
      return finalize(
        { lines: [line(`-> next track: ${musicTracks[nextIdx]?.title ?? ''}`, 'success')] },
        unlockAchievement('dj-booth'),
      );
    }

    case 'prev': {
      ctx.audio.prevTrack();
      const prevIdx =
        (ctx.audio.trackIndex - 1 + musicTracks.length) % Math.max(1, musicTracks.length);
      return finalize(
        { lines: [line(`-> previous track: ${musicTracks[prevIdx]?.title ?? ''}`, 'success')] },
        unlockAchievement('dj-booth'),
      );
    }

    case 'tracks': {
      return finalize({ lines: renderTracksList(ctx.audio) });
    }

    case 'copy': {
      const target = (args[0] ?? '').toLowerCase();
      if (!target || target === 'email' || target === 'mail') {
        const email = primaryEmailChannel?.copyValue;
        if (!email) {
          return finalize({ lines: [line('copy: 尚未設定聯絡信箱。', 'error')] });
        }
        const ok = await ctx.copyToClipboard(email, '電子郵件');
        if (!ok) {
          return finalize({ lines: [line(`copy: 無法寫入剪貼簿，信箱為 ${email}`, 'error')] });
        }
        return finalize(
          { lines: [line(`[COPIED] ${email}`, 'success')] },
          unlockAchievement('contact-grab'),
        );
      }

      const channel = profile.contact.channels.find(
        (c) => c.id.toLowerCase() === target || c.label.toLowerCase() === target,
      );
      if (channel) {
        const value = channel.copyValue ?? channel.href ?? channel.displayText;
        const ok = await ctx.copyToClipboard(value, channel.label);
        if (!ok) {
          return finalize({ lines: [line(`copy: 無法寫入剪貼簿，內容為 ${value}`, 'error')] });
        }
        return finalize({ lines: [line(`[COPIED] ${value}`, 'success')] });
      }

      return finalize({
        lines: [
          line(`copy: 不支援 "${target}"。試試 \`copy email\`、\`copy github\` 或 \`copy instagram\``, 'error'),
        ],
      });
    }

    case 'snake': {
      unlockAchievement('arcade-hopper');
      ctx.navigateRawPath('/404-snake');
      return {
        lines: [line('-> launching /404-snake...', 'success')],
        close: true,
      };
    }

    case 'achievements':
    case 'ach': {
      const unlocked = readUnlockedAchievements();
      const count = unlocked.size;
      const total = ACHIEVEMENTS.length;
      const lines: TerminalLine[] = [
        line(`# Terminal Achievements  ${renderProgressBar(count / total, 18)} ${count}/${total}`, 'accent'),
        blank(),
      ];
      for (const a of ACHIEVEMENTS) {
        const done = unlocked.has(a.id);
        if (done) {
          lines.push(line(`  [X] ${padRight(a.title, 20)} ${a.description}`, 'success'));
        } else {
          lines.push(line(`  [ ] ${padRight(a.title, 20)} 提示: ${a.hint}`, 'muted'));
        }
      }
      return finalize({ lines });
    }

    case 'history': {
      if (ctx.history.length === 0) {
        return finalize({ lines: [line('(尚無歷史紀錄)', 'muted')] });
      }
      return finalize({
        lines: ctx.history.map((cmd, i) =>
          line(`  ${String(i + 1).padStart(3, ' ')}  ${cmd}`, 'muted'),
        ),
      });
    }

    case 'clear':
    case 'cls': {
      return { lines: [], clear: true };
    }

    case 'exit':
    case 'quit':
    case 'q': {
      return { lines: [], close: true };
    }

    default: {
      return finalize({
        lines: [
          line(`command not found: ${cmdRaw}`, 'error'),
          line('輸入 `help` 查看所有可用指令，或按 Tab 補全。', 'muted'),
        ],
      });
    }
  }
}

function renderTracksList(audio: TerminalAudioBridge): TerminalLine[] {
  const lines: TerminalLine[] = [
    line(`# ${home.music.heading} (${musicTracks.length} 首) -- 輸入 \`play <編號>\` 播放`, 'accent'),
    blank(),
  ];
  musicTracks.forEach((t, idx) => {
    const active = idx === audio.trackIndex;
    const marker = active ? (audio.isPlaying ? '[PLAYING]' : '[LOADED] ') : '         ';
    const artist = t.artist ? ` -- ${t.artist}` : '';
    lines.push(
      line(
        `${marker} ${idx + 1}. ${t.title}${artist} (${t.durationLabel})`,
        active ? 'accent' : 'default',
      ),
    );
  });
  return lines;
}

// --- Tab Autocomplete ---

export interface AutocompleteResult {
  completed: string;
  suggestions: string[];
}

function longestCommonPrefix(values: readonly string[]): string {
  if (values.length === 0) return '';
  let prefix = values[0] ?? '';
  for (let i = 1; i < values.length; i += 1) {
    const item = values[i] ?? '';
    while (prefix.length > 0 && !item.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

const ALL_COMMAND_NAMES: readonly string[] = COMMAND_DOCS.map((d) => d.name);

function getArgCandidates(cmd: string): string[] {
  switch (cmd) {
    case 'cd':
      return [
        '/',
        'about',
        'projects',
        'articles',
        'tools',
        'friends',
        'contact',
        'sources',
        'colophon',
        'changelog',
        'now',
        'uses',
        'guestbook',
        '..',
        ...projects.map((p) => `projects/${p.slug}`),
        ...articles.map((a) => `articles/${a.slug}`),
      ];
    case 'open':
      return [
        ...projects.map((p) => p.slug),
        ...articles.map((a) => a.slug),
        ...tools.map((t) => t.slug),
        'about',
        'projects',
        'articles',
        'tools',
        'friends',
        'contact',
        'sources',
        'colophon',
        'changelog',
        'now',
        'uses',
        'guestbook',
      ];
    case 'cat':
      return [
        ...CAT_TARGETS,
        ...projects.map((p) => p.slug),
        ...articles.map((a) => a.slug),
      ];
    case 'ls':
      return ['projects', 'articles', 'tools', 'tracks', 'skills', 'friends'];
    case 'copy':
      return ['email', ...profile.contact.channels.map((c) => c.id.toLowerCase())];
    case 'music':
      return ['status', 'play', 'pause', 'toggle', 'next', 'prev', 'tracks'];
    case 'play':
      return musicTracks.map((_, idx) => String(idx + 1));
    case 'help':
      return [...ALL_COMMAND_NAMES];
    case 'hack':
      return [...HACK_PRESETS];
    default:
      return [];
  }
}

export function getAutocomplete(input: string): AutocompleteResult {
  const leading = input.trimStart();
  if (!leading) {
    return { completed: input, suggestions: [...QUICK_HINT_COMMANDS] };
  }

  const hasSpace = /\s/.test(leading);
  if (!hasSpace) {
    const lower = leading.toLowerCase();
    const matches = ALL_COMMAND_NAMES.filter((name) => name.startsWith(lower));
    if (matches.length === 0) return { completed: input, suggestions: [] };
    if (matches.length === 1 && matches[0]) {
      const noArgCmds = new Set([
        'pwd',
        'whoami',
        'neofetch',
        'meow',
        'fortune',
        'matrix',
        'coin',
        'date',
        'uptime',
        'pause',
        'next',
        'prev',
        'tracks',
        'snake',
        'achievements',
        'history',
        'clear',
        'exit',
      ]);
      const suffix = noArgCmds.has(matches[0]) ? '' : ' ';
      return { completed: `${matches[0]}${suffix}`, suggestions: [] };
    }
    const lcp = longestCommonPrefix(matches);
    return {
      completed: lcp.length > lower.length ? lcp : input,
      suggestions: matches.slice(0, 8),
    };
  }

  // Completing the first argument
  const firstSpaceIdx = leading.search(/\s/);
  const cmd = leading.slice(0, firstSpaceIdx).toLowerCase();
  const afterCmd = leading.slice(firstSpaceIdx + 1);
  // Don't try to autocomplete past a second space
  if (/\s/.test(afterCmd.trimStart())) {
    return { completed: input, suggestions: [] };
  }

  const argPrefix = afterCmd.trimStart().toLowerCase();
  const candidates = Array.from(new Set(getArgCandidates(cmd)));
  const matches = candidates.filter((c) => c.toLowerCase().startsWith(argPrefix));
  if (matches.length === 0) return { completed: input, suggestions: [] };

  if (matches.length === 1 && matches[0]) {
    return { completed: `${cmd} ${matches[0]}`, suggestions: [] };
  }

  const lcp = longestCommonPrefix(matches.map((m) => m.toLowerCase()));
  const nextCompleted =
    lcp.length > argPrefix.length ? `${cmd} ${lcp}` : input;
  return {
    completed: nextCompleted,
    suggestions: matches.slice(0, 8),
  };
}

// Re-export helper so callers don't need extra imports
export { formatTrackTime as formatTrackTimeSafe };
