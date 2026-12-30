/** One small drawing per lecture of the MuJoCo course, 160 by 100. */
const W = '#fff', M = '#8b8b8b', G = '#76b900';
const line = (d: string, c = W, w = 4, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const arrow = (x: number, y: number, dx: number, dy: number, c: string) => { const l = Math.hypot(dx, dy), u = dx / l, v = dy / l, X = x + dx, Y = y + dy; return line(`M${x} ${y}L${X} ${Y}M${X - 8 * u + 5 * v} ${Y - 8 * v - 5 * u}L${X} ${Y}L${X - 8 * u - 5 * v} ${Y - 8 * v + 5 * u}`, c, 3); };
const ground = line('M10 90H150', '#444', 2);
/** The wheeled biped: a trunk, a bent leg and a wheel. */
const wheeled = (x: number, tilt = 0, c = W) => `<g transform="rotate(${tilt} ${x} 80)"><rect x="${x - 20}" y="20" width="40" height="20" rx="6" fill="${c}"/>${line(`M${x} 38L${x + 15} 58L${x} 79`, c, 5)}</g><circle cx="${x}" cy="79" r="10" fill="#222" stroke="${c}" stroke-width="3"/>`;
const duck = (x: number, tilt = 0) => `<g transform="rotate(${tilt} ${x} 88)"><path d="M${x + 24} 14L${x + 35} 19L${x + 24} 22z" fill="${M}"/><rect x="${x - 2}" y="9" width="28" height="14" rx="5" fill="${W}"/>${line(`M${x + 8} 22V30`, M, 4)}<rect x="${x - 18}" y="28" width="34" height="22" rx="8" fill="${W}"/>${line(`M${x - 2} 48L${x - 14} 66L${x - 6} 86H${x + 6}`, M, 5)}${line(`M${x + 4} 48L${x + 2} 66L${x + 20} 80L${x + 31} 77`, W, 5)}</g>`;
export const art: Record<number, string> = {
  1: ground + wheeled(80) + line('M108 46A17 17 0 0 1 107 70', G, 3) + dot(95, 58, 5, G) + dot(80, 38, 5, G),
  2: ground + `<g transform="translate(-38)">${wheeled(80)}</g>` + [-24, -12, 12, 24].map(a => `<g opacity=".6" transform="rotate(${a} 116 38)">${line('M116 38L131 58L116 79', M, 3)}<circle cx="116" cy="79" r="9" fill="none" stroke="${M}" stroke-width="2"/></g>`).join('') + `<rect x="96" y="20" width="40" height="20" rx="6" fill="${W}"/>` + [[42, '5 ms'], [116, '20 ms']].map(([x, t]) => `<text x="${x}" y="13" text-anchor="middle" font-size="13" font-weight="600" fill="${W}">${t}</text>`).join(''),
  3: ground + wheeled(80) + arrow(80, 4, 0, 14, M) + arrow(112, 88, 0, -30, G),
  4: ground + wheeled(80, 16) + arrow(12, 34, 34, 0, M) + arrow(96, 80, 30, 0, G),
  5: [[22, 66], [52, 32], [82, 66], [112, 32]].map(([x, y]) => `<rect x="${x}" y="${y}" width="24" height="13" rx="6" fill="#2c4308" stroke="${G}" stroke-width="2"/>`).join('') + line('M14 58C36 62 44 44 64 46S92 62 108 52S136 42 150 46', W, 3),
  6: ground + line('M66 14L98 48L70 82H92', W, 7) + line('M66 14V44', M, 2, 'stroke-dasharray="4 5"') + line('M66 38A24 24 0 0 0 82 31', G, 3) + line('M88 60A16 16 0 0 0 108 58', G, 3) + dot(66, 14, 6, G) + dot(98, 48, 6, G),
  7: ground + dot(80, 26, 11, W) + line('M80 37L62 84', M, 3, 'stroke-dasharray="4 5"') + `<rect x="34" y="82" width="44" height="8" rx="4" fill="${G}"/><rect x="100" y="82" width="44" height="8" rx="4" fill="none" stroke="${G}" stroke-width="2"/>` + arrow(62, 80, 7, -26, G) + [98, 113, 126].map((x, i) => dot(x, 26, 5 - i, M)).join(''),
  8: ground + duck(76) + arrow(118, 40, 28, 0, G),
  9: ground + `<g transform="translate(-1 17) scale(.75)">${duck(76, -84)}</g><g transform="translate(42 22) scale(.75)">${duck(108)}</g>` + line('M72 36A11 11 0 1 1 83 47M83 47L90 41M83 47L90 53', G, 3) + [[34, 'first try'], [126, 'many tries']].map(([x, t]) => `<text x="${x}" y="13" text-anchor="middle" font-size="13" font-weight="600" fill="${W}">${t}</text>`).join(''),
  10: ground + duck(92, 7) + arrow(16, 38, 44, 0, M),
};
