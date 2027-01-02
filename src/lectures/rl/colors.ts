/** One colour per role in the figures of the RL lectures (lectures 9 and 10). */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
/** What the duck observes: the input of the policy. */
export const OBS = BLUE;
/** The action: the output of the policy, the target angles. */
export const ACTION = YELLOW;
/** The reward and the return. */
export const REWARD = WHITE;
/** The critic's estimate V of the return. */
export const VALUE = '#b58cf0';
/** Better than expected, and the policy trained with randomization (lecture 10). */
export const GOOD = GREEN;
/** Worse than expected, a fall, and a push. */
export const BAD = ORANGE;
/** The case we compare against: before training, the policy of lecture 9 in lecture 10, the clip range. */
export const OTHER = GREY;
