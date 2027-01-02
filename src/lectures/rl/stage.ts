/** Connects the sections of lecture 9 to their figures: one duck in MuJoCo, shown in the 3D view of the section on screen. */
import { $ } from '../../lib/dom';
import { press } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { link } from '../../lib/link';
import { runStage } from '../../lib/stage';
import { CHECKPOINTS } from './checkpoints';
import './zh';
import { buildDuck } from './duckView';
import { drawClip, drawCurve, drawEpisode, drawNetwork, drawRewards, type Curve, type Episode } from './panels';
import { loadPolicy, type Policy } from './policy';
import { createView } from './scene';
import { DT, Duck, loadDuck, type Reward } from './sim';

const PANELS = ['goalPanel', 'loopPanel', 'rewardPanel', 'policyPanel', 'returnPanel', 'criticPanel', 'clipPanel', 'trainPanel'];
const VIEWS: Record<string, string> = { goalPanel: 'goalView', rewardPanel: 'rewardView', policyPanel: 'policyView', returnPanel: 'returnView', criticPanel: 'criticView', trainPanel: 'trainView' };
const FROM: [number, number, number] = [0.85, -1.25, 0.5], TO: [number, number, number] = [0, 0, 0.16];
/** A fallen duck lies still this long before it starts again (s). */
const REST = 1.2;
const FIRST = CHECKPOINTS[0].file, LAST = CHECKPOINTS[CHECKPOINTS.length - 1].file;

const view = createView();
let duck: Duck | undefined, drawn: ReturnType<typeof buildDuck> | undefined, panel = '';
let owed = 0, resting = 0, falls = 0, start = 0, walked = 0;
const smooth: Reward = { track: 0, yaw: 0, upright: 0, rate: 0, torque: 0, gait: 0, pose: 0, fall: 0, total: 0 };
let policies: Record<string, Policy> = {}, episode: Episode | undefined, curve: Curve | undefined, replay = 0;
/** What the duck of each section runs: the file of its policy, and whether it draws its actions at random. */
const runs: Record<string, { file: string; sample: boolean }> = {
  goalPanel: { file: FIRST, sample: true }, rewardPanel: { file: FIRST, sample: true }, policyPanel: { file: 'flat-0010', sample: true }, trainPanel: { file: FIRST, sample: true },
};

function restart() {
  if (!duck) return;
  duck.reset();
  start = duck.x; owed = 0; resting = 0;
}
function choose(section: string) {
  const run = runs[section];
  if (!duck || !run) return;
  duck.policy = policies[run.file] ?? null;
  duck.sample = run.sample;
  falls = 0; walked = 0;
  Object.keys(smooth).forEach(k => { smooth[k as keyof Reward] = 0; });
  restart();
}

function status() {
  const moved = walked + (duck ? duck.x - start : 0);
  return t(`${moved.toFixed(1)} m forward, ${falls} ${falls === 1 ? 'fall' : 'falls'}`);
}

/** Steps the duck in real time; a fall counts, and the duck starts again after a rest. */
function live(passed: number) {
  if (!duck) return;
  for (owed = Math.min(0.1, owed + passed); owed >= DT; owed -= DT) {
    if (resting > 0) { resting -= DT; if (resting <= 0) { walked += duck.x - start; restart(); } continue; }
    duck.step();
    for (const k of Object.keys(smooth) as (keyof Reward)[]) smooth[k] += (duck.reward[k] - smooth[k]) * 0.04;
    if (duck.fallen) { falls++; resting = REST; }
  }
  drawn?.place(duck.data);
  view.render([duck.x, duck.data.qpos[1], 0.16]);
}

function show(passed: number) {
  if (panel === 'rewardPanel') drawRewards(smooth);
  if (panel === 'policyPanel' && duck?.policy) drawNetwork(duck.policy, duck.mean, duck.action, duck.sample);
  if (panel in runs) $(panel.replace('Panel', 'Now')).textContent = status();
  if (panel === 'trainPanel' && curve) drawCurve(curve, CHECKPOINTS.map(c => c.round), CHECKPOINTS.find(c => c.file === runs.trainPanel.file)!.round);
  void passed;
}

