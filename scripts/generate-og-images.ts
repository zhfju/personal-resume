import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import satori, { type Font } from 'satori';
import { parse } from 'yaml';
import { collectYamlEntries, loadArticleEntries } from './content-files.ts';
import type { ArticleItem, ProjectContent, SiteContent } from '../src/content/schemas.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'content');
const outputDir = path.join(rootDir, 'public', 'og');
const fontCacheDir = path.join(rootDir, 'node_modules', '.cache', 'og-fonts');

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

// Signature line-cat mark from src/components/ui/CatAvatar.tsx
const CAT_MARK_PATH =
  'M167.25 294.50C169.23 303.42 172.24 312.69 174.25 321.75C177.35 335.70 179.38 349.83 180.75 364.00C181.27 369.42 182.11 376.62 182.00 381.00C181.38 406.84 175.05 399.18 183.25 402.25C183.55 401.73 184.45 401.77 184.75 401.25C187.72 396.12 188.22 387.15 188.50 381.50C189.57 360.15 186.79 338.77 180.25 318.25C178.22 311.88 176.02 306.02 173.25 300.00C172.15 297.61 171.39 293.50 168.75 293.50C168.15 293.50 167.85 294.50 167.25 294.50Z M250.50 261.00C247.86 269.81 248.16 279.32 250.00 288.50C251.25 294.75 254.05 300.64 252.75 307.25C250.81 317.09 246.25 326.34 243.00 335.75C237.98 350.30 233.46 365.69 229.50 380.75C227.14 389.71 225.66 398.86 224.25 408.00C223.77 411.11 222.56 412.83 225.25 414.75C226.80 413.86 227.09 414.17 227.75 412.00C232.15 397.52 236.33 382.98 240.75 368.50C245.53 352.83 252.07 336.64 257.50 320.75C260.57 311.78 261.50 308.84 260.50 299.50C260.22 296.90 257.30 289.97 256.75 288.25C254.49 281.23 253.27 276.52 252.75 269.00C252.11 259.85 255.25 261.95 250.50 261.00Z M237.00 161.25C235.46 165.36 236.50 170.29 238.00 174.50C241.20 183.50 248.03 191.04 255.50 196.75C258.66 199.16 262.04 201.29 265.50 203.25C281.22 212.18 299.06 215.97 315.75 222.50C334.56 229.86 350.58 240.52 364.50 255.25C372.92 264.16 379.99 274.83 385.50 285.75C390.37 295.40 393.74 303.73 397.00 314.00C401.90 329.46 404.05 345.26 405.50 361.25C407.68 385.24 408.23 412.47 394.50 433.75C390.73 439.59 386.55 443.96 381.25 448.50C374.79 454.04 366.34 458.27 358.50 461.25C333.53 470.75 304.30 470.90 278.25 467.50C271.84 466.66 265.28 465.76 259.00 464.50C256.28 463.96 244.72 459.14 240.00 461.50C242.99 466.89 240.57 463.85 253.25 468.00C260.56 470.39 268.29 472.20 275.75 473.75C302.20 479.26 328.39 480.91 355.00 475.00C373.55 470.88 391.99 461.77 403.75 446.25C418.48 426.81 420.80 403.30 420.00 379.75C419.48 364.53 419.19 348.98 416.00 334.00C407.97 296.37 392.07 259.02 360.75 234.75C348.75 225.45 336.17 218.77 322.00 213.50C305.20 207.25 287.33 204.34 271.00 196.75C260.03 191.65 250.42 184.66 243.75 174.50C241.03 170.36 241.10 166.14 239.50 161.75C238.94 160.20 237.81 161.41 237.00 161.25Z M260.25 44.50C259.56 44.54 258.94 43.96 258.25 44.00C253.19 44.27 245.16 51.02 242.50 53.00C237.45 56.76 232.50 60.67 227.50 64.50C224.89 55.37 224.75 44.45 219.50 36.25C216.40 31.41 218.49 35.50 214.75 32.75C213.72 33.13 212.53 32.87 211.50 33.25C207.35 34.79 203.29 39.64 200.75 42.25C194.09 49.07 189.65 57.68 185.75 66.25C184.54 68.92 184.16 74.80 182.75 77.25C177.46 86.46 169.84 93.84 165.25 103.75C159.21 116.79 155.57 130.44 152.50 144.25C150.59 152.87 149.51 161.92 147.25 170.50C144.71 180.16 141.25 189.35 139.50 199.25C137.05 213.16 137.97 228.11 142.75 241.50C152.64 269.19 172.76 289.29 193.25 309.25C197.78 295.66 198.25 313.34 171.00 274.25C159.86 258.27 150.83 239.19 149.50 219.50C148.41 203.30 154.51 188.40 157.75 173.00C161.14 156.92 162.59 140.46 167.00 124.50C170.01 113.62 173.88 102.71 179.75 93.00C180.74 91.36 181.30 87.36 183.00 88.25C185.18 89.40 183.83 93.12 184.50 95.50C185.84 100.28 186.01 100.31 188.75 102.75C195.34 98.98 189.54 104.81 190.75 84.50C190.91 81.81 191.43 79.14 192.00 76.50C194.87 63.09 203.34 51.45 213.00 42.25C216.05 50.52 216.49 59.74 220.50 67.75C222.34 71.44 225.55 77.48 230.00 78.75C230.41 78.87 230.84 78.38 231.25 78.50C231.64 76.73 233.03 80.36 231.75 76.25C231.46 75.32 229.82 73.22 230.75 73.50C238.67 75.90 246.42 79.26 253.25 84.00C259.33 88.22 264.40 93.89 266.00 101.25C266.85 105.14 266.73 109.26 268.50 113.00C271.03 118.35 274.82 123.55 278.00 128.25C273.69 136.64 275.14 135.29 269.25 141.00C266.46 143.71 265.58 145.75 262.25 147.25C258.07 149.13 247.81 146.18 246.00 146.00C239.60 145.35 233.36 146.99 227.75 150.00C218.25 155.09 210.99 164.91 205.25 173.75C195.99 188.01 187.66 205.13 184.50 222.00C182.56 232.37 181.86 242.32 182.75 252.75C184.43 272.29 194.36 290.43 199.25 309.25C204.44 329.20 203.40 350.21 201.75 370.50C200.73 383.13 200.41 398.06 194.75 409.75C192.93 413.50 193.15 411.72 190.50 415.00C163.36 410.21 131.08 408.06 107.50 425.75C97.71 433.09 87.33 445.91 91.50 459.25C92.18 461.42 93.34 464.60 95.00 466.50C96.02 467.66 98.63 470.48 100.50 471.50C118.36 481.24 134.58 465.25 150.75 459.50C155.01 457.99 159.53 457.78 164.00 458.00C165.46 458.07 168.64 459.45 170.00 457.50C170.29 457.09 169.71 456.41 170.00 456.00C165.74 453.76 176.04 456.01 165.25 453.50C154.22 450.93 144.02 454.28 133.75 458.25C127.57 460.64 117.15 466.38 110.00 463.25C101.28 459.43 103.36 448.66 108.75 442.75C120.02 430.39 137.84 425.41 154.00 425.00C183.78 424.24 212.12 434.36 240.75 442.25C263.78 448.59 288.92 454.04 312.75 453.00C334.80 452.04 356.18 448.32 373.75 433.50C379.24 428.87 383.39 422.91 386.50 416.50C386.87 415.74 387.75 413.25 387.25 412.25C386.98 411.71 386.02 411.79 385.75 411.25C382.16 413.94 380.12 418.82 377.00 422.25C371.69 428.09 365.12 432.43 358.00 435.75C334.21 446.85 305.08 444.73 280.25 439.50C270.34 437.41 259.88 435.45 251.00 431.75C255.02 427.21 258.01 423.24 264.25 421.75C269.83 420.42 275.53 422.22 281.00 423.00C287.73 423.96 294.41 424.23 301.25 424.00C302.14 423.97 306.02 423.68 307.25 422.75C308.05 422.15 308.45 421.10 309.25 420.50C307.41 410.85 308.94 416.34 296.75 403.75C290.88 397.69 285.60 390.50 281.75 383.00C276.59 372.95 272.89 361.10 273.75 349.75C275.37 328.22 290.97 306.15 313.75 304.25C321.07 303.64 328.71 304.94 335.50 307.75C338.77 309.11 345.37 315.03 348.50 314.75C348.98 314.71 349.27 314.04 349.75 314.00C346.66 310.29 343.64 306.89 338.75 304.00C321.49 293.80 299.19 295.89 283.75 308.50C274.00 316.46 267.44 326.89 264.25 339.00C259.70 356.28 263.96 375.30 273.25 390.25C279.24 399.89 287.08 407.94 294.50 415.75C290.81 415.60 288.22 415.82 284.75 415.50C274.13 414.53 262.18 411.69 253.25 419.75C245.46 426.79 251.62 421.99 245.25 430.75C230.03 426.20 214.07 421.13 198.75 416.75C206.53 406.58 207.60 394.09 209.25 381.75C212.81 355.03 214.48 327.71 207.25 301.50C204.57 291.77 200.38 282.21 197.00 272.75C191.60 257.63 188.88 240.63 192.50 224.75C196.58 206.85 203.50 190.23 213.75 175.00C218.58 167.83 224.47 160.40 232.25 156.25C241.14 151.51 249.92 155.75 259.25 155.75C266.94 155.75 270.45 150.87 275.50 146.00C280.35 141.33 284.95 136.01 286.25 129.00C287.37 122.97 280.89 117.53 278.25 113.50C274.59 107.90 275.32 102.60 273.50 96.50C270.94 87.92 263.60 81.10 256.25 76.50C249.99 72.59 235.48 74.87 236.00 67.50C236.22 64.35 250.20 56.61 254.25 53.50C248.73 85.24 276.87 -51.77 253.25 59.25C252.74 61.65 252.25 64.06 252.00 66.50C251.86 67.88 251.52 71.23 252.50 73.00C253.22 74.29 255.31 74.39 255.75 72.75C256.23 70.95 256.22 69.04 256.75 67.25C258.61 60.96 260.71 58.34 262.00 52.00C262.09 51.53 262.92 47.21 261.75 45.75C261.34 45.24 260.66 45.01 260.25 44.50Z';

