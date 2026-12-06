import { useEffect, useMemo, useRef, useState } from 'react';
import { InlineRichText } from '@/components/articles/InlineRichText';
import { Button } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import type { ArticleBlock } from '@/content/schemas';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { AppIcon } from '@/lib/icons';

type PdfEofLabProps = Extract<ArticleBlock, { type: 'lab-pdf-eof' }>;
type PdfHashLabProps = Extract<ArticleBlock, { type: 'lab-pdf-hash' }>;
type HashcatMaskLabProps = Extract<ArticleBlock, { type: 'lab-hashcat-mask' }>;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function PdfEofTrimmerLab({
  title,
  description,
  fileName,
  cleanFileName,
  payloadHex,
  payloadAscii,
  paddingCount,
  errorText,
  successText,
  actionLabel,
  resetLabel,
}: PdfEofLabProps) {
  const totalBytes = payloadHex.length + paddingCount;
  const [visibleCount, setVisibleCount] = useState(totalBytes);
  const [scanIndex, setScanIndex] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const isTrimmed = visibleCount === payloadHex.length && scanIndex === null;
  const isScanning = scanIndex !== null;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  function handleTrim() {
    if (isTrimmed || isScanning) return;

    if (prefersReducedMotion()) {
      setVisibleCount(payloadHex.length);
      setScanIndex(null);
      return;
    }

    let cursor = totalBytes - 1;
    setScanIndex(cursor);

    timerRef.current = window.setInterval(() => {
      if (cursor > payloadHex.length) {
        setVisibleCount(cursor);
        cursor -= 1;
        setScanIndex(cursor);
      } else {
        setVisibleCount(payloadHex.length);
        setScanIndex(null);
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }
    }, 95);
  }

  function handleReset() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setVisibleCount(totalBytes);
    setScanIndex(null);
  }

  const allHex = useMemo(
    () => [...payloadHex, ...Array.from({ length: paddingCount }, () => '00')],
    [payloadHex, paddingCount],
  );
  const removedBytes = totalBytes - visibleCount;

  return (
    <div className="my-2 min-w-0 max-w-full border-y border-rule py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs text-accent">
          <AppIcon name="wrench" className="size-3.5" />
          <span>{title}</span>
        </div>
        <span
          className={cn(
            'font-mono text-xs tabular-nums',
            isTrimmed ? 'text-accent' : 'text-[var(--glass-warm-ink)]',
          )}
        >
          {isTrimmed ? successText : errorText}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        <InlineRichText text={description} />
      </p>

      <div className="mt-4 min-w-0 max-w-full border border-rule bg-surface-subtle/50 p-3.5 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-2.5 text-muted">
          <span>{isTrimmed ? cleanFileName : fileName}</span>
          <span className="tabular-nums">
            {isTrimmed
              ? `$lastNonZero = ${payloadHex.length - 1}（已裁切 ${removedBytes} bytes）`
              : `尾端偵測到 ${visibleCount - payloadHex.length} bytes 補零`}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="PDF 檔尾位元組視覺化">
          {allHex.slice(0, visibleCount).map((byte, idx) => {
            const isPadding = idx >= payloadHex.length;
            const isActiveScan = scanIndex === idx;
            return (
              <span
                key={`${idx}-${byte}`}
                className={cn(
                  'inline-flex min-w-8 flex-col items-center rounded border px-1.5 py-1 tabular-nums transition-colors duration-150',
                  isActiveScan
                    ? 'border-accent bg-accent-soft text-accent'
                    : isPadding
                      ? 'border-[var(--glass-warm-border)] bg-surface-subtle text-[var(--glass-warm-ink)]'
                      : 'border-rule text-ink',
                )}
              >
                <span>{byte}</span>
                <span className="text-[10px] text-muted">
                  {isPadding ? '·' : (payloadAscii[idx] ?? '↵')}
                </span>
              </span>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant={isTrimmed ? 'secondary' : 'outline'}
          size="sm"
          onClick={handleTrim}
          disabled={isTrimmed || isScanning}
        >
          <AppIcon name={isTrimmed ? 'check' : 'play'} className="size-3.5" />
          <span>{isScanning ? '反推掃描中...' : isTrimmed ? '已修復檔尾' : actionLabel}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={visibleCount === totalBytes && !isScanning}
        >
          <AppIcon name="rotate-ccw" className="size-3.5" />
          <span>{resetLabel}</span>
        </Button>
      </div>
    </div>
  );
}

interface ParsedPdfHashInfo {
  valid: boolean;
  versionCode: string;
  specLabel: string;
  modeFlag: string;
}

function inspectPdfHashPrefix(input: string): ParsedPdfHashInfo {
  const trimmed = input.trim();
  const match = trimmed.match(/\$pdf\$(\d+)\*/);
  if (!match) {
    return {
      valid: false,
      versionCode: '?',
      specLabel: '尚未偵測到 $pdf$<N>* 標頭（若開頭還有檔名，請先清理前綴）',
      modeFlag: '待判讀',
    };
  }
  const ver = match[1];
  if (ver === '1' || ver === '2') {
    return {
      valid: true,
      versionCode: `$pdf$${ver}*`,
      specLabel: 'PDF 1.1 – 1.6（40-bit / 128-bit RC4）',
      modeFlag: '-m 10500',
    };
  }
  if (ver === '4') {
    return {
      valid: true,
      versionCode: '$pdf$4*',
      specLabel: 'PDF 1.7 Level 3（AES-128）',
      modeFlag: '-m 10600',
    };
  }
  if (ver === '5') {
    return {
      valid: true,
      versionCode: '$pdf$5*',
      specLabel: 'PDF 1.7 Level 8（AES-256）',
      modeFlag: '-m 10700',
    };
  }
  return {
    valid: false,
    versionCode: `$pdf$${ver}*`,
    specLabel: '非標準或少見的 PDF 加密版本代碼',
    modeFlag: '請核對 hashcat --help',
  };
}

export function PdfHashInspectorLab({
  title,
  description,
  rawPrefixExample,
  samples,
}: PdfHashLabProps) {
  const firstSample = samples[0]!;
  const [selectedId, setSelectedId] = useState(firstSample.id);
  const [rawInput, setRawInput] = useState(`${rawPrefixExample}:${firstSample.hash}`);
  const [encodingLabel, setEncodingLabel] = useState<'UTF-16 LE（原始 > 輸出）' | 'ASCII（Hashcat 就緒）'>(
    'UTF-16 LE（原始 > 輸出）',
  );

  const hasPrefix = !rawInput.trim().startsWith('$pdf$') && rawInput.includes('$pdf$');
  const parsed = useMemo(() => inspectPdfHashPrefix(rawInput), [rawInput]);

  function selectSample(sampleId: string) {
    const found = samples.find((item) => item.id === sampleId);
    if (!found) return;
    setSelectedId(found.id);
    setRawInput(`${rawPrefixExample}:${found.hash}`);
    setEncodingLabel('UTF-16 LE（原始 > 輸出）');
  }

  function applyCleanPipeline() {
    const cleaned = rawInput.replace(/^.*?(\$pdf\$)/, '$1').trim();
    setRawInput(cleaned);
    setEncodingLabel('ASCII（Hashcat 就緒）');
  }

  return (
    <div className="my-2 min-w-0 max-w-full border-y border-rule py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs text-accent">
          <AppIcon name="code" className="size-3.5" />
          <span>{title}</span>
        </div>
        <span className="font-mono text-xs text-muted">{encodingLabel}</span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        <InlineRichText text={description} />
      </p>

      <div className="mt-3.5 flex flex-wrap gap-2">
        {samples.map((sample) => {
          const active = sample.id === selectedId;
          return (
            <Button
              key={sample.id}
              type="button"
              variant={active ? 'outline' : 'ghost'}
              size="sm"
              onClick={() => selectSample(sample.id)}
              className={cn(
                'font-mono text-xs',
                !active && 'border border-rule text-muted hover:text-ink',
              )}
            >
              {sample.label}
            </Button>
          );
        })}
      </div>

      <div className="mt-3.5 grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)] gap-3 border border-rule bg-surface-subtle/50 p-3.5">
        <label className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
          <span className="font-mono text-[11px] text-muted">
            hash.txt 內容（可直接修改 `$pdf$` 後方數字測試）
          </span>
          <input
            type="text"
            value={rawInput}
            onChange={(event) => setRawInput(event.target.value)}
            spellCheck={false}
            className="w-full min-w-0 rounded border border-rule bg-canvas px-3 py-2 font-mono text-xs text-ink transition-colors focus:border-accent"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={applyCleanPipeline}
            disabled={!hasPrefix && encodingLabel === 'ASCII（Hashcat 就緒）'}
          >
            <AppIcon name="sparkles" className="size-3.5" />
            <span>
              {hasPrefix
                ? '剝除檔名前綴並轉 ASCII'
                : encodingLabel === 'ASCII（Hashcat 就緒）'
                  ? '已剝除前綴（ASCII 就緒）'
                  : '轉為 ASCII（Hashcat 就緒）'}
            </span>
          </Button>
          <span className="font-mono text-xs text-muted tabular-nums">
            {parsed.versionCode} → <strong className="text-accent">{parsed.modeFlag}</strong>
          </span>
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 border-t border-rule pt-3 text-xs sm:grid-cols-2 sm:gap-4">
          <div>
            <span className="text-muted">辨識規格：</span>
            <span className="text-ink-secondary">{parsed.specLabel}</span>
          </div>
          <div>
            <span className="text-muted">Hashcat 模式：</span>
            <span
              className={cn(
                'font-mono font-semibold',
                parsed.valid ? 'text-accent' : 'text-[var(--glass-warm-ink)]',
              )}
            >
              {parsed.modeFlag}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function expandCharsetCount(charsetSpec: string): number {
  let count = 0;
  for (let i = 0; i < charsetSpec.length; i += 1) {
    if (charsetSpec[i] === '?' && i + 1 < charsetSpec.length) {
      const code = charsetSpec[i + 1];
      i += 1;
      if (code === 'd') count += 10;
      else if (code === 'l') count += 26;
      else if (code === 'u') count += 26;
      else if (code === 's') count += 33;
      else if (code === 'a') count += 95;
      else count += 1;
    } else {
      count += 1;
    }
  }
  return Math.max(1, count);
}

function tokenizeMask(mask: string): string[] {
  const tokens: string[] = [];
  for (let i = 0; i < mask.length; i += 1) {
    if (mask[i] === '?' && i + 1 < mask.length) {
      tokens.push(mask.slice(i, i + 2));
      i += 1;
    } else {
      tokens.push(mask[i]!);
    }
  }
  return tokens;
}

function calculateMaskKeyspace(
  mask: string,
  customCharset1?: string,
  incrementMin?: number,
  incrementMax?: number,
): bigint {
  const tokens = tokenizeMask(mask);
  if (tokens.length === 0) return 0n;

  const custom1Size = BigInt(customCharset1 ? expandCharsetCount(customCharset1) : 62);
  const tokenSizes = tokens.map((token): bigint => {
    if (token === '?d') return 10n;
    if (token === '?l') return 26n;
    if (token === '?u') return 26n;
    if (token === '?s') return 33n;
    if (token === '?a') return 95n;
    if (token === '?1') return custom1Size;
    return 1n;
  });

  if (incrementMin && incrementMax && incrementMax >= incrementMin) {
    const minLen = Math.min(incrementMin, tokenSizes.length);
    const maxLen = Math.min(incrementMax, tokenSizes.length);
    let sum = 0n;
    for (let len = minLen; len <= maxLen; len += 1) {
      let prod = 1n;
      for (let idx = 0; idx < len; idx += 1) {
        prod *= tokenSizes[idx] ?? 1n;
      }
      sum += prod;
    }
    return sum;
  }

  return tokenSizes.reduce((acc, size) => acc * size, 1n);
}

function formatKeyspace(value: bigint): string {
  const str = value.toString();
  if (str.length <= 12) {
    return value.toLocaleString('en-US');
  }
  const exponent = str.length - 1;
  const lead = `${str[0]}.${str.slice(1, 3)}`;
  return `約 ${lead} × 10^${exponent}`;
}

function estimateEffortNote(value: bigint, mode: string): string {
  const khPerSec = mode === '10700' ? 120n : mode === '10600' ? 450n : 1600n;
  const hashesPerSec = khPerSec * 1000n;
  const seconds = value / hashesPerSec;

  if (value === 0n) return '請先選擇或拼裝遮罩';
  if (seconds < 2n) return 'RTX 級 GPU 約 1 秒內秒殺';
  if (seconds < 60n) return `RTX 級 GPU 約 ${seconds.toString()} 秒完成`;
  if (seconds < 3600n) return `RTX 級 GPU 約 ${(seconds / 60n).toString()} 分鐘完成`;
  if (seconds < 86400n) return `RTX 級 GPU 約 ${(seconds / 3600n).toString()} 小時（可用 q 暫停後 --restore）`;
  return '組合龐大，建議進一步縮小已知線索或改用字典規則';
}

export function HashcatMaskBuilderLab({
  title,
  description,
  modes,
  presets,
}: HashcatMaskLabProps) {
  const defaultMode = modes[0]!;
  const defaultPreset = presets[0]!;
  const [selectedMode, setSelectedMode] = useState(defaultMode.mode);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(defaultPreset.id);
  const [mask, setMask] = useState(defaultPreset.mask);
  const [customCharset1, setCustomCharset1] = useState<string | undefined>(defaultPreset.customCharset1);
  const [incrementMin, setIncrementMin] = useState<number | undefined>(defaultPreset.incrementMin);
  const [incrementMax, setIncrementMax] = useState<number | undefined>(defaultPreset.incrementMax);
  const [sampleCrack, setSampleCrack] = useState(defaultPreset.sampleCrack);
  const [presetNote, setPresetNote] = useState(defaultPreset.note);
  const [simState, setSimState] = useState<'idle' | 'running' | 'paused' | 'cracked'>('idle');
  const [simProgress, setSimProgress] = useState(0);
  const [simStatusMsg, setSimStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const simTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const toast = useAppToast();

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  function stopSimTimer() {
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
  }

  function applyPreset(presetId: string) {
    const found = presets.find((p) => p.id === presetId);
    if (!found) return;
    stopSimTimer();
    setSelectedPresetId(found.id);
    setMask(found.mask);
    setCustomCharset1(found.customCharset1);
    setIncrementMin(found.incrementMin);
    setIncrementMax(found.incrementMax);
    setSampleCrack(found.sampleCrack);
    setPresetNote(found.note);
    setSimState('idle');
    setSimProgress(0);
    setSimStatusMsg(null);
  }

  function appendToken(token: string) {
    stopSimTimer();
    setSelectedPresetId(null);
    setIncrementMin(undefined);
    setIncrementMax(undefined);
    setCustomCharset1(undefined);
    setSampleCrack('demo-pass');
    setPresetNote('自訂遮罩模式：請確認長度與實際密碼線索一致。');
    setMask((prev) => (prev.length >= 24 ? prev : `${prev}${token}`));
    setSimState('idle');
    setSimProgress(0);
    setSimStatusMsg(null);
  }

  function popToken() {
    stopSimTimer();
    const tokens = tokenizeMask(mask);
    tokens.pop();
    setSelectedPresetId(null);
    setIncrementMin(undefined);
    setIncrementMax(undefined);
    setMask(tokens.join(''));
    setSimState('idle');
    setSimProgress(0);
    setSimStatusMsg(null);
  }

  const command = useMemo(() => {
    const parts = ['.\\hashcat.exe', '-m', selectedMode, '-a 3'];
    if (incrementMin && incrementMax) {
      parts.push(`--increment --increment-min=${incrementMin} --increment-max=${incrementMax}`);
    }
    if (customCharset1) {
      parts.push(`-1 ${customCharset1}`);
    }
    parts.push('hash.txt', mask || '?d?d?d?d');
    return parts.join(' ');
  }, [selectedMode, incrementMin, incrementMax, customCharset1, mask]);

  const keyspace = useMemo(
    () => calculateMaskKeyspace(mask, customCharset1, incrementMin, incrementMax),
    [mask, customCharset1, incrementMin, incrementMax],
  );

  async function handleCopyCommand() {
    const ok = await copyText(command);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast.add({ title: '已複製組裝完成的 Hashcat 指令' });
    }
  }

  function startSimulation(fromProgress = 0) {
    if (!mask) return;
    stopSimTimer();
    if (prefersReducedMotion()) {
      setSimProgress(100);
      setSimState('cracked');
      setSimStatusMsg(null);
      return;
    }

    setSimState('running');
    setSimProgress(fromProgress);
    setSimStatusMsg(null);

    let progress = fromProgress;
    simTimerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 14);
      setSimProgress(progress);
      if (progress >= 100) {
        stopSimTimer();
        setSimState('cracked');
      }
    }, 170);
  }

  function handleStatusKey() {
    if (simState !== 'running') return;
    const speed = selectedMode === '10700' ? '121.4 kH/s' : selectedMode === '10600' ? '468.9 kH/s' : '1624.2 kH/s';
    setSimStatusMsg(`[s] 即時回報：Speed.#1 ${speed} · Progress ${simProgress}%`);
  }

  function handlePauseKey() {
    if (simState !== 'running') return;
    stopSimTimer();
    setSimState('paused');
    setSimStatusMsg('[q] 已安全寫入 hashcat.restore 斷點，可隨時接續。');
  }

  return (
    <div className="my-2 min-w-0 max-w-full border-y border-rule py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs text-accent">
          <AppIcon name="cpu" className="size-3.5" />
          <span>{title}</span>
        </div>
        <span className="font-mono text-xs text-muted tabular-nums">
          組合數：{formatKeyspace(keyspace)}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        <InlineRichText text={description} />
      </p>

      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-muted">模式：</span>
          {modes.map((item) => (
            <Button
              key={item.mode}
              type="button"
              variant={selectedMode === item.mode ? 'outline' : 'ghost'}
              size="sm"
              onClick={() => setSelectedMode(item.mode)}
              className={cn(
                'font-mono text-xs',
                selectedMode !== item.mode && 'border border-rule text-muted hover:text-ink',
              )}
            >
              -m {item.mode} · {item.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-muted">常見特徵：</span>
          {presets.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant={selectedPresetId === preset.id ? 'outline' : 'ghost'}
              size="sm"
              onClick={() => applyPreset(preset.id)}
              className={cn(
                'text-xs',
                selectedPresetId !== preset.id && 'border border-rule text-muted hover:text-ink',
              )}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[11px] text-muted">自訂積木：</span>
          {[
            { token: '?d', title: '+ ?d 數字' },
            { token: '?l', title: '+ ?l 小寫' },
            { token: '?u', title: '+ ?u 大寫' },
            { token: '?s', title: '+ ?s 符號' },
            { token: '09', title: '+ 09' },
          ].map((block) => (
            <button
              key={block.token}
              type="button"
              onClick={() => appendToken(block.token)}
              className="min-h-8 cursor-pointer rounded border border-rule bg-surface-subtle px-2.5 font-mono text-xs text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink"
            >
              {block.title}
            </button>
          ))}
          <button
            type="button"
            onClick={popToken}
            disabled={!mask}
            className="min-h-8 cursor-pointer rounded border border-rule px-2.5 font-mono text-xs text-muted transition-colors hover:text-ink disabled:opacity-40"
          >
            退一格
          </button>
        </div>
      </div>

      <div className="mt-4 min-w-0 max-w-full border border-rule bg-surface-subtle/50 p-3.5 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-2">
          <span className="text-muted">指令預覽</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopyCommand}
            className={cn('min-h-7 shrink-0 px-2 text-xs', copied ? 'text-accent' : 'text-muted hover:text-ink')}
          >
            <AppIcon name={copied ? 'check' : 'copy'} className="size-3.5" />
            <span>{copied ? '已複製' : '複製指令'}</span>
          </Button>
        </div>
        <pre className="m-0 mt-2.5 max-w-full overflow-x-auto text-ink select-text">
          <code>{command}</code>
        </pre>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-2.5 text-[11px] text-muted">
          <span>
            <InlineRichText text={presetNote} />
          </span>
          <span className="text-accent tabular-nums">{estimateEffortNote(keyspace, selectedMode)}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {simState === 'paused' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => startSimulation(simProgress)}
          >
            <AppIcon name="play" className="size-3.5" />
            <span>模擬 --restore 接續</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => startSimulation(0)}
            disabled={simState === 'running' || !mask}
          >
            <AppIcon name="play" className="size-3.5" />
            <span>{simState === 'running' ? '模擬執行中...' : '模擬執行'}</span>
          </Button>
        )}

        {simState === 'running' ? (
          <>
            <Button type="button" variant="ghost" size="sm" onClick={handleStatusKey}>
              <span>按 s 查看進度</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handlePauseKey}>
              <span>按 q 安全中止</span>
            </Button>
          </>
        ) : null}
      </div>

      {simState !== 'idle' ? (
        <div
          aria-live="polite"
          className="mt-3 min-w-0 max-w-full overflow-x-auto border border-rule bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink-secondary"
        >
          <div className="flex items-center justify-between gap-2 text-muted">
            <span>Session..........: hashcat（模擬輸出）</span>
            <span className="tabular-nums">{simProgress}%</span>
          </div>
          <div>Guess.Mask.......: {mask}</div>
          <div>
            Status...........:{' '}
            <span
              className={cn(
                'font-semibold',
                simState === 'cracked'
                  ? 'text-accent'
                  : simState === 'paused'
                    ? 'text-[var(--glass-warm-ink)]'
                    : 'text-ink',
              )}
            >
              {simState === 'cracked'
                ? 'Cracked'
                : simState === 'paused'
                  ? 'Paused (hashcat.restore saved)'
                  : 'Running'}
            </span>
          </div>
          {simStatusMsg ? <div className="mt-1 text-muted">{simStatusMsg}</div> : null}
          {simState === 'cracked' ? (
            <div className="mt-2 border-t border-rule pt-2 text-ink">
              <div className="text-muted">&gt; .\hashcat.exe -m {selectedMode} hash.txt --show</div>
              <div className="mt-0.5 text-accent">
                $pdf${selectedMode === '10700' ? '5*5*256' : selectedMode === '10600' ? '4*4*128' : '2*3*128'}*...:{sampleCrack}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
