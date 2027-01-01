/** One small drawing per lecture of the navigation course, 160 by 100. */
const W = '#fff', M = '#8b8b8b', G = '#76b900', T = '#5fc4cf';
const line = (d: string, c = W, w = 4, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const box = (x: number, y: number, w: number, h: number, c: string, r = 2, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`;
const arrow = (x: number, y: number, X: number, Y: number, c: string) => { const l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l; return line(`M${x} ${y}L${X} ${Y}M${X - 7 * u + 5 * v} ${Y - 7 * v - 5 * u}L${X} ${Y}L${X - 7 * u - 5 * v} ${Y - 7 * v + 5 * u}`, c, 3); };
const ground = line('M10 90H150', '#444', 2);
/** The robot from the side, its middle at x. */
const side = (x: number) => box(x - 22, 62, 44, 18, W, 6) + box(x - 22, 73, 44, 4, G, 1) + line(`M${x + 8} 62V50`, M, 3) + box(x + 3, 44, 10, 7, W) + dot(x - 13, 82, 8, '#222') + dot(x + 13, 82, 8, '#222') + [-13, 13].map(d => `<circle cx="${x + d}" cy="82" r="7" fill="none" stroke="${W}" stroke-width="2"/>`).join('');
/** The robot from above, facing right. */
const top = (x: number, y: number) => box(x - 11, y - 8, 22, 16, W, 4) + box(x + 5, y - 5, 3, 10, G, 1);
const printer = (x: number) => box(x, 50, 34, 38, M, 4) + box(x + 6, 42, 22, 10, W) + box(x + 6, 66, 22, 4, '#222', 1);
export const art: Record<number, string> = {
  1: [[8, M], [62, W], [116, G]].map(([x, c]) => box(x as number, 34, 36, 32, 'none', 7, `stroke="${c}" stroke-width="3"`)).join('') + arrow(46, 50, 59, 50, M) + arrow(100, 50, 113, 50, M) + line('M17 44H35M17 50H35M17 56H28', M, 2) + line('M70 58L77 46L84 53L91 42', W, 3) + `<circle cx="134" cy="50" r="9" fill="none" stroke="${G}" stroke-width="3"/>`,
  2: ground + side(36) + [58, 68, 80].map(b => line(`M50 47L112 ${b}`, G, 1.5, 'opacity=".8"')).join('') + [[112, 54], [112, 63], [112, 72], [112, 81], [121, 54], [130, 54], [130, 63], [130, 72], [130, 81], [130, 45], [130, 36]].map(([x, y]) => box(x, y, 8, 8, W, 1)).join(''),
  3: box(34, 8, 92, 84, '#39549c', 26) + box(44, 17, 72, 66, '#e2726e', 20) + box(53, 25, 54, 50, T, 14) + box(70, 40, 20, 20, W),
  4: [0, 1, 2, 3, 4, 5, 6].map(i => line(`M${20 + i * 20} 10V90`, '#333', 1)).join('') + [0, 1, 2, 3, 4].map(i => line(`M20 ${10 + i * 20}H140`, '#333', 1)).join('') + box(60, 30, 20, 60, M) + box(100, 10, 20, 40, M) + line('M30 80L50 60V30L70 18L90 30V60L110 70H130', G, 4) + dot(30, 80, 6, W) + dot(130, 70, 6, G),
  5: top(24, 50) + [-38, -25, -12, 14, 27, 40].map(d => line(`M38 50Q86 50 138 ${50 + d}`, M, 2, 'opacity=".7"')).join('') + line('M38 50Q86 50 138 51', G, 4) + box(104, 76, 18, 18, W),
  6: box(44, 24, 72, 52, 'none', 10, `stroke="${W}" stroke-width="4"`) + [[54, 24], [106, 24], [54, 76], [106, 76]].map(([x, y]) => `<g transform="rotate(-35 ${x} ${y})">${box(x - 12, y - 6, 24, 12, G, 4, 'stroke="#111" stroke-width="2"')}</g>`).join('') + arrow(70, 57, 92, 41, W),
  7: line('M80 24V42M30 42H130M30 42V58M80 42V58M130 42V58', M, 3) + box(64, 8, 32, 18, W, 5) + box(14, 58, 32, 18, M, 5) + box(64, 58, 32, 18, M, 5) + box(114, 58, 32, 18, G, 5) + line('M137 84A9 9 0 1 1 128 80', G, 3),
  8: line('M14 84C44 84 40 62 72 66S112 82 146 74', M, 3, 'stroke-dasharray="2 7"') + [[18, 34, 0], [64, 20, 1], [110, 32, 0]].map(([x, y, on]) => box(x, y, 34, 26, '#1d2023', 3, `stroke="${on ? G : M}" stroke-width="3"`) + (on ? box(x + 10, y + 10, 14, 11, W) + box(x + 13, y + 6, 8, 5, M) : line(`M${x + 8} ${y + 18}H${x + 26}`, M, 2))).join('') + line('M81 48V62', G, 2),
  9: ground + side(42) + printer(106) + arrow(70, 72, 98, 72, G),
  10: `<path d="M12 18H72A8 8 0 0 1 80 26V50A8 8 0 0 1 72 58H38L24 72V58H20A8 8 0 0 1 12 50V26A8 8 0 0 1 20 18z" fill="none" stroke="${W}" stroke-width="3"/>` + line('M24 32H66M24 44H52', W, 3) + [[22, G], [46, G], [70, M]].map(([y, c], i) => `<circle cx="102" cy="${y}" r="8" fill="none" stroke="${c}" stroke-width="3"/>` + line(`M118 ${y}H146`, c as string, 4) + (i < 2 ? line(`M98 ${y}L101 ${(y as number) + 3}L106 ${(y as number) - 4}`, G, 2) : '')).join(''),
};
