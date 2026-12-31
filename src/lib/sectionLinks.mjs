/** Rehype plugin: links "section 3" and "第 3 節" in a lecture to its heading "3. …". Usage: rehypePlugins: [rehypeHeadingIds, sectionLinks]. */
const SKIP = new Set(['a', 'code', 'pre', 'h1', 'h2', 'h3', 'summary', 'svg']);
const MENTION = /第 (\d+) 節|\bsection (\d+)|\bsections \d+(?:(?:,| and|, and) \d+)*/gi;
const textOf = node => node.value ?? (node.children ?? []).map(textOf).join('');

export function sectionLinks() {
  return tree => {
    const ids = new Map();
    const collect = node => {
      const n = node.tagName === 'h2' && textOf(node).match(/^(\d+)\. /)?.[1];
      if (n) ids.set(n, node.properties.id);
      node.children?.forEach(collect);
    };
    const anchor = (n, value) => ids.has(n) ? { type: 'element', tagName: 'a', properties: { href: `#${ids.get(n)}` }, children: [{ type: 'text', value }] } : { type: 'text', value };
    const split = value => {
      const out = [];
      let from = 0;
      const add = (at, n, words) => { out.push({ type: 'text', value: value.slice(from, at) }, anchor(n, words)); from = at + words.length; };
      for (const m of value.matchAll(MENTION)) {
        const n = m[1] ?? m[2];
        if (n) add(m.index, n, m[0]);
        else for (const d of m[0].matchAll(/\d+/g)) add(m.index + d.index, d[0], d[0]);
      }
      out.push({ type: 'text', value: value.slice(from) });
      return out.filter(node => node.type !== 'text' || node.value);
    };
    const walk = node => {
      if (!node.children || SKIP.has(node.tagName)) return;
      node.children = node.children.flatMap((child, i) => {
        if (child.type !== 'text') { walk(child); return [child]; }
        // "<L n={16} />, section 5" is a section of the other lecture
        const other = node.children[i - 1]?.name === 'L' && /^(, section|的?第 \d+ 節)/.test(child.value);
        return other ? [child] : split(child.value);
      });
    };
    collect(tree);
    walk(tree);
  };
}
