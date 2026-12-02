import type { SVGProps } from 'react';
import {
  siCloudflare,
  siCss,
  siGit,
  siGithub,
  siHtml5,
  siInstagram,
  siObsidian,
  siPython,
  siSupabase,
  siTampermonkey,
  siTelegram,
  siVercel,
  type SimpleIcon,
} from 'simple-icons';

type IconSvgProps = SVGProps<SVGSVGElement>;

function fromSimpleIcon(icon: SimpleIcon) {
  return function SimpleBrandIcon(props: IconSvgProps) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
        <path d={icon.path} />
      </svg>
    );
  };
}

export const GithubBrandIcon = fromSimpleIcon(siGithub);
export const InstagramBrandIcon = fromSimpleIcon(siInstagram);
export const Html5BrandIcon = fromSimpleIcon(siHtml5);
export const Css3BrandIcon = fromSimpleIcon(siCss);
export const PythonBrandIcon = fromSimpleIcon(siPython);
export const GitBrandIcon = fromSimpleIcon(siGit);
export const SupabaseBrandIcon = fromSimpleIcon(siSupabase);
export const CloudflareBrandIcon = fromSimpleIcon(siCloudflare);
export const VercelBrandIcon = fromSimpleIcon(siVercel);
export const TampermonkeyBrandIcon = fromSimpleIcon(siTampermonkey);
export const TelegramBrandIcon = fromSimpleIcon(siTelegram);
export const ObsidianBrandIcon = fromSimpleIcon(siObsidian);

export function JavaBrandIcon(props: IconSvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M6 11h9a3 3 0 0 1 0 6h-1" />
      <path d="M6 11v6a3 3 0 0 0 3 3h3a3 3 0 0 0 3-3v-6H6z" />
      <path d="M9 4c0 2 2 2 2 4M13 4c0 2 2 2 2 4" />
    </svg>
  );
}

export function CanvaBrandIcon(props: IconSvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" {...props}>
      <circle cx={12} cy={12} r={9} />
      <path d="M14.5 9.2a3.5 3.5 0 1 0 0 5.6" />
    </svg>
  );
}

export function CapcutBrandIcon(props: IconSvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 7l16 10M4 17L20 7" />
      <rect x={3} y={4} width={18} height={16} rx={3} />
    </svg>
  );
}

export function BadmintonBrandIcon(props: IconSvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx={7} cy={17} r={3} />
      <path d="M9.5 14.5L19 5M9 14l4-9M10 15l9-4" />
    </svg>
  );
}

export function SwimmingBrandIcon(props: IconSvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M2 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
      <path d="M2 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
      <circle cx={15} cy={7} r={2} />
      <path d="M7 12l5-3 3 2" />
    </svg>
  );
}
