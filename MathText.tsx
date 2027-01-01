import { Fragment } from 'react';
import katex from 'katex';

// $$…$$, \[…\], \(…\), then $…$ (no inner edge spaces, so "$5 and $10" stays text).
const MATH = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\\n])+?(?<!\s)\$(?!\d))/g;

/** Undo double-escaped delimiters, and JSON escapes that turned "\frac" or "\times" into control characters. */
const normalize = (text: string) => text
  .replace(/\\\\(?=[()]|\[(?!\d)|\])/g, '\\')
  .replace(/\f(?=[a-z])/g, '\\f')
  .replace(/\t(?=(imes|heta|ext|an|o)\b|herefore|riangle)/g, '\\t')
  .replace(/\x08(?=[a-z])/g, '\\b')
  .replace(/\r(?=(ight|ho|angle)\b)/g, '\\r');

function render(token: string) {
  const block = token.startsWith('$$') || token.startsWith('\\[');
  const size = token.startsWith('$') && !block ? 1 : 2;
  const body = token.slice(size, -size).replace(/\\\\(?=[a-zA-Z]{2})/g, '\\');
  try {
    const html = katex.renderToString(body, { displayMode: block, throwOnError: true, trust: false });
    return <span className={block ? 'math-block block' : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
  } catch {
    return <>{token}</>;
  }
}

const bold = (text: string) => text.split(/\*\*([^*\n]+)\*\*/g)
  .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

export default function MathText({ text }: { text: string }) {
  return (
    <span className="whitespace-pre-wrap break-words">
      {normalize(String(text ?? '')).split(MATH).map((part, i) => (
        <Fragment key={i}>{i % 2 ? render(part) : bold(part)}</Fragment>
      ))}
    </span>
  );
}
