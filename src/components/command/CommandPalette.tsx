import { Dialog } from '@base-ui/react/dialog';
import { useRouter, useRouterState } from '@tanstack/react-router';
import {
  ArrowUpRight,
  Compass,
  Copy,
  CornerDownLeft,
  Disc3,
  FileText,
  Folder,
  Gamepad2,
  Globe,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type SVGProps,
} from 'react';
import { openTerminalOverlay } from '@/components/terminal/events';
import { useAppToast } from '@/components/ui/ToastProvider';
import {
  articles,
  primaryEmailChannel,
  PROJECT_STATUS_LABELS,
  projects,
  site,
  tools,
} from '@/content';
import type { RoutePath } from '@/content/schemas';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { OPEN_COMMAND_PALETTE_EVENT, openCommandPalette } from './events';

export { OPEN_COMMAND_PALETTE_EVENT, openCommandPalette };

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

type CommandGroupId =
  | 'pages'
  | 'actions'
  | 'tracks'
  | 'projects'
  | 'articles'
  | 'tools'
  | 'friends';

interface CommandItem {
  id: string;
  group: CommandGroupId;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  external?: boolean;
  icon: IconComponent;
  keywords: string[];
  onSelect: () => void;
}

interface CommandGroup {
  id: CommandGroupId;
  label: string;
  items: CommandItem[];
}

const GROUP_ORDER: readonly { id: CommandGroupId; label: string }[] = [
  { id: 'pages', label: '頁面' },
  { id: 'actions', label: '快捷動作' },
  { id: 'tracks', label: '音樂曲目' },
  { id: 'projects', label: '作品' },
  { id: 'articles', label: '文章' },
  { id: 'tools', label: '工具' },
  { id: 'friends', label: '朋友們' },
];

interface PageEntry {
  path: string;
  typedRoute?: RoutePath;
  title: string;
  subtitle: string;
  keywords: string[];
}

const PAGE_ENTRIES: readonly PageEntry[] = [
  {
    path: '/',
    typedRoute: '/',
    title: '首頁',
    subtitle: '空間音樂舞台與站內概覽',
    keywords: ['home', 'index', 'main', '首頁', '音樂'],
  },
  {
    path: '/about',
    typedRoute: '/about',
    title: '關於我',
    subtitle: '個人簡介、技能矩陣與經歷時間軸',
    keywords: ['about', 'profile', 'bio', 'skills', 'timeline', '關於'],
  },
  {
    path: '/projects',
    typedRoute: '/projects',
    title: '作品集',
    subtitle: '精選開發作品與專案細節',
    keywords: ['projects', 'portfolio', 'work', '作品'],
  },
  {
    path: '/articles',
    typedRoute: '/articles',
    title: '文章',
    subtitle: '技術筆記、教學與隨筆',
    keywords: ['articles', 'blog', 'posts', 'writing', '文章', '筆記'],
  },
  {
    path: '/tools',
    typedRoute: '/tools',
    title: '工具',
    subtitle: '瀏覽器擴充套件與互動工具展示',
    keywords: ['tools', 'extensions', 'utilities', '工具', '套件'],
  },
  {
    path: '/friends',
    typedRoute: '/friends',
    title: '朋友們',
    subtitle: '友站連結與認識的人',
    keywords: ['friends', 'links', 'blogroll', '朋友', '友站'],
  },
  {
    path: '/contact',
    typedRoute: '/contact',
    title: '聯絡我',
    subtitle: '電子郵件與社群聯絡管道',
    keywords: ['contact', 'email', 'social', '聯絡', '信箱'],
  },
  {
    path: '/sources',
    typedRoute: '/sources',
    title: '來源',
    subtitle: '開源授權、素材與音樂出處',
    keywords: ['sources', 'credits', 'licenses', '來源', '致謝'],
  },
  {
    path: '/colophon',
    typedRoute: '/colophon',
    title: '設計標本',
    subtitle: '字體排版、色彩語意與玻璃材質系統',
    keywords: ['colophon', 'design', 'typography', 'tokens', '設計', '標本'],
  },
  {
    path: '/changelog',
    typedRoute: '/changelog',
    title: '進化史',
    subtitle: '網站版本里程碑與提交紀錄',
    keywords: ['changelog', 'history', 'commits', 'updates', '進化', '更新'],
  },
  {
    path: '/now',
    title: '近況',
    subtitle: '最近正在專注與探索的事情',
    keywords: ['now', 'status', 'current', '近況', '目前'],
  },
  {
    path: '/uses',
    title: '裝備清單',
    subtitle: '日常使用的硬體、軟體與開發環境',
    keywords: ['uses', 'gear', 'setup', 'hardware', 'software', '裝備', '清單'],
  },
  {
    path: '/guestbook',
    title: '留言板',
    subtitle: '留下足跡與想法',
    keywords: ['guestbook', 'messages', 'comments', '留言', '簽到'],
  },
];

