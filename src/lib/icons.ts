import { createElement, type ComponentType, type SVGProps } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Cloud,
  Code,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Folder,
  Globe,
  Layers,
  Mail,
  MapPin,
  Menu,
  Moon,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import {
  BadmintonBrandIcon,
  CanvaBrandIcon,
  CapcutBrandIcon,
  CloudflareBrandIcon,
  Css3BrandIcon,
  GitBrandIcon,
  GithubBrandIcon,
  Html5BrandIcon,
  InstagramBrandIcon,
  JavaBrandIcon,
  ObsidianBrandIcon,
  PythonBrandIcon,
  SupabaseBrandIcon,
  SwimmingBrandIcon,
  TampermonkeyBrandIcon,
  TelegramBrandIcon,
  VercelBrandIcon,
} from '@/lib/brand-icons';
import { ICON_KEYS, type IconKey } from '@/lib/icon-keys';

export { ICON_KEYS, type IconKey };

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const ICON_MAP: Record<IconKey, IconComponent> = {
  mail: Mail,
  globe: Globe,
  github: GithubBrandIcon,
  instagram: InstagramBrandIcon,
  'external-link': ExternalLink,
  download: Download,
  'file-text': FileText,
  copy: Copy,
  check: Check,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up-right': ArrowUpRight,
  menu: Menu,
  x: X,
  play: Play,
  search: Search,
  terminal: Terminal,
  'rotate-ccw': RotateCcw,
  cpu: Cpu,
  code: Code,
  cloud: Cloud,
  wrench: Wrench,
  sparkles: Sparkles,
  layers: Layers,
  calendar: Calendar,
  'map-pin': MapPin,
  folder: Folder,
  sun: Sun,
  moon: Moon,
  html5: Html5BrandIcon,
  css3: Css3BrandIcon,
  python: PythonBrandIcon,
  java: JavaBrandIcon,
  git: GitBrandIcon,
  supabase: SupabaseBrandIcon,
  cloudflare: CloudflareBrandIcon,
  vercel: VercelBrandIcon,
  tampermonkey: TampermonkeyBrandIcon,
  telegram: TelegramBrandIcon,
  obsidian: ObsidianBrandIcon,
  prompt: Sparkles,
  canva: CanvaBrandIcon,
  capcut: CapcutBrandIcon,
  badminton: BadmintonBrandIcon,
  swimming: SwimmingBrandIcon,
};

interface AppIconProps {
  name: IconKey;
  className?: string;
}

export function AppIcon({ name, className }: AppIconProps) {
  const Icon = ICON_MAP[name];
  return createElement(Icon, { className, 'aria-hidden': true });
}
