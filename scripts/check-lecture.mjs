/** Runs every mechanical check on one lecture page and screenshots each figure state. Usage: node scripts/check-lecture.mjs <url> [--src file.mdx] [--out dir] */
import { readFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const url = args[0];
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const src = opt('--src'), out = opt('--out');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const problems = [];
const report = (kind, text) => problems.push(`${kind}: ${text}`);
// older lectures predate these rules, so they warn instead of failing
const warnings = [], warn = (kind, text) => warnings.push(`${kind}: ${text}`);
const reported = new Set(), once = (kind, text) => { if (!reported.has(kind + text)) { reported.add(kind + text); report(kind, text); } };

// Words the glossary's 避免 tables reject; entries qualified like 數據（指 data） need context and are left to review.
const banned = [];
let avoiding = false;
for (const line of readFileSync(new URL('../docs/zh-glossary.md', import.meta.url), 'utf8').split('\n')) {
  if (line.startsWith('## ')) avoiding = line.startsWith('## 避免');
  const cell = avoiding && line.startsWith('| ') && line.split('|')[1].trim();
  if (cell && cell !== '避免' && !/^-+$/.test(cell) && !cell.includes('（')) banned.push(...cell.split('、').map((w) => w.trim()).filter(Boolean));
}
const bannedIn = (text) => banned.filter((w) => text.includes(w));

if (src) {
  const CJK = '[\\u4e00-\\u9fff]';
  const strip = (l) => l.replace(/\$[^$\n]*\$/g, 'M').replace(/<L to="[^"]+"[^>]*\/>/g, src.endsWith('.zh.mdx') ? '第 9 講' : 'lecture 9').replace(/<[^>]+>/g, '');
  readFileSync(src, 'utf8').split('\n').forEach((line, i) => {
    if (/^(import |\$\$|\\|&|\|)/.test(line.trim())) return;
    const s = strip(line), at = `${src}:${i + 1}`;
    // numbers come from the order in src/lib/lectures.ts, so inserting a lecture renumbers every mention
    for (const m of line.replace(/\$[^$\n]*\$/g, 'M').matchAll(/[Ll]ectures? \d+|第 ?\d+ ?講/g)) report('lecture number typed by hand, use <L to="slug" />', `${at} ${m[0]}`);
    for (const w of bannedIn(s)) report('word the glossary avoids', `${at} ${w}`);
    for (const m of s.matchAll(/§ \d/g)) report('space after §', `${at} ${m[0]}`);
    if (src.endsWith('.zh.mdx')) for (const m of s.matchAll(/它|這|那(?!麼)|(?<![因如])此(?!外)|自己|本身|我們|東西/g)) warn('pronoun, name the noun', `${at} …${s.slice(Math.max(0, m.index - 6), m.index + 6)}…`);
    for (const m of s.matchAll(new RegExp(`${CJK}[A-Za-z0-9]|[A-Za-z0-9]${CJK}`, 'g'))) report('no space between Chinese and Latin', `${at} …${s.slice(Math.max(0, m.index - 6), m.index + 8)}…`);
    for (const m of s.matchAll(new RegExp(`${CJK}[,;:!?]|[,;:!?]${CJK}`, 'g'))) report('half-width punctuation in Chinese', `${at} …${s.slice(Math.max(0, m.index - 6), m.index + 8)}…`);
    for (const m of s.matchAll(/[，。；：、（）「」！？] | [，。；：、（）「」！？]/g)) report('space next to full-width punctuation', `${at} …${s.slice(Math.max(0, m.index - 6), m.index + 8)}…`);
    [...s.matchAll(/\*\*/g)].filter((_, k) => k % 2).forEach((m) => {
      if (/[。，：；、！？]/.test(s[m.index - 1] ?? '') && /[^\s。，：；、！？]/.test(s[m.index + 2] ?? ' ')) report('bold closes after punctuation and will not render', `${at} …${s.slice(Math.max(0, m.index - 8), m.index + 6)}…`);
    });
  });
}

// Ubuntu 23.10+ runners forbid the user namespaces Chrome's sandbox needs.
const browser = await puppeteer.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.env.CI ? ['--no-sandbox'] : [])] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { window.__labels = new Map(); });
const missing = new Set(), errors = new Set();
page.on('console', (m) => { const t = m.text(); if (t.startsWith('zh missing:')) missing.add(t.slice(12)); else if (m.type() === 'error') errors.add(t); });
page.on('pageerror', (e) => errors.add(e.message));
page.on('framenavigated', (f) => { if (f === page.mainFrame() && loaded) report('page reloaded during the check', 'a file changed; run again without editing'); });
let loaded = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (out) mkdirSync(out, { recursive: true });