function scoreItem(item: CommandItem, tokens: readonly string[]): number {
  const title = item.title.toLowerCase();
  const subtitle = (item.subtitle ?? '').toLowerCase();
  const meta = (item.meta ?? '').toLowerCase();
  const keywords = item.keywords.join(' ').toLowerCase();
  const combined = `${title} ${subtitle} ${meta} ${keywords}`;

  let totalScore = 0;
  for (const token of tokens) {
    if (!combined.includes(token)) return -1;
    if (title === token) {
      totalScore += 120;
    } else if (title.startsWith(token)) {
      totalScore += 80;
    } else if (title.includes(token)) {
      totalScore += 50;
    } else if (keywords.includes(token)) {
      totalScore += 25;
    } else {
      totalScore += 10;
    }
  }
  return totalScore;
}

export function CommandPalette() {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const audio = useAmbientAudioContext();
  const toast = useAppToast();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const listId = useId();
  const inputId = useId();

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setQuery('');
      setActiveIndex(0);
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, []);

  // Global Cmd+K / Ctrl+K (without Shift, so it never collides with Ctrl/Cmd+Shift+K terminal)
  // plus custom event zhou:open-command-palette
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const isCmdOrCtrlK =
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'k';

      if (isCmdOrCtrlK) {
        event.preventDefault();
        handleOpenChange(!open);
      }
    };

    const handleCustomOpen = () => {
      handleOpenChange(true);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    };
  }, [handleOpenChange, open]);

  const navigateRawPath = useCallback(
    (targetPath: string) => {
      const base = router.basepath === '/' ? '' : router.basepath.replace(/\/+$/, '');
      const cleanTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
      void router.navigate({ href: `${base}${cleanTarget}` });
    },
    [router],
  );

  const runAndClose = useCallback(
    (action: () => void) => {
      handleOpenChange(false);
      action();
    },
    [handleOpenChange],
  );

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    // 1. Pages
    for (const page of PAGE_ENTRIES) {
      const isCurrent = normalizedPath === page.path;
      items.push({
        id: `page:${page.path}`,
        group: 'pages',
        title: page.title,
        subtitle: page.subtitle,
        meta: page.path,
        badge: isCurrent ? '目前頁面' : undefined,
        icon: Compass,
        keywords: [page.path, ...page.keywords],
        onSelect: () => {
          runAndClose(() => {
            if (page.typedRoute) {
              void router.navigate({ to: page.typedRoute });
            } else {
              navigateRawPath(page.path);
            }
          });
        },
      });
    }

    // 2. Quick Actions
    const currentTrackLabel = audio.track
      ? `${audio.track.title}${audio.track.artist ? ` · ${audio.track.artist}` : ''}`
      : '背景音樂';

    items.push({
      id: 'action:music-toggle',
      group: 'actions',
      title: audio.isPlaying ? '暫停背景音樂' : '播放背景音樂',
      subtitle: currentTrackLabel,
      meta: audio.isPlaying ? '播放中' : '已暫停',
      icon: audio.isPlaying ? Pause : Play,
      keywords: ['music', 'audio', 'play', 'pause', 'toggle', '音樂', '播放', '暫停'],
      onSelect: () => {
        runAndClose(() => {
          audio.togglePlay();
        });
      },
    });

    items.push({
      id: 'action:music-next',
      group: 'actions',
      title: '下一首曲目',
      subtitle: `切換至下一首背景音樂（共 ${audio.tracks.length} 首）`,
      icon: SkipForward,
      keywords: ['music', 'next', 'skip', 'track', '下一首', '音樂', '切歌'],
      onSelect: () => {
        runAndClose(() => {
          audio.nextTrack();
        });
      },
    });

    items.push({
      id: 'action:music-prev',
      group: 'actions',
      title: '上一首曲目',
      subtitle: `切換至上一首背景音樂（共 ${audio.tracks.length} 首）`,
      icon: SkipBack,
      keywords: ['music', 'prev', 'previous', 'back', 'track', '上一首', '音樂', '切歌'],
      onSelect: () => {
        runAndClose(() => {
          audio.prevTrack();
        });
      },
    });

    const emailAddress = primaryEmailChannel?.copyValue;
    if (emailAddress) {
      items.push({
        id: 'action:copy-email',
        group: 'actions',
        title: '複製聯絡信箱',
        subtitle: emailAddress,
        icon: Copy,
        keywords: ['email', 'mail', 'copy', 'contact', '信箱', '複製', '聯絡'],
        onSelect: () => {
          runAndClose(() => {
            void copyText(emailAddress).then((ok) => {
              if (ok) {
                toast.add({
                  title: '已複製電子郵件',
                  description: emailAddress,
                });
              }
            });
          });
        },
      });
    }

    items.push({
      id: 'action:open-terminal',
      group: 'actions',
      title: '開啟隱藏終端機',
      subtitle: '啟動互動式命令列介面（Ctrl+Shift+K 或 `）',
      meta: 'Ctrl+Shift+K',
      icon: Terminal,
      keywords: ['terminal', 'shell', 'cli', 'console', 'cmd', '終端機', '隱藏'],
      onSelect: () => {
        handleOpenChange(false);
        window.requestAnimationFrame(() => {
          openTerminalOverlay();
        });
      },
    });

    items.push({
      id: 'action:play-404-snake',
      group: 'actions',
      title: '遊玩 404 貪食蛇',
      subtitle: '前往 404 彩蛋小遊戲',
      meta: '/404-snake',
      icon: Gamepad2,
      keywords: ['snake', 'game', '404', 'easter egg', 'play', '貪食蛇', '遊戲', '彩蛋'],
      onSelect: () => {
        runAndClose(() => {
          navigateRawPath('/404-snake');
        });
      },
    });

    // 3. Specific Music Tracks
    audio.tracks.forEach((track, index) => {
      const isCurrent = index === audio.trackIndex;
      items.push({
        id: `track:${track.id}`,
        group: 'tracks',
        title: track.title,
        subtitle: track.artist ? `切換並播放 · ${track.artist}` : '切換並播放此曲目',
        meta: track.durationLabel,
        badge: isCurrent ? (audio.isPlaying ? '播放中' : '目前曲目') : undefined,
        icon: Disc3,
        keywords: [
          'music',
          'track',
          'song',
          'play',
          '音樂',
          '曲目',
          track.id,
          track.artist ?? '',
        ],
        onSelect: () => {
          runAndClose(() => {
            audio.selectTrack(index, true);
          });
        },
      });
    });

    // 4. Projects
    for (const project of projects) {
      items.push({
        id: `project:${project.slug}`,
        group: 'projects',
        title: project.title,
        subtitle: project.summary,
        meta: [project.category, PROJECT_STATUS_LABELS[project.status]].filter(Boolean).join(' · '),
        icon: Folder,
        keywords: [
          'project',
          '作品',
          project.slug,
          project.category,
          project.role,
          project.period ?? '',
          ...project.tags,
        ],
        onSelect: () => {
          runAndClose(() => {
            void router.navigate({ to: '/projects/$slug', params: { slug: project.slug } });
          });
        },
      });
    }

    // 5. Articles
    for (const article of articles) {
      items.push({
        id: `article:${article.slug}`,
        group: 'articles',
        title: article.title,
        subtitle: article.summary,
        meta: [article.publishedAt, article.readingTime].filter(Boolean).join(' · '),
        icon: FileText,
        keywords: [
          'article',
          'post',
          '文章',
          article.slug,
          article.category ?? '',
          ...article.tags,
        ],
        onSelect: () => {
          runAndClose(() => {
            void router.navigate({ to: '/articles/$slug', params: { slug: article.slug } });
          });
        },
      });
    }

    // 6. Tools
    for (const tool of tools) {
      items.push({
        id: `tool:${tool.slug}`,
        group: 'tools',
        title: tool.title,
        subtitle: tool.subtitle ?? tool.summary,
        meta: [tool.category, tool.version].filter(Boolean).join(' · '),
        icon: Wrench,
        keywords: [
          'tool',
          '工具',
          tool.slug,
          tool.category,
          tool.version,
          tool.summary,
          ...tool.tags,
        ],
        onSelect: () => {
          runAndClose(() => {
            void router.navigate({ to: '/tools' });
          });
        },
      });
    }

    // 7. Friends (external new tab)
    for (const friend of site.friends.items) {
      items.push({
        id: `friend:${friend.href}`,
        group: 'friends',
        title: friend.name,
        subtitle: friend.description ?? friend.href,
        external: true,
        icon: Globe,
        keywords: ['friend', 'link', '朋友', '友站', friend.href, friend.description ?? ''],
        onSelect: () => {
          runAndClose(() => {
            window.open(friend.href, '_blank', 'noopener,noreferrer');
          });
        },
      });
    }

    return items;
  }, [audio, handleOpenChange, navigateRawPath, normalizedPath, router, runAndClose, toast]);

  const { groups, flatItems } = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];

    const grouped = new Map<CommandGroupId, { item: CommandItem; score: number }[]>();
    for (const item of allItems) {
      if (tokens.length === 0) {
        const list = grouped.get(item.group) ?? [];
        list.push({ item, score: 0 });
        grouped.set(item.group, list);
      } else {
        const score = scoreItem(item, tokens);
        if (score >= 0) {
          const list = grouped.get(item.group) ?? [];
          list.push({ item, score });
          grouped.set(item.group, list);
        }
      }
    }

    const nextGroups: CommandGroup[] = [];
    const nextFlat: CommandItem[] = [];

    for (const { id, label } of GROUP_ORDER) {
      const entries = grouped.get(id);
      if (!entries || entries.length === 0) continue;
      if (tokens.length > 0) {
        entries.sort((a, b) => b.score - a.score);
      }
      const groupItems = entries.map((entry) => entry.item);
      nextGroups.push({ id, label, items: groupItems });
      nextFlat.push(...groupItems);
    }

    return { groups: nextGroups, flatItems: nextFlat };
  }, [allItems, query]);

  const safeActiveIndex =
    flatItems.length === 0 ? -1 : Math.max(0, Math.min(activeIndex, flatItems.length - 1));
  const activeItem = safeActiveIndex >= 0 ? flatItems[safeActiveIndex] : undefined;

  // Scroll the keyboard-highlighted item into view
  useEffect(() => {
    if (!open || !activeItem) return;
    const node = itemRefs.current.get(activeItem.id);
    if (!node) return;
    node.scrollIntoView({ block: 'nearest' });
  }, [activeItem, open]);

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      activeItem?.onSelect();
    }
  };

  let runningIndex = 0;

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim/80 backdrop-blur-sm transition-opacity duration-200 ease-[var(--ease-out-strong)] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />

        <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center px-4 pt-[min(12dvh,96px)] pb-6 sm:px-6">
          <Dialog.Popup
            data-allow-tab="true"
            aria-describedby={undefined}
            className="glass-surface pointer-events-auto flex max-h-[min(72dvh,600px)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-rule/60 bg-[#0D1019]/82 text-ink shadow-[0_24px_80px_rgba(3,5,10,0.65)] backdrop-blur-2xl transition-[opacity,transform] duration-200 ease-[var(--ease-out-strong)] data-[starting-style]:translate-y-2 data-[starting-style]:scale-[0.985] data-[starting-style]:opacity-0 data-[ending-style]:translate-y-2 data-[ending-style]:scale-[0.985] data-[ending-style]:opacity-0"
          >
            <Dialog.Title className="sr-only">指令面板</Dialog.Title>

            {/* Clean borderless search header */}
            <div className="flex items-center gap-3 border-b border-rule/45 px-6 py-4">
              <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                  activeItem ? `${listId}-${activeItem.id}` : undefined
                }
                aria-label="搜尋頁面、文章、作品、工具、朋友或動作"
                value={query}
                data-allow-tab="true"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="搜尋頁面、作品、文章、曲目或輸入動作…"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink placeholder:text-muted/60 focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="清除搜尋"
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <Dialog.Close
                aria-label="關閉指令面板"
                className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
              >
                <span className="font-mono text-[10px] tracking-wider">ESC</span>
              </Dialog.Close>
            </div>

            {/* Grouped results list */}
            <div
              id={listId}
              role="listbox"
              aria-label="搜尋結果"
              className="dark-scrollbar flex-1 overflow-y-auto px-3 py-3"
            >
              {groups.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                  <p className="m-0 text-sm text-ink-secondary">
                    找不到與「<span className="text-ink">{query.trim()}</span>」相符的項目
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                    className="cursor-pointer rounded-full border border-rule/60 bg-transparent px-3.5 py-1.5 text-xs text-muted transition-colors duration-150 hover:border-rule hover:bg-surface-subtle hover:text-ink"
                  >
                    重設搜尋條件
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {groups.map((group) => (
                    <section key={group.id} aria-label={group.label} className="space-y-1">
                      <div className="flex items-center justify-between px-3 pt-1 pb-1">
                        <span className="text-[11px] font-medium tracking-wider text-muted/85">
                          {group.label}
                        </span>
                        <span className="font-mono text-[10px] text-muted/60 tabular-nums">
                          {group.items.length}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        {group.items.map((item) => {
                          const itemIndex = runningIndex;
                          runningIndex += 1;
                          const isActive = itemIndex === safeActiveIndex;
                          const Icon = item.icon;

                          return (
                            <button
                              key={item.id}
                              id={`${listId}-${item.id}`}
                              ref={(node) => {
                                if (node) {
                                  itemRefs.current.set(item.id, node);
                                } else {
                                  itemRefs.current.delete(item.id);
                                }
                              }}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              onMouseMove={() => {
                                if (safeActiveIndex !== itemIndex) {
                                  setActiveIndex(itemIndex);
                                }
                              }}
                              onClick={() => item.onSelect()}
                              className={cn(
                                'group flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 px-3 py-2.5 text-left transition-colors duration-150',
                                isActive
                                  ? 'bg-surface-subtle text-ink'
                                  : 'bg-transparent text-ink-secondary hover:bg-surface-subtle/60 hover:text-ink',
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors duration-150',
                                  isActive
                                    ? 'bg-accent-soft text-accent'
                                    : 'bg-surface-subtle/70 text-muted group-hover:text-ink-secondary',
                                )}
                              >
                                <Icon className="size-4" aria-hidden="true" />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="truncate text-sm font-medium text-ink">
                                    {item.title}
                                  </span>
                                  {item.badge ? (
                                    <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent">
                                      {item.badge}
                                    </span>
                                  ) : null}
                                </div>
                                {item.subtitle ? (
                                  <p className="m-0 mt-0.5 truncate text-xs text-muted">
                                    {item.subtitle}
                                  </p>
                                ) : null}
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {item.meta ? (
                                  <span className="hidden font-mono text-[11px] text-muted/75 tabular-nums sm:inline">
                                    {item.meta}
                                  </span>
                                ) : null}
                                {item.external ? (
                                  <ArrowUpRight
                                    className="size-3.5 text-muted/70 transition-colors duration-150 group-hover:text-ink-secondary"
                                    aria-hidden="true"
                                  />
                                ) : isActive ? (
                                  <CornerDownLeft
                                    className="size-3.5 text-accent/90"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>

            {/* Quiet keyboard hints footer */}
            <footer className="flex items-center justify-between gap-4 border-t border-rule/45 px-6 py-3 text-[11px] text-muted/75">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <kbd className="font-mono text-[10px] text-ink-secondary">↑↓</kbd>
                  <span>移動</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd className="font-mono text-[10px] text-ink-secondary">Enter</kbd>
                  <span>執行</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd className="font-mono text-[10px] text-ink-secondary">Esc</kbd>
                  <span>關閉</span>
                </span>
              </div>

              <span className="hidden font-mono text-[10px] text-muted/70 tabular-nums sm:inline">
                {flatItems.length} 項結果 · Cmd/Ctrl+K
              </span>
            </footer>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default CommandPalette;
