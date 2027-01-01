/** Small drawings that several figures of the optimization lecture share. */
import { t, type Lang } from '../../lib/i18n';
import { pen, type Pen, type Point } from '../../lib/svg';
import { ASIDE, CONSTRAINT, GUESS } from './colors';
import './zh';

const { sin, cos } = Math;
/** The robot from the side: one leg with its joint angles, `scale` pixels per metre, and the hip at `hip`. Returns where the wheel is. */
export function miniRobot(p: Pen, hip: Point, thigh: number, calf: number, scale: number, color: string): Point {
  const L = 0.18 * scale, knee: Point = [hip[0] + L * sin(thigh), hip[1] + L * cos(thigh)], wheel: Point = [knee[0] + L * sin(thigh + calf), knee[1] + L * cos(thigh + calf)];
  p.polyline([hip, knee, wheel], { stroke: color, 'stroke-width': 0.035 * scale, 'stroke-linejoin': 'round' });
  p.add('rect', { x: hip[0] - 0.14 * scale, y: hip[1] - 0.12 * scale, width: 0.21 * scale, height: 0.13 * scale, rx: 0.03 * scale, style: `fill:${color};stroke:none` });
  p.dot(wheel, 0.065 * scale, { fill: '#111', stroke: color, 'stroke-width': 0.02 * scale });
  return wheel;
}

/** What the parts of the small problem stand for in the problem of the robot. */
export function meaning(lang: Lang = 'en'): { mark: string; name: string; robot: string }[] {
  const mark = (draw: (p: Pen) => void) => { const p = pen(); draw(p); return p.markup(); };
  return [
    { mark: mark(p => p.add('circle', { cx: 14, cy: 14, r: 10, fill: 'none', stroke: CONSTRAINT, 'stroke-width': 3 })), name: t('blue circle', lang), robot: t('poses that satisfy every constraint', lang) },
    { mark: mark(p => p.dot([14, 14], 4, { fill: ASIDE })), name: t('lowest point of the landscape', lang), robot: t('the reference pose', lang) },
    { mark: mark(p => p.dot([14, 14], 8, { fill: GUESS })), name: t('ball', lang), robot: t('the pose we try', lang) },
  ];
}
