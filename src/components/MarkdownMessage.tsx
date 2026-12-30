import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { getTextDirection } from '../lib/language';

interface MarkdownMessageProps {
  content: string;
  language?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded-md bg-slate-200/80 dark:bg-white/10 px-1.5 py-0.5 font-mono-num text-[0.88em] text-slate-900 dark:text-violet-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

const CodeBlock: React.FC<{ code: string; lang: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div dir="ltr" className="my-3 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-white/[0.03]">
        <span className="text-xs font-mono-num text-slate-400">{lang || 'code'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors"
          aria-label="Copy code"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[13px] leading-relaxed font-mono-num">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, language = 'en' }) => {
  const dir = getTextDirection(language);
  const blocks: React.ReactNode[] = [];
  const codeParts = content.split(/```/);

  codeParts.forEach((part, partIdx) => {
    if (partIdx % 2 === 1) {
      const firstNewline = part.indexOf('\n');
      const lang = firstNewline !== -1 ? part.slice(0, firstNewline).trim() : '';
      const code = firstNewline !== -1 ? part.slice(firstNewline + 1).replace(/\n$/, '') : part;
      blocks.push(<CodeBlock key={`code-${partIdx}`} code={code} lang={lang} />);
      return;
    }

    const lines = part.split('\n');
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = (keySuffix: string) => {
      if (listItems.length === 0 || !listType) return;
      const items = [...listItems];
      const currentType = listType;
      listItems = [];
      listType = null;

      if (currentType === 'ul') {
        blocks.push(
          <ul key={`ul-${partIdx}-${keySuffix}`} className="my-2.5 space-y-1.5 list-disc ps-5">
            {items.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ul>,
        );
      } else {
        blocks.push(
          <ol key={`ol-${partIdx}-${keySuffix}`} className="my-2.5 space-y-1.5 list-decimal ps-5">
            {items.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ol>,
        );
      }
    };

    lines.forEach((rawLine, lineIdx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(`${lineIdx}`);
        return;
      }

      const ulMatch = line.match(/^[-*•]\s+(.*)$/);
      const olMatch = line.match(/^\d+[.)]\s+(.*)$/);

      if (ulMatch) {
        if (listType === 'ol') flushList(`${lineIdx}-switch`);
        listType = 'ul';
        listItems.push(ulMatch[1]);
        return;
      }

      if (olMatch) {
        if (listType === 'ul') flushList(`${lineIdx}-switch`);
        listType = 'ol';
        listItems.push(olMatch[1]);
        return;
      }

      flushList(`${lineIdx}`);

      if (line.startsWith('### ')) {
        blocks.push(
          <h4 key={`h4-${partIdx}-${lineIdx}`} className="mt-4 mb-1.5 text-[15px] font-semibold text-slate-950 dark:text-white">
            {renderInline(line.slice(4))}
          </h4>,
        );
      } else if (line.startsWith('## ')) {
        blocks.push(
          <h3 key={`h3-${partIdx}-${lineIdx}`} className="mt-4 mb-1.5 text-base font-semibold text-slate-950 dark:text-white">
            {renderInline(line.slice(3))}
          </h3>,
        );
      } else if (line.startsWith('# ')) {
        blocks.push(
          <h2 key={`h2-${partIdx}-${lineIdx}`} className="mt-4 mb-2 text-lg font-semibold text-slate-950 dark:text-white">
            {renderInline(line.slice(2))}
          </h2>,
        );
      } else if (line.startsWith('> ')) {
        blocks.push(
          <blockquote
            key={`bq-${partIdx}-${lineIdx}`}
            className="my-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] px-4 py-2.5 text-slate-700 dark:text-slate-300"
          >
            {renderInline(line.slice(2))}
          </blockquote>,
        );
      } else {
        blocks.push(
          <p key={`p-${partIdx}-${lineIdx}`} className="my-2 leading-[1.68] first:mt-0 last:mb-0">
            {renderInline(line)}
          </p>,
        );
      }
    });

    flushList('end');
  });

  return (
    <div dir={dir} className="text-[15px] text-slate-800 dark:text-slate-200 break-words">
      {blocks}
    </div>
  );
};
