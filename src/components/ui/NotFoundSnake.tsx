import { useNavigate } from '@tanstack/react-router';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { InternalAction } from '@/components/ui/ActionLink';
import { Button } from '@/components/ui/Button';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { articles, projects } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';
type EndReason = 'wall' | 'self' | 'win' | null;

interface Point {
  x: number;
  y: number;
}

interface PortalTarget {
  to: '/articles/$slug' | '/projects/$slug';
  params: { slug: string };
}

const GRID_SIZE = 18;
const BASE_TICK_MS = 135;
const MIN_TICK_MS = 82;
const SWIPE_THRESHOLD_PX = 24;
const HIGH_SCORE_STORAGE_KEY = 'notfound-snake-high-score';

const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

function createInitialSnake(): Point[] {
  const mid = Math.floor(GRID_SIZE / 2);
  return [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
}

function spawnFood(occupied: readonly Point[]): Point | null {
  const occupiedKeys = new Set(occupied.map((pt) => `${pt.x},${pt.y}`));
  const freeCells: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (!occupiedKeys.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (freeCells.length === 0) {
    return null;
  }
  return freeCells[Math.floor(Math.random() * freeCells.length)] ?? null;
}

function readStoredHighScore(): number {
  if (typeof window === 'undefined') {
    return 0;
  }
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredHighScore(score: number): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage failures in private browsing or restricted contexts.
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    setReduced(query.matches);
    query.addEventListener('change', handleChange);
    return () => {
      query.removeEventListener('change', handleChange);
    };
  }, []);

  return reduced;
}

function buildPortalPool(): PortalTarget[] {
  const publishedArticles = articles
    .filter((item) => !item.draft)
    .map<PortalTarget>((item) => ({
      to: '/articles/$slug',
      params: { slug: item.slug },
    }));

  const publishedProjects = projects
    .filter((item) => !item.draft)
    .map<PortalTarget>((item) => ({
      to: '/projects/$slug',
      params: { slug: item.slug },
    }));

  const combined = [...publishedArticles, ...publishedProjects];
  if (combined.length > 0) {
    return combined;
  }

  return [
    ...articles.map<PortalTarget>((item) => ({
      to: '/articles/$slug',
      params: { slug: item.slug },
    })),
    ...projects.map<PortalTarget>((item) => ({
      to: '/projects/$slug',
      params: { slug: item.slug },
    })),
  ];
}

