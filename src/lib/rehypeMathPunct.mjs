/** Keeps inline math together with the full-width punctuation right after it, so a line never starts with "：" or "，". Usage: rehypePlugins: [rehypeKatex, rehypeMathPunct] */
const PUNCT = /^[，。：；、！？）」』】〉》]+/;

export default function rehypeMathPunct() {
  return tree => walk(tree);
}

function walk(node) {
  const kids = node.children;
  if (!kids) return;
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i], next = kids[i + 1];
    const inline = k.type === 'element' && (k.properties?.className ?? []).includes('katex');
    const m = inline && next?.type === 'text' && next.value.match(PUNCT);
    if (m) {
      next.value = next.value.slice(m[0].length);
      kids[i] = { type: 'element', tagName: 'span', properties: { style: 'white-space:nowrap' }, children: [k, { type: 'text', value: m[0] }] };
    } else walk(k);
  }
}
