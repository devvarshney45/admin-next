// Small, safe rich-text format used by every richtext field: a Markdown subset
// (## headings, **bold**, *italic*, [links](url), - lists, blank-line paragraphs).
// Rendering builds React elements directly — no HTML injection — and only allows
// safe link schemes, so staff previews match what the public site will show.
import { Fragment } from 'react';

const SAFE_HREF = /^(https?:\/\/|\/|mailto:|tel:|#)/i;

function inline(text, keyBase) {
  const out = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyBase}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (SAFE_HREF.test(m[5])) out.push(<a key={k} href={m[5]} onClick={(e) => e.preventDefault()} title={m[5]}>{m[4]}</a>);
    else out.push(m[0]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function parseBlocks(src = '') {
  const blocks = [];
  let list = null;
  for (const raw of String(src).split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (/^\s*[-*] /.test(line)) {
      if (!list) { list = { type: 'ul', items: [] }; blocks.push(list); }
      list.items.push(line.replace(/^\s*[-*] /, ''));
      continue;
    }
    list = null;
    if (!line.trim()) { blocks.push({ type: 'gap' }); continue; }
    const h = line.match(/^(#{2,3}) (.*)$/);
    if (h) { blocks.push({ type: `h${h[1].length}`, text: h[2] }); continue; }
    const prev = blocks[blocks.length - 1];
    if (prev && prev.type === 'p') prev.text += ` ${line}`;
    else blocks.push({ type: 'p', text: line });
  }
  return blocks.filter((b) => b.type !== 'gap');
}

export function RichText({ value }) {
  const blocks = parseBlocks(value);
  if (!blocks.length) return <p className="muted">Nothing here yet.</p>;
  return (
    <div className="rich">
      {blocks.map((b, i) => {
        if (b.type === 'h2') return <h3 key={i}>{inline(b.text, i)}</h3>;
        if (b.type === 'h3') return <h4 key={i}>{inline(b.text, i)}</h4>;
        if (b.type === 'ul') return <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</ul>;
        return <p key={i}>{inline(b.text, i)}</p>;
      })}
    </div>
  );
}

export const plain = (value = '') =>
  String(value).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^#{2,3} /gm, '').replace(/^\s*[-*] /gm, '• ');

export const Frag = Fragment;