for (const width of [960]) {
  await page.setViewport({ width, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  loaded = true;
  const text = await page.evaluate(() => ({
    katexErrors: document.querySelectorAll('.katex-error').length,
    stars: (document.querySelector('main')?.innerText.match(/\*\*/g) ?? []).length,
    overflow: document.documentElement.scrollWidth - innerWidth,
    zh: document.documentElement.lang.startsWith('zh'),
    main: document.querySelector('main')?.innerText ?? '',
  }));
  if (text.katexErrors) report('formula errors', `${text.katexErrors} at ${width}`);
  if (text.stars) report('unrendered ** in the text', `${text.stars} at ${width}`);
  if (text.overflow > 0) report('horizontal overflow', `${text.overflow}px at ${width}`);
  if (text.zh) for (const w of bannedIn(text.main)) once('word the glossary avoids', `${w} on the page`);
  const steps = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-step]')].map((e) => e.dataset.step))]);
  for (const n of steps) {
    await page.evaluate((n) => document.querySelector(`[data-step="${n}"]`).scrollIntoView({ block: 'start' }), n);
    await wait(800);
    const buttons = await page.evaluate(() => [...document.querySelectorAll('.panel:not([hidden]) .choice button')].map((b) => b.id));
    for (const id of buttons.length ? buttons : [null]) {
      if (id) await page.evaluate((id) => document.getElementById(id).click(), id);
      await wait(1800);
      if (out) await page.screenshot({ path: `${out}/${width}-${n}${id ? '-' + id : ''}.png` });
      const state = `${width}-${n}${id ? '-' + id : ''}`;
      for (const [kind, what] of await page.evaluate(() => {
        const found = [];
        for (const [c, { boxes }] of window.__labels) {
          if (!c.isConnected || c.offsetParent === null || !c.closest('.panel:not([hidden])')) continue;
          const W = c.clientWidth, H = c.clientHeight;
          boxes.forEach((b, i) => {
            if (b.x0 < -1 || b.x1 > W + 1 || b.y0 < -1 || b.y1 > H + 1) found.push(['label cut off', b.text]);
            if (/[\u0300-\u036f]|_[A-Za-z0-9](?![A-Za-z0-9])/.test(b.text)) found.push(['label with a combining mark or underscore', b.text]);
            boxes.slice(i + 1).forEach((o) => {
              const same = o.text === b.text && Math.abs(o.x0 - b.x0) < 1 && Math.abs(o.y0 - b.y0) < 1;
              if (!same && Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0) > 2 && Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0) > 2) found.push(['labels overlap', `${b.text} | ${o.text}`]);
            });
          });
        }
        return found;
      })) once(kind, `${what} (${state})`);
      if (text.zh) for (const w of bannedIn((await page.evaluate(() => [...window.__labels.values()].flatMap((v) => v.boxes.map((b) => b.text)).join('\n'))))) once('word the glossary avoids', `${w} in a figure (${state})`);
      for (let k = 0; k < 4; k++) {
        await page.evaluate(() => document.querySelectorAll('.panel:not([hidden]) input[type=range]').forEach((r) => { r.value = String(+r.min + Math.random() * (+r.max - +r.min)); r.dispatchEvent(new Event('input', { bubbles: true })); }));
        await wait(600);
      }
    }
  }
  loaded = false;
}
await browser.close();

for (const m of missing) report('untranslated', m);
for (const e of errors) report('page error', e);
if (warnings.length) console.log(`warnings (not failing):\n${warnings.join('\n')}`);
console.log(problems.length ? problems.join('\n') : 'all checks passed');
if (out) console.log(`screenshots in ${out}`);
process.exit(problems.length ? 1 : 0);