interface OgCardSpec {
  fileName: string;
  kicker: string;
  title: string;
  summary: string;
  meta: string[];
  tags: string[];
  footerPath: string;
}

type SatoriElement = {
  type: string;
  props: Record<string, unknown>;
};

function h(
  type: string,
  props: Record<string, unknown>,
  ...children: Array<SatoriElement | string | null | undefined | false>
): SatoriElement {
  const flatChildren = children.filter(
    (child): child is SatoriElement | string =>
      child !== null && child !== undefined && child !== false,
  );
  return {
    type,
    props: {
      ...props,
      children:
        flatChildren.length === 0
          ? undefined
          : flatChildren.length === 1
            ? flatChildren[0]
            : flatChildren,
    },
  };
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`;
}

function readYamlFile<T>(filePath: string): T {
  return parse(readFileSync(filePath, 'utf-8')) as T;
}

function firstExistingPath(candidates: string[]): string | null {
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

async function fetchFontBuffer(url: string, cacheFile: string): Promise<ArrayBuffer | null> {
  const cachedPath = path.join(fontCacheDir, cacheFile);
  if (existsSync(cachedPath)) {
    const buf = readFileSync(cachedPath);
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  if (process.env.OFFLINE_BUILD === '1') {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'personal-resume-og-generator' },
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength < 10_000) return null;
    mkdirSync(fontCacheDir, { recursive: true });
    writeFileSync(cachedPath, Buffer.from(arrayBuffer));
    return arrayBuffer;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function loadLocalFontBuffer(filePath: string): ArrayBuffer {
  const buf = readFileSync(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

async function resolveFonts(): Promise<Font[]> {
  const fonts: Font[] = [];

  // 1. Latin / UI Sans (Regular + Bold)
  const localLatinRegular = firstExistingPath([
    'C:\\Windows\\Fonts\\segoeui.ttf',
    'C:\\Windows\\Fonts\\arial.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
    '/System/Library/Fonts/Supplemental/Arial.ttf',
  ]);
  const localLatinBold = firstExistingPath([
    'C:\\Windows\\Fonts\\segoeuib.ttf',
    'C:\\Windows\\Fonts\\arialbd.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
  ]);

  // 2. CJK Sans (TTF/OTF only; Satori does not support .ttc font collections)
  const localCjkRegular = firstExistingPath([
    'C:\\Windows\\Fonts\\Noto Sans SC (TrueType).otf',
    'C:\\Windows\\Fonts\\NotoSansTC-VF.ttf',
    'C:\\Windows\\Fonts\\LXGWWenKai-Regular.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.otf',
    '/usr/share/fonts/truetype/noto/NotoSansTC-Regular.ttf',
    '/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.otf',
  ]);
  const localCjkBold = firstExistingPath([
    'C:\\Windows\\Fonts\\Noto Sans SC Bold (TrueType).otf',
    'C:\\Windows\\Fonts\\Noto Sans SC Medium (TrueType).otf',
    'C:\\Windows\\Fonts\\NotoSansTC-VF.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.otf',
    '/usr/share/fonts/truetype/noto/NotoSansTC-Bold.ttf',
    '/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.otf',
  ]);

  // 3. Monospace (for footer/path/meta)
  const localMono = firstExistingPath([
    'C:\\Windows\\Fonts\\consola.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',
  ]);

  if (localLatinRegular) {
    fonts.push({
      name: 'OGSans',
      data: loadLocalFontBuffer(localLatinRegular),
      weight: 400,
      style: 'normal',
    });
  }
  if (localLatinBold) {
    fonts.push({
      name: 'OGSans',
      data: loadLocalFontBuffer(localLatinBold),
      weight: 700,
      style: 'normal',
    });
  }

  if (localCjkRegular) {
    fonts.push({
      name: 'OGCJK',
      data: loadLocalFontBuffer(localCjkRegular),
      weight: 400,
      style: 'normal',
    });
  }
  if (localCjkBold) {
    fonts.push({
      name: 'OGCJK',
      data: loadLocalFontBuffer(localCjkBold),
      weight: 700,
      style: 'normal',
    });
  }

  if (localMono) {
    fonts.push({
      name: 'OGMono',
      data: loadLocalFontBuffer(localMono),
      weight: 400,
      style: 'normal',
    });
  }

  // Fallback remote fetch for Linux/CI environments missing local fonts
  if (!localLatinRegular) {
    const remoteLatin = await fetchFontBuffer(
      'https://github.com/google/fonts/raw/main/ofl/plusjakartasans/PlusJakartaSans%5Bwght%5D.ttf',
      'PlusJakartaSans-VF.ttf',
    );
    if (remoteLatin) {
      fonts.push({ name: 'OGSans', data: remoteLatin, weight: 400, style: 'normal' });
      fonts.push({ name: 'OGSans', data: remoteLatin, weight: 700, style: 'normal' });
    }
  }

  if (!localCjkRegular) {
    const remoteCjk = await fetchFontBuffer(
      'https://github.com/google/fonts/raw/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf',
      'NotoSansTC-VF.ttf',
    );
    if (remoteCjk) {
      fonts.push({ name: 'OGCJK', data: remoteCjk, weight: 400, style: 'normal' });
      fonts.push({ name: 'OGCJK', data: remoteCjk, weight: 700, style: 'normal' });
    }
  }

  return fonts;
}

function buildOgCardTree(spec: OgCardSpec): SatoriElement {
  const titleSize = spec.title.length > 26 ? 44 : spec.title.length > 16 ? 52 : 60;
  const visibleTags = spec.tags.slice(0, 4);
  const visibleMeta = spec.meta.filter(Boolean).slice(0, 3);

  return h(
    'div',
    {
      style: {
        width: `${OG_WIDTH}px`,
        height: `${OG_HEIGHT}px`,
        display: 'flex',
        backgroundColor: '#0B0C11',
        backgroundImage:
          'radial-gradient(circle at 88% 18%, rgba(157, 164, 255, 0.22), transparent 52%), radial-gradient(circle at 10% 90%, rgba(186, 114, 72, 0.14), transparent 50%)',
        color: '#F2F4FA',
        fontFamily: 'OGSans, OGCJK',
        position: 'relative',
        overflow: 'hidden',
      },
    },
    // Subtle top accent hairline
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '3px',
        backgroundImage: 'linear-gradient(90deg, #9DA4FF 0%, rgba(157, 164, 255, 0.18) 65%, transparent 100%)',
      },
    }),

    // Watermark line-cat on the right
    h(
      'div',
      {
        style: {
          position: 'absolute',
          right: '54px',
          top: '146px',
          width: '280px',
          height: '280px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.18,
        },
      },
      h(
        'svg',
        {
          width: 280,
          height: 280,
          viewBox: '0 0 512 512',
          fill: 'none',
        },
        h('path', {
          d: CAT_MARK_PATH,
          fill: '#9DA4FF',
          fillRule: 'evenodd',
        }),
      ),
    ),

    // Safe inner frame (exact dimensions, no root padding overflow)
    h(
      'div',
      {
        style: {
          position: 'absolute',
          top: '46px',
          left: '60px',
          width: `${OG_WIDTH - 120}px`,
          height: `${OG_HEIGHT - 92}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        },
      },
      // Top bar: kicker + metadata
      h(
        'div',
        {
          style: {
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.11)',
            paddingBottom: '18px',
          },
        },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          },
        },
        h('div', {
          style: {
            width: '8px',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: '#9DA4FF',
          },
        }),
        h(
          'span',
          {
            style: {
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#9DA4FF',
            },
          },
          spec.kicker,
        ),
      ),
      visibleMeta.length > 0
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                fontSize: '18px',
                color: '#8891A7',
                fontFamily: 'OGMono, OGSans, OGCJK',
              },
            },
            ...visibleMeta.map((item, idx) =>
              h(
                'span',
                {
                  key: idx,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                  },
                },
                idx > 0 ? `·  ${item}` : item,
              ),
            ),
          )
        : null,
    ),

    // Center content: Title + Summary + Tags
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
          maxWidth: '860px',
          marginTop: '12px',
          marginBottom: '12px',
        },
      },
      h(
        'div',
        {
          style: {
            fontSize: `${titleSize}px`,
            fontWeight: 700,
            lineHeight: 1.24,
            letterSpacing: '-0.02em',
            color: '#F2F4FA',
          },
        },
        truncateText(spec.title, 48),
      ),
      h(
        'div',
        {
          style: {
            fontSize: '24px',
            fontWeight: 400,
            lineHeight: 1.55,
            color: '#B7BECE',
          },
        },
        truncateText(spec.summary, 96),
      ),
      visibleTags.length > 0
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                marginTop: '4px',
              },
            },
            ...visibleTags.map((tag) =>
              h(
                'span',
                {
                  style: {
                    fontSize: '17px',
                    color: '#B7BECE',
                    backgroundColor: 'rgba(157, 164, 255, 0.12)',
                    border: '1px solid rgba(157, 164, 255, 0.28)',
                    borderRadius: '999px',
                    padding: '5px 16px',
                  },
                },
                tag,
              ),
            ),
          )
        : null,
    ),

    // Footer: Brand lockup + path
    h(
      'div',
      {
        style: {
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255, 255, 255, 0.11)',
          paddingTop: '18px',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          },
        },
        h(
          'svg',
          {
            width: 34,
            height: 34,
            viewBox: '0 0 512 512',
            fill: 'none',
          },
          h('path', {
            d: CAT_MARK_PATH,
            fill: '#F2F4FA',
            fillRule: 'evenodd',
          }),
        ),
        h(
          'span',
          {
            style: {
              fontSize: '26px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#F2F4FA',
            },
          },
          'zhou',
        ),
        h(
          'span',
          {
            style: {
              fontSize: '18px',
              color: '#8891A7',
              marginLeft: '6px',
            },
          },
          'Keep it simple, keep it real.',
        ),
      ),
      h(
        'span',
        {
          style: {
            fontSize: '18px',
            color: '#8891A7',
            fontFamily: 'OGMono, OGSans, OGCJK',
          },
        },
        spec.footerPath,
      ),
    ),
    ),
  );
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildFallbackSvg(spec: OgCardSpec): string {
  const title = escapeXml(truncateText(spec.title, 40));
  const summary = escapeXml(truncateText(spec.summary, 76));
  const kicker = escapeXml(spec.kicker);
  const footerPath = escapeXml(spec.footerPath);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="88%" cy="18%" r="55%">
      <stop offset="0%" stop-color="#9DA4FF" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#0B0C11" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="#0B0C11" />
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#glow)" />
  <rect width="${OG_WIDTH}" height="3" fill="#9DA4FF" />
  <g transform="translate(830, 120) scale(0.6)" opacity="0.16">
    <path d="${CAT_MARK_PATH}" fill="#9DA4FF" fill-rule="evenodd" />
  </g>
  <text x="68" y="96" fill="#9DA4FF" font-size="22" font-family="sans-serif" font-weight="700">${kicker}</text>
  <line x1="68" y1="122" x2="1132" y2="122" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
  <text x="68" y="270" fill="#F2F4FA" font-size="48" font-family="sans-serif" font-weight="700">${title}</text>
  <text x="68" y="340" fill="#B7BECE" font-size="24" font-family="sans-serif">${summary}</text>
  <line x1="68" y1="530" x2="1132" y2="530" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
  <text x="68" y="576" fill="#F2F4FA" font-size="26" font-family="sans-serif" font-weight="700">zhou</text>
  <text x="1132" y="576" text-anchor="end" fill="#8891A7" font-size="18" font-family="monospace">${footerPath}</text>
</svg>`;
}

function collectSpecs(): OgCardSpec[] {
  const site = readYamlFile<SiteContent>(path.join(contentDir, 'site.yaml'));
  const categoryLabels = new Map(
    (site.articles?.categories ?? []).map((cat) => [cat.id, cat.label]),
  );

  const specs: OgCardSpec[] = [
    {
      fileName: 'default.png',
      kicker: 'PERSONAL SITE',
      title: site.title || 'zhou｜個人網站',
      summary: site.description || 'zhou — Keep it simple, keep it real.',
      meta: ['FJU MedInfo', 'React 19 · Vite'],
      tags: ['作品集', '文章筆記', '工具實作'],
      footerPath: 'zhfju.github.io/personal-resume',
    },
  ];

  // Articles
  const articlesDir = path.join(contentDir, 'articles');
  const articleEntries = loadArticleEntries(articlesDir, ({ fullPath }) =>
    readYamlFile<ArticleItem>(fullPath),
  );
  for (const { article } of articleEntries) {
    if (article.draft || !article.slug) continue;
    const catLabel = article.category
      ? categoryLabels.get(article.category) ?? article.category
      : '文章';
    specs.push({
      fileName: `article-${article.slug}.png`,
      kicker: `ARTICLE · ${catLabel}`,
      title: article.title,
      summary: article.summary ?? '',
      meta: [article.publishedAt ?? '', article.readingTime ?? ''].filter(Boolean),
      tags: Array.isArray(article.tags) ? article.tags : [],
      footerPath: `/articles/${article.slug}`,
    });
  }

  // Projects
  const projectsDir = path.join(contentDir, 'projects');
  for (const { fullPath } of collectYamlEntries(projectsDir)) {
    const project = readYamlFile<ProjectContent>(fullPath);
    if (project.draft || !project.slug) continue;
    specs.push({
      fileName: `project-${project.slug}.png`,
      kicker: `PROJECT · ${project.category ?? '作品集'}`,
      title: project.title,
      summary: project.summary ?? '',
      meta: [project.period ?? '', project.role ?? ''].filter(Boolean),
      tags: Array.isArray(project.tags) ? project.tags : [],
      footerPath: `/projects/${project.slug}`,
    });
  }

  return specs;
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const specs = collectSpecs();
  const fonts = await resolveFonts();
  const useSatori = fonts.length > 0;

  if (!useSatori) {
    console.warn(
      '[og:generate] WARN — No TTF/OTF fonts available locally or online; falling back to Resvg system-font SVG renderer.',
    );
  }

  let generatedCount = 0;
  for (const spec of specs) {
    const svg = useSatori
      ? await satori(buildOgCardTree(spec) as unknown as Parameters<typeof satori>[0], {
          width: OG_WIDTH,
          height: OG_HEIGHT,
          fonts,
        })
      : buildFallbackSvg(spec);

    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: OG_WIDTH },
      font: { loadSystemFonts: !useSatori },
    });
    const pngBuffer = resvg.render().asPng();
    writeFileSync(path.join(outputDir, spec.fileName), pngBuffer);
    generatedCount += 1;
  }

  console.log(
    `[og:generate] OK — ${generatedCount} OG images (${OG_WIDTH}x${OG_HEIGHT} PNG, renderer=${useSatori ? 'satori+resvg' : 'resvg-fallback'}, fonts=${fonts.length}) -> public/og/`,
  );
}

main().catch((error) => {
  console.error(
    `[og:generate] ERROR: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