/** Sections 5 and 6: the recorded episode, replayed in a loop. */
function playback(passed: number, critic: boolean) {
  if (!duck || !episode) return;
  const end = episode.r.length * episode.dt;
  replay = (replay + passed) % (end + REST);
  const i = Math.min(episode.qpos.length - 1, Math.floor(Math.min(replay, end) / episode.dt));
  duck.data.qpos.set(episode.qpos[i]);
  duck.mj.mj_forward(duck.model, duck.data);
  drawn?.place(duck.data);
  view.render([duck.data.qpos[0], duck.data.qpos[1], 0.16]);
  drawEpisode(critic ? 'criticChart' : 'returnChart', episode, Math.min(replay, end), critic);
}

const draw: Record<string, (passed: number) => void> = {
  goalPanel: p => { live(p); show(p); },
  loopPanel: () => {},
  rewardPanel: p => { live(p); show(p); },
  policyPanel: p => { live(p); show(p); },
  returnPanel: p => playback(p, false),
  criticPanel: p => playback(p, true),
  clipPanel: () => {},
  trainPanel: p => { live(p); show(p); },
};
let clipDrawn = false;
draw.clipPanel = () => { if (!clipDrawn) { drawClip('clipPos', 1); drawClip('clipNeg', -1); clipDrawn = true; } };
addEventListener('resize', () => { clipDrawn = false; });

function open(section: number) {
  panel = PANELS[section - 1];
  const box = VIEWS[panel];
  if (box) view.attach($(box), FROM, TO);
  if (panel === 'returnPanel' || panel === 'criticPanel') replay = 0;
  else choose(panel);
}

const pick = (section: string, file: string, sample: boolean, on: string, off: string) => () => { runs[section] = { file, sample }; press(on, off); choose(section); };
$('goalBefore').onclick = pick('goalPanel', FIRST, true, 'goalBefore', 'goalAfter');
$('goalAfter').onclick = pick('goalPanel', LAST, false, 'goalAfter', 'goalBefore');
$('rewardBefore').onclick = pick('rewardPanel', FIRST, true, 'rewardBefore', 'rewardAfter');
$('rewardAfter').onclick = pick('rewardPanel', LAST, false, 'rewardAfter', 'rewardBefore');
$('policyEarly').onclick = pick('policyPanel', 'flat-0010', true, 'policyEarly', 'policyLate');
$('policyLate').onclick = pick('policyPanel', LAST, true, 'policyLate', 'policyEarly');
press('goalBefore', 'goalAfter'); press('rewardBefore', 'rewardAfter'); press('policyEarly', 'policyLate');
for (const c of CHECKPOINTS) {
  $(`ckpt${c.round}`).onclick = () => {
    runs.trainPanel = { file: c.file, sample: true };
    CHECKPOINTS.forEach(o => $(`ckpt${o.round}`).setAttribute('aria-pressed', String(o === c)));
    choose('trainPanel');
  };
}
$(`ckpt${CHECKPOINTS[0].round}`).setAttribute('aria-pressed', 'true');

runStage(PANELS, draw, open, 0.55);

try {
  const [{ mj, xml }, loaded, ep, cv] = await Promise.all([
    loadDuck(),
    Promise.all(CHECKPOINTS.map(c => loadPolicy(c.file))),
    fetch(link('/open-duck-rl/episode.json')).then(r => r.json()),
    fetch(link('/open-duck-rl/curve.json')).then(r => r.json()),
  ]);
  policies = Object.fromEntries(CHECKPOINTS.map((c, i) => [c.file, loaded[i]]));
  episode = ep; curve = cv;
  duck = new Duck(mj, xml, 7);
  drawn = buildDuck(view.scene, duck.model);
  document.querySelectorAll('.view .msg').forEach(m => m.remove());
  if (panel in runs) choose(panel);
} catch (e) {
  document.querySelectorAll('.view .msg').forEach(m => { m.textContent = t('The simulation could not start. Reload the page, or try another browser.'); });
  throw e;
}
