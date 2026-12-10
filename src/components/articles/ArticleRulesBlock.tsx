import { ArticleCopyFrame } from '@/components/articles/ArticleCopyFrame';
import { InlineRichText } from '@/components/articles/InlineRichText';
import type { ArticleBlock } from '@/content/schemas';
import { cn } from '@/lib/cn';

type RulesBlock = Extract<ArticleBlock, { type: 'rules' }>;

/** Serialize a structured rules block into clean plain text ready for pasting. */
export function formatRulesCopyText(
  block: Pick<RulesBlock, 'text' | 'items' | 'ordered' | 'outro'>,
): string {
  const sections: string[] = [];
  const lead = block.text?.trim();
  if (lead) sections.push(lead);

  if (block.items.length > 0) {
    const lines = block.items.map((item, index) => {
      const marker = block.ordered ? `${index + 1}.` : '-';
      const content = item.title ? `${item.title}：${item.text}` : item.text;
      return `${marker} ${content}`;
    });
    sections.push(lines.join('\n'));
  }

  const outro = block.outro?.trim();
  if (outro) sections.push(outro);

  return sections.join('\n\n');
}

export function ArticleRulesBlock({ title, tone, text, ordered, items, outro }: RulesBlock) {
  const ListTag = ordered ? 'ol' : 'ul';
  const copyValue = formatRulesCopyText({ text, ordered, items, outro });

  return (
    <ArticleCopyFrame
      icon="file-text"
      title={title}
      tone={tone}
      accentBorder
      titleClassName={cn(
        'font-semibold',
        tone === 'warm' ? 'text-[var(--glass-warm-ink)]' : 'text-accent',
      )}
      copyValue={copyValue}
      copyLabel={`複製 ${title}`}
      toastSuccessTitle={`已複製「${title}」規則內容`}
      toastErrorDescription="請手動選取規則區塊內容複製。"
    >
      <div className="select-text [&_*]:select-text px-3.5 py-3.5 font-sans text-[0.94rem] leading-[1.82] text-ink-secondary sm:px-4 sm:py-4">
        {text ? (
          <p className="m-0 min-w-0 whitespace-pre-line text-ink">
            <InlineRichText text={text} />
          </p>
        ) : null}
        {items.length > 0 ? (
          <ListTag
            className={cn(
              'm-0 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0',
              text ? 'mt-3' : undefined,
            )}
          >
            {items.map((item, index) => (
              <li
                key={index}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2"
              >
                <span
                  aria-hidden={ordered ? undefined : true}
                  className={cn(
                    'text-muted',
                    ordered ? 'font-mono text-[0.84em] tabular-nums' : undefined,
                  )}
                >
                  {ordered ? `${index + 1}.` : '•'}
                </span>
                <div className="min-w-0">
                  {item.title ? (
                    <strong className="mr-1 font-semibold text-ink">
                      <InlineRichText text={item.title} />：
                    </strong>
                  ) : null}
                  <InlineRichText text={item.text} />
                </div>
              </li>
            ))}
          </ListTag>
        ) : null}
        {outro ? (
          <p
            className={cn(
              'm-0 min-w-0 whitespace-pre-line text-ink',
              text || items.length > 0 ? 'mt-3' : undefined,
            )}
          >
            <InlineRichText text={outro} />
          </p>
        ) : null}
      </div>
    </ArticleCopyFrame>
  );
}
