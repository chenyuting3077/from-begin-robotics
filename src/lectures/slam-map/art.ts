/** One small drawing per lecture of the LiDAR SLAM course, 160 by 100. */
const W = '#fff', M = '#8b8b8b', G = '#76b900', B = '#6aa6e8';
const line = (d: string, c = W, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const dots = (p: number[][], c = B, r = 2.5) => p.map(([x, y]) => dot(x, y, r, c)).join('');
const ring = (x: number, y: number, r: number, c: string, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const arrow = (x: number, y: number, X: number, Y: number, c: string) => { const l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l; return line(`M${x} ${y}L${X} ${Y}M${X - 7 * u + 5 * v} ${Y - 7 * v - 5 * u}L${X} ${Y}L${X - 7 * u - 5 * v} ${Y - 7 * v + 5 * u}`, c); };
/** The robot from above, turned by `a` degrees. */
const bot = (x: number, y: number, a = 0, c = W) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-12" y="-9" width="24" height="18" rx="4" fill="${c}"/><rect x="6" y="-5" width="3" height="10" rx="1" fill="${G}"/></g>`;
const row = (n: number, f: (i: number) => number[]) => Array.from({ length: n }, (_, i) => f(i));
const word = (x: number, y: number, s: string, c: string) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-weight="700" fill="${c}">${s}</text>`;
const camera = (x: number, y: number) => `<rect x="${x - 15}" y="${y - 10}" width="30" height="20" rx="4" fill="${W}"/>` + dot(x, y, 6, '#222') + dot(x, y, 3, G);
const chip = (x: number, y: number) => `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" fill="none" stroke="${W}" stroke-width="3"/>` + line([-7, 0, 7].map(d => `M${x + d} ${y - 19}V${y - 14}M${x + d} ${y + 14}V${y + 19}`).join(''), M, 2);
const loop = 'M40 78C14 70 16 26 48 20S140 14 142 48S92 88 62 82';
export const art: string[] = [
  line('M14 16H146V84H100M60 84H14z', M) + bot(80, 50) + [[-60, -28], [0, -32], [60, -28], [64, 20], [-64, 20]].map(([x, y]) => line(`M80 50L${80 + x} ${50 + y}`, B, 1.5, 'opacity=".7"')).join('') + word(80, 98, '?', G),
  line('M80 58H140', M, 2, 'stroke-dasharray="4 5"') + bot(80, 58, -35) + arrow(92, 49, 126, 25, G) + line('M118 58A38 38 0 0 0 111 36', W, 2),
  ring(80, 50, 36, M, 2) + arrow(80, 50, 114, 38, W) + arrow(80, 50, 105, 24, G) + line('M118 30A42 42 0 0 0 110 21', G),
  line('M24 86V56M24 86H54', M) + bot(112, 36, -20) + arrow(28, 82, 96, 44, G),
  bot(30, 72, 0, '#555') + bot(72, 62, -18, '#999') + bot(118, 36, -36) + line('M44 72Q84 70 106 46', G, 2, 'stroke-dasharray="3 5"'),
  line('M16 24Q70 128 144 18', M) + dot(40, 57, 5, W) + arrow(40, 57, 62, 75, G) + dot(82, 76, 4, G),
  line('M14 82C50 82 56 20 80 20S110 82 146 82', G) + line('M14 84H146', '#555', 2) + dots([[56, 92], [68, 92], [76, 92], [82, 92], [90, 92], [104, 92]], W),
  line('M18 78L142 22', G) + [[34, 58], [56, 74], [78, 38], [100, 54], [122, 20]].map(([x, y]) => line(`M${x} ${y}V${78 - (x - 18) * 56 / 124}`, M, 2) + dot(x, y, 4, W)).join(''),
  `<ellipse cx="62" cy="50" rx="44" ry="26" fill="none" stroke="${M}" stroke-width="2"/><ellipse cx="102" cy="50" rx="30" ry="36" fill="none" stroke="${B}" stroke-width="2"/><ellipse cx="86" cy="50" rx="15" ry="18" fill="${G}" fill-opacity=".35" stroke="${G}" stroke-width="3"/>` + dot(86, 50, 3, W),
  chip(46, 50) + line('M76 50C82 30 88 70 94 48S104 62 110 44S122 64 128 46S138 54 146 42', G, 2.5),
  line('M14 76C50 74 78 66 104 44S136 22 146 20', M, 2, 'stroke-dasharray="4 5"') + line('M14 76C50 76 90 78 146 70', G) + `<g transform="translate(96 24) rotate(-25)"><rect x="-7" y="-7" width="14" height="14" rx="2" fill="${W}"/><rect x="-26" y="-5" width="15" height="10" fill="${B}"/><rect x="11" y="-5" width="15" height="10" fill="${B}"/></g>` + line('M96 38V66', W, 2, 'stroke-dasharray="2 5"'),
  ring(24, 58, 10, W) + ring(136, 58, 10, W) + line('M36 58H124', G, 4) + line(row(11, i => [40 + i * 8]).map(([x]) => `M${x} 34V44`).join(''), M, 2) + line('M36 50H124', M, 1),
  dots([[24, 26], [38, 60], [52, 34], [66, 78], [84, 28], [112, 74], [124, 30], [140, 56], [30, 84], [98, 88]]) + ring(92, 52, 22, G, 2) + dot(92, 52, 5, W) + dot(104, 44, 4, G) + line('M92 52L104 44', G, 2),
  line('M18 18H142V82H18z', W, 4) + line('M70 18V48M70 82V68M104 82V50H142', W, 4) + line('M34 34H56V58H88V34H122', G, 2, 'stroke-dasharray="3 5"') + bot(122, 34),
  dots(row(9, i => [22 + i * 13, 34 + 8 * Math.sin(i * 0.9)]), M, 3) + dots(row(9, i => [32 + i * 13, 58 + 8 * Math.sin(i * 0.9)]), B, 3) + arrow(80, 92, 80, 74, G),
  chip(34, 50) + dots(row(7, i => [112 + 4 * Math.cos(i), 24 + i * 9]), B, 3) + line('M56 50H72M104 50H90', M) + ring(81, 50, 8, G, 4),
  dots(row(40, i => [16 + (i % 10) * 14, 22 + Math.floor(i / 10) * 14]), B, 2.5) + line('M80 72V82M44 90H116M44 90V94M80 82V94M116 90V94', G, 2),
  line(loop, M, 2) + [[40, 78], [22, 50], [48, 20], [96, 17], [140, 40], [120, 76], [62, 82]].map(([x, y]) => dot(x, y, 5, W)).join('') + line('M40 78L62 82', G, 4),
  line('M16 18H144V82H16zM66 18V50M106 82V54', M) + `<path d="M88 66C74 50 76 32 88 32S102 50 88 66z" fill="${G}"/>` + dot(88, 44, 4, '#111'),
  line('M18 20H142V82H18zM18 40H142M18 61H142M62 20V82M102 20V82', M, 2) + [[82, 51], [122, 30], [82, 72], [122, 72]].map(([x, y]) => line(`M${x - 6} ${y}L${x - 1} ${y + 5}L${x + 7} ${y - 5}`, G)).join('') + line('M28 30H50M28 51H46M28 72H50', W),
  camera(34, 50) + line('M52 44L96 20M52 56L96 80', M, 2) + line('M98 18H144V82H98z', W) + `<rect x="108" y="30" width="12" height="12" fill="${M}"/><rect x="120" y="42" width="12" height="12" fill="${G}"/><rect x="108" y="54" width="12" height="12" fill="#555"/>`,
  camera(28, 24) + chip(28, 72) + dots(row(5, i => [134, 28 + i * 11]), B, 3) + line('M48 28L72 44M48 68L72 56M126 50H98', M) + ring(84, 50, 10, G, 4),
];
