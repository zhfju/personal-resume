import { ArticleCopyFrame } from '@/components/articles/ArticleCopyFrame';

interface ArticleCodeBlockProps {
  code: string;
  language?: string;
  label?: string;
}

export function ArticleCodeBlock({ code, language, label }: ArticleCodeBlockProps) {
  return (
    <ArticleCopyFrame
      icon="terminal"
      title={label ?? language ?? 'code'}
      meta={label && language ? language : undefined}
      copyValue={code}
      copyLabel={`複製 ${label ?? '程式碼'}`}
      toastSuccessTitle={label ? `已複製「${label}」指令` : '已複製程式碼到剪貼簿'}
      toastErrorDescription="請手動選取程式碼區塊內容複製。"
    >
      <pre className="dark-scrollbar m-0 max-w-full overflow-x-auto px-3.5 py-3.5 font-mono text-[0.82rem] leading-[1.68] text-ink-secondary sm:text-[0.85rem]">
        <code className="select-text whitespace-pre">{code}</code>
      </pre>
    </ArticleCopyFrame>
  );
}
