import { ArticleCodeBlock } from '@/components/articles/ArticleCodeBlock';
import { InlineRichText } from '@/components/articles/InlineRichText';
import {
  HashcatMaskBuilderLab,
  PdfEofTrimmerLab,
  PdfHashInspectorLab,
} from '@/components/articles/PdfCrackLabs';
import type { ArticleBlock } from '@/content/schemas';
import { cn } from '@/lib/cn';

function renderBlock(block: ArticleBlock, index: number) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p key={index} className="min-w-0">
          <InlineRichText text={block.text} />
        </p>
      );

    case 'code':
      return (
        <ArticleCodeBlock
          key={index}
          code={block.code}
          language={block.language}
          label={block.label}
        />
      );

    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag
          key={index}
          className={cn(
            'm-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5 pl-5 text-[0.96em] leading-[1.85]',
            block.ordered ? 'list-decimal' : 'list-disc',
          )}
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="min-w-0 pl-1 marker:text-muted">
              {item.title ? (
                <strong className="mr-1.5 font-semibold text-ink">
                  <InlineRichText text={item.title} />：
                </strong>
              ) : null}
              <InlineRichText text={item.text} />
            </li>
          ))}
        </ListTag>
      );
    }

    case 'table':
      return (
        <div key={index} className="my-1 min-w-0 max-w-full overflow-x-auto border-y border-rule">
          {block.caption ? (
            <div className="border-b border-rule px-3 py-2 font-mono text-xs text-muted">
              {block.caption}
            </div>
          ) : null}
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule text-xs text-muted">
                {block.headers.map((header, hIdx) => (
                  <th key={hIdx} className="px-3 py-2.5 font-medium">
                    <InlineRichText text={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="text-[0.92rem]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2.5 align-top tabular-nums">
                      <InlineRichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'note':
      return (
        <aside
          key={index}
          className={cn(
            'my-1 min-w-0 border-l-2 py-1 pl-4 text-[0.94em] leading-[1.8] text-ink-secondary sm:pl-5',
            block.tone === 'warm'
              ? 'border-[var(--glass-warm-border)]'
              : 'border-accent/50',
          )}
        >
          {block.title ? (
            <p
              className={cn(
                'mb-1 font-mono text-xs font-semibold',
                block.tone === 'warm' ? 'text-[var(--glass-warm-ink)]' : 'text-accent',
              )}
            >
              {block.title}
            </p>
          ) : null}
          <p>
            <InlineRichText text={block.text} />
          </p>
        </aside>
      );

    case 'lab-pdf-eof':
      return <PdfEofTrimmerLab key={index} {...block} />;

    case 'lab-pdf-hash':
      return <PdfHashInspectorLab key={index} {...block} />;

    case 'lab-hashcat-mask':
      return <HashcatMaskBuilderLab key={index} {...block} />;
  }
}

interface ArticleSectionRendererProps {
  paragraphs: readonly string[];
  blocks: readonly ArticleBlock[];
}

export function ArticleSectionRenderer({ paragraphs, blocks }: ArticleSectionRendererProps) {
  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={`p-${index}`}>
          <InlineRichText text={paragraph} />
        </p>
      ))}
      {blocks.map((block, index) => renderBlock(block, index))}
    </>
  );
}
