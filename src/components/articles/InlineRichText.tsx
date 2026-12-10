import { Fragment, type ReactNode } from 'react';

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`)/g;
const TOKEN_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

function renderCodeOrText(text: string): ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, index): ReactNode => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          className="mx-0.5 break-words rounded border border-rule bg-surface-subtle px-1.5 py-0.5 font-mono text-[0.86em] text-ink select-text"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function renderFormattedText(text: string): ReactNode {
  const parts = text.split(INLINE_PATTERN);
  return parts.map((part, index): ReactNode => {
    if (!part) return null;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return <Fragment key={index}>{renderCodeOrText(part)}</Fragment>;
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {renderCodeOrText(part.slice(2, -2))}
        </strong>
      );
    }

    return <Fragment key={index}>{part}</Fragment>;
  });
}

/** Render lightweight inline markdown (`code`, **bold**, [link](https://...)) safely as React nodes. */
export function InlineRichText({ text }: { text: string }) {
  const parts = text.split(TOKEN_PATTERN);

  return (
    <>
      {parts.map((part, index): ReactNode => {
        if (!part) return null;

        if (
          (part.startsWith('`') && part.endsWith('`') && part.length >= 2) ||
          (part.startsWith('**') && part.endsWith('**') && part.length >= 4)
        ) {
          return <Fragment key={index}>{renderFormattedText(part)}</Fragment>;
        }

        const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
        if (linkMatch) {
          const [, label, href] = linkMatch;
          return (
            <a
              key={index}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-rule underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              {renderFormattedText(label ?? '')}
            </a>
          );
        }

        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}