function readCanvasPalette() {
  if (typeof window === 'undefined') {
    return {
      canvas: '#0B0C11',
      accent: '#9DA4FF',
      ink: '#F2F4FA',
      rule: 'rgba(255, 255, 255, 0.055)',
    };
  }
  const styles = window.getComputedStyle(document.documentElement);
  const canvas = styles.getPropertyValue('--theme-canvas').trim() || '#0B0C11';
  const accent = styles.getPropertyValue('--theme-accent').trim() || '#9DA4FF';
  const ink = styles.getPropertyValue('--theme-ink').trim() || '#F2F4FA';
  return {
    canvas,
    accent,
    ink,
    rule: 'rgba(255, 255, 255, 0.055)',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawCatHead(
  ctx: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  cellSize: number,
  direction: Direction,
  inkColor: string,
  canvasColor: string,
): void {
  const pad = Math.max(1.5, cellSize * 0.1);
  const size = cellSize - pad * 2;
  const cx = cellX + cellSize / 2;
  const cy = cellY + cellSize / 2;

  ctx.save();
  ctx.translate(cx, cy);

  let angle = 0;
  if (direction === 'RIGHT') angle = Math.PI / 2;
  else if (direction === 'DOWN') angle = Math.PI;
  else if (direction === 'LEFT') angle = -Math.PI / 2;
  ctx.rotate(angle);

  const half = size / 2;
  const earWidth = size * 0.34;
  const earHeight = size * 0.3;

  // Geometric cat ears oriented toward the movement heading
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.moveTo(-half + size * 0.06, -half + size * 0.24);
  ctx.lineTo(-half + size * 0.14, -half - earHeight * 0.55);
  ctx.lineTo(-half + earWidth + size * 0.08, -half + size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(half - size * 0.06, -half + size * 0.24);
  ctx.lineTo(half - size * 0.14, -half - earHeight * 0.55);
  ctx.lineTo(half - earWidth - size * 0.08, -half + size * 0.16);
  ctx.closePath();
  ctx.fill();

  // Head body
  drawRoundedRect(ctx, -half, -half + size * 0.06, size, size * 0.94, size * 0.28);
  ctx.fill();

  // Subtle dark eyes
  ctx.fillStyle = canvasColor;
  const eyeRadius = Math.max(1.2, size * 0.085);
  const eyeOffsetX = size * 0.2;
  const eyeOffsetY = -size * 0.06;
  ctx.beginPath();
  ctx.arc(-eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
  ctx.arc(eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function NotFoundSnake() {
  usePageTitle('找不到這個頁面');

  const navigate = useNavigate();
  const prefersReducedMotion = usePrefersReducedMotion();

  const [status, setStatus] = useState<GameStatus>('idle');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => readStoredHighScore());
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [endReason, setEndReason] = useState<EndReason>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasSizeRef = useRef<number>(360);

  const snakeRef = useRef<Point[]>(createInitialSnake());
  const directionRef = useRef<Direction>('RIGHT');
  const directionQueueRef = useRef<Direction[]>([]);
  const foodRef = useRef<Point | null>(spawnFood(snakeRef.current));
  const statusRef = useRef<GameStatus>(status);
  const scoreRef = useRef<number>(score);
  const highScoreRef = useRef<number>(highScore);
  const touchStartRef = useRef<Point | null>(null);

  statusRef.current = status;
  scoreRef.current = score;
  highScoreRef.current = highScore;

  const renderBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const logicalSize = canvasSizeRef.current;
    const pixelSize = Math.max(1, Math.floor(logicalSize * dpr));

    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const palette = readCanvasPalette();
    const cellSize = logicalSize / GRID_SIZE;

    // Canvas backdrop
    ctx.fillStyle = palette.canvas;
    ctx.fillRect(0, 0, logicalSize, logicalSize);

    // Subtle 1px editorial grid
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < GRID_SIZE; i += 1) {
      const pos = Math.round(i * cellSize) + 0.5;
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, logicalSize);
      ctx.moveTo(0, pos);
      ctx.lineTo(logicalSize, pos);
    }
    ctx.stroke();

    // Food node (starlight diamond)
    const food = foodRef.current;
    if (food) {
      const fx = food.x * cellSize + cellSize / 2;
      const fy = food.y * cellSize + cellSize / 2;
      const radius = cellSize * 0.28;

      ctx.save();
      ctx.fillStyle = 'rgba(157, 164, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(fx, fy, cellSize * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(fx, fy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, -radius, -radius, radius * 2, radius * 2, radius * 0.35);
      ctx.fill();
      ctx.restore();
    }

    // Snake body segments (tail to head)
    const snake = snakeRef.current;
    const total = snake.length;
    for (let i = total - 1; i >= 1; i -= 1) {
      const segment = snake[i];
      if (!segment) continue;
      const progress = total > 1 ? 1 - i / total : 1;
      const alpha = 0.28 + progress * 0.64;
      const inset = Math.max(2, cellSize * 0.14);
      const segSize = cellSize - inset * 2;

      ctx.fillStyle = `rgba(157, 164, 255, ${alpha.toFixed(3)})`;
      drawRoundedRect(
        ctx,
        segment.x * cellSize + inset,
        segment.y * cellSize + inset,
        segSize,
        segSize,
        segSize * 0.28,
      );
      ctx.fill();
    }

    // Cat head
    const head = snake[0];
    if (head) {
      drawCatHead(
        ctx,
        head.x * cellSize,
        head.y * cellSize,
        cellSize,
        directionRef.current,
        palette.ink,
        palette.canvas,
      );
    }

    ctx.restore();
  }, []);

  const resetGame = useCallback(
    (autoStart: boolean) => {
      const freshSnake = createInitialSnake();
      snakeRef.current = freshSnake;
      directionRef.current = 'RIGHT';
      directionQueueRef.current = [];
      foodRef.current = spawnFood(freshSnake);
      setScore(0);
      setIsNewRecord(false);
      setEndReason(null);
      setStatus(autoStart ? 'playing' : 'idle');
      renderBoard();
    },
    [renderBoard],
  );

  const enqueueDirection = useCallback(
    (nextDir: Direction) => {
      if (prefersReducedMotion) return;

      if (statusRef.current === 'idle') {
        if (nextDir !== OPPOSITE_DIRECTION[directionRef.current]) {
          directionQueueRef.current = [nextDir];
        }
        setStatus('playing');
        return;
      }

      if (statusRef.current !== 'playing') {
        return;
      }

      const queue = directionQueueRef.current;
      const lastPlanned = queue.at(-1) ?? directionRef.current;
      if (nextDir === lastPlanned || nextDir === OPPOSITE_DIRECTION[lastPlanned]) {
        return;
      }
      if (queue.length < 2) {
        queue.push(nextDir);
      }
    },
    [prefersReducedMotion],
  );

  const togglePause = useCallback(() => {
    if (prefersReducedMotion) return;
    if (statusRef.current === 'playing') {
      setStatus('paused');
    } else if (statusRef.current === 'paused') {
      setStatus('playing');
    } else if (statusRef.current === 'idle') {
      setStatus('playing');
    } else if (statusRef.current === 'gameover') {
      resetGame(true);
    }
  }, [prefersReducedMotion, resetGame]);

  // Keep canvas crisp on resize
  useEffect(() => {
    if (prefersReducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const width = Math.floor(stage.clientWidth);
      if (width > 0) {
        canvasSizeRef.current = width;
        renderBoard();
      }
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => {
      observer.disconnect();
    };
  }, [prefersReducedMotion, renderBoard]);

  // Game tick loop
  useEffect(() => {
    if (prefersReducedMotion || status !== 'playing') {
      return;
    }

    const tickMs = Math.max(MIN_TICK_MS, BASE_TICK_MS - score * 2);
    const timer = window.setInterval(() => {
      const queued = directionQueueRef.current.shift();
      if (queued && queued !== OPPOSITE_DIRECTION[directionRef.current]) {
        directionRef.current = queued;
      }

      const currentSnake = snakeRef.current;
      const head = currentSnake[0];
      if (!head) return;

      const delta = DIRECTION_VECTORS[directionRef.current];
      const nextHead: Point = {
        x: head.x + delta.x,
        y: head.y + delta.y,
      };

      // Wall collision
      if (
        nextHead.x < 0 ||
        nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 ||
        nextHead.y >= GRID_SIZE
      ) {
        setEndReason('wall');
        setStatus('gameover');
        renderBoard();
        return;
      }

      const currentFood = foodRef.current;
      const willEat =
        currentFood !== null &&
        nextHead.x === currentFood.x &&
        nextHead.y === currentFood.y;

      // Self collision (tail vacates unless eating)
      const bodyToCheck = willEat ? currentSnake : currentSnake.slice(0, -1);
      const hitSelf = bodyToCheck.some(
        (segment) => segment.x === nextHead.x && segment.y === nextHead.y,
      );
      if (hitSelf) {
        setEndReason('self');
        setStatus('gameover');
        renderBoard();
        return;
      }

      const nextSnake = [nextHead, ...currentSnake];
      if (!willEat) {
        nextSnake.pop();
      }
      snakeRef.current = nextSnake;

      if (willEat) {
        const nextScore = scoreRef.current + 1;
        setScore(nextScore);
        if (nextScore > highScoreRef.current) {
          setHighScore(nextScore);
          setIsNewRecord(true);
          writeStoredHighScore(nextScore);
        }

        const nextFood = spawnFood(nextSnake);
        foodRef.current = nextFood;
        if (!nextFood) {
          setEndReason('win');
          setStatus('gameover');
        }
      }

      renderBoard();
    }, tickMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [prefersReducedMotion, renderBoard, score, status]);

  // Keyboard controls (Arrow keys + WASD + Space/P + R)
  useEffect(() => {
    if (prefersReducedMotion) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          event.preventDefault();
          enqueueDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          event.preventDefault();
          enqueueDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          event.preventDefault();
          enqueueDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          event.preventDefault();
          enqueueDirection('RIGHT');
          break;
        case ' ':
        case 'p':
        case 'P':
          event.preventDefault();
          togglePause();
          break;
        case 'r':
        case 'R':
          event.preventDefault();
          resetGame(true);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enqueueDirection, prefersReducedMotion, resetGame, togglePause]);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX && Math.abs(dy) < SWIPE_THRESHOLD_PX) {
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      enqueueDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      enqueueDirection(dy > 0 ? 'DOWN' : 'UP');
    }
  };

  const handleRandomPortal = () => {
    const pool = buildPortalPool();
    const target = pool[Math.floor(Math.random() * pool.length)];
    document.documentElement.dataset.navDirection = 'neutral';
    if (!target) {
      void navigate({ to: '/' });
      return;
    }
    void navigate({ to: target.to, params: target.params });
  };

  const statusMeta = prefersReducedMotion
    ? { label: 'STATIC MODE', dotClass: 'bg-muted' }
    : status === 'playing'
      ? { label: 'EXPLORING', dotClass: 'bg-accent' }
      : status === 'paused'
        ? { label: 'PAUSED', dotClass: 'bg-muted' }
        : status === 'gameover'
          ? { label: endReason === 'win' ? 'COMPLETE' : 'SIGNAL LOST', dotClass: 'bg-ink' }
          : { label: 'READY', dotClass: 'bg-accent/70' };

  const gameoverMessage =
    endReason === 'win'
      ? '小貓收集完所有星點了'
      : endReason === 'self'
        ? '小貓不小心絆到自己的尾巴了'
        : '小貓撞到了網格邊界';

  return (
    <PageContainer className="py-10 sm:py-16 lg:py-20">
      <div className="grid grid-cols-1 gap-10 border-t border-rule pt-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        {/* Left editorial column */}
        <div className="space-y-6 lg:col-span-5">
          <div className="flex items-center gap-3.5">
            <CatAvatar size="md" rounded="squircle" />
            <div className="min-w-0 space-y-0.5">
              <p className="m-0 font-mono text-xs font-semibold tracking-wider text-accent uppercase">
                404 · Route Not Found
              </p>
              <p className="m-0 font-mono text-xs text-muted">
                迷路的貓咪正在網格裡徘徊
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="m-0 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              找不到這個頁面
            </h1>
            <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-base">
              你開啟的網址可能已經移動、更名或不存在。離開前，可以帶迷路的小貓在暗色網格裡收集星點，或透過下方傳送門前往其他內容。
            </p>
          </div>

          {!prefersReducedMotion ? (
            <dl className="m-0 grid grid-cols-2 divide-x divide-rule border-y border-rule py-4">
              <div className="pr-4">
                <dt className="font-mono text-[11px] tracking-wider text-muted uppercase">
                  Score
                </dt>
                <dd className="m-0 mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                  {score}
                </dd>
              </div>
              <div className="pl-4">
                <dt className="font-mono text-[11px] tracking-wider text-muted uppercase">
                  Best
                </dt>
                <dd className="m-0 mt-1 flex items-baseline gap-2 font-mono text-2xl font-semibold text-accent tabular-nums">
                  <span>{highScore}</span>
                  {isNewRecord ? (
                    <span className="font-mono text-[11px] font-medium text-ink-secondary">
                      NEW
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>
          ) : null}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button variant="primary" render={<InternalAction to="/" />}>
              <AppIcon name="arrow-left" className="size-4" />
              <span>回到首頁</span>
            </Button>
            <Button variant="secondary" render={<InternalAction to="/projects" />}>
              <span>瀏覽作品集</span>
            </Button>
            <Button variant="outline" onClick={handleRandomPortal}>
              <AppIcon name="sparkles" className="size-4" />
              <span>隨機傳送門</span>
            </Button>
          </div>

          {!prefersReducedMotion ? (
            <p className="m-0 hidden font-mono text-[11px] leading-relaxed text-muted sm:block">
              方向鍵 / WASD 移動 · Space / P 暫停 · R 重新開始
            </p>
          ) : null}
        </div>

        {/* Right interactive stage */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-rule bg-surface-solid/80">
            <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
              <div className="flex items-center gap-2 font-mono text-xs text-ink-secondary">
                <span className={cn('size-1.5 rounded-full', statusMeta.dotClass)} />
                <span>{statusMeta.label}</span>
                <span className="text-muted">·</span>
                <span className="text-muted">LOST-CAT GRID</span>
              </div>

              {!prefersReducedMotion ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label={status === 'playing' ? '暫停遊戲' : '開始或繼續遊戲'}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-rule bg-surface-subtle px-2.5 py-1 font-mono text-xs text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink"
                  >
                    {status === 'playing' ? (
                      <>
                        <Pause className="size-3.5" aria-hidden="true" />
                        <span>暫停</span>
                      </>
                    ) : (
                      <>
                        <Play className="size-3.5" aria-hidden="true" />
                        <span>{status === 'paused' ? '繼續' : '開始'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame(true)}
                    aria-label="重新開始遊戲"
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-rule bg-surface-subtle px-2.5 py-1 font-mono text-xs text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>重來</span>
                  </button>
                </div>
              ) : null}
            </div>

            {prefersReducedMotion ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-5 bg-canvas px-6 py-12 text-center">
                <div className="relative flex items-center justify-center rounded-2xl border border-rule bg-surface-solid p-5">
                  <CatAvatar size="lg" rounded="squircle" />
                </div>
                <div className="max-w-sm space-y-2">
                  <p className="m-0 font-mono text-xs tracking-wider text-accent uppercase">
                    Reduced Motion Active
                  </p>
                  <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                    已偵測到系統「減少動態效果」偏好設定，迷路小貓遊戲已切換為靜態模式。你可以直接使用左側按鈕返回首頁或開啟隨機傳送門。
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 sm:p-4">
                <div
                  ref={stageRef}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className="relative mx-auto aspect-square w-full max-w-[440px] touch-none overflow-hidden rounded-lg border border-rule bg-canvas"
                >
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`迷路小貓貪食蛇遊戲畫布，目前分數 ${score}，最高分 ${highScore}`}
                    className="block size-full"
                  />

                  {status === 'idle' ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas/80 p-6 text-center backdrop-blur-xs">
                      <CatAvatar size="md" rounded="squircle" />
                      <div className="space-y-1">
                        <p className="m-0 font-serif text-lg font-semibold text-ink">
                          帶小貓走出 404 網格
                        </p>
                        <p className="m-0 font-mono text-xs text-muted">
                          按方向鍵 / WASD 或滑動即可開始
                        </p>
                      </div>
                      <Button variant="primary" size="sm" onClick={() => setStatus('playing')}>
                        <Play className="size-3.5" aria-hidden="true" />
                        <span>開始遊戲</span>
                      </Button>
                    </div>
                  ) : null}

                  {status === 'paused' ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas/80 p-6 text-center backdrop-blur-xs">
                      <div className="space-y-1">
                        <p className="m-0 font-mono text-xs tracking-wider text-accent uppercase">
                          Paused
                        </p>
                        <p className="m-0 font-serif text-xl font-semibold text-ink">
                          小貓正在原地休息
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button variant="primary" size="sm" onClick={() => setStatus('playing')}>
                          <Play className="size-3.5" aria-hidden="true" />
                          <span>繼續</span>
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => resetGame(true)}>
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                          <span>重新開始</span>
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {status === 'gameover' ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas/85 p-6 text-center backdrop-blur-xs">
                      <div className="space-y-1.5">
                        <p className="m-0 font-mono text-xs tracking-wider text-accent uppercase">
                          {endReason === 'win' ? 'Grid Cleared' : 'Game Over'}
                        </p>
                        <p className="m-0 font-serif text-xl font-semibold text-ink">
                          {gameoverMessage}
                        </p>
                        <p className="m-0 font-mono text-xs text-ink-secondary tabular-nums">
                          本次分數 {score} · 最高紀錄 {highScore}
                        </p>
                      </div>
                      <Button variant="primary" size="sm" onClick={() => resetGame(true)}>
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>再玩一次</span>
                      </Button>
                    </div>
                  ) : null}
                </div>

                {/* Mobile touch D-pad */}
                <div
                  aria-label="方向控制鍵盤"
                  className="mx-auto mt-4 grid w-fit grid-cols-3 gap-2 md:hidden"
                >
                  <div />
                  <button
                    type="button"
                    onClick={() => enqueueDirection('UP')}
                    aria-label="向上移動"
                    className="inline-flex size-12 items-center justify-center rounded-lg border border-rule bg-surface-subtle text-ink transition-transform active:scale-95 active:border-accent"
                  >
                    <ChevronUp className="size-5" aria-hidden="true" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => enqueueDirection('LEFT')}
                    aria-label="向左移動"
                    className="inline-flex size-12 items-center justify-center rounded-lg border border-rule bg-surface-subtle text-ink transition-transform active:scale-95 active:border-accent"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueDirection('DOWN')}
                    aria-label="向下移動"
                    className="inline-flex size-12 items-center justify-center rounded-lg border border-rule bg-surface-subtle text-ink transition-transform active:scale-95 active:border-accent"
                  >
                    <ChevronDown className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueDirection('RIGHT')}
                    aria-label="向右移動"
                    className="inline-flex size-12 items-center justify-center rounded-lg border border-rule bg-surface-subtle text-ink transition-transform active:scale-95 active:border-accent"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
