/** One colour per role in the figures of the reference motion lecture. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
/** The joints, their angles, and the joint a figure is about. */
export const JOINT = GREEN;
/** Where the plan wants the foot: the target, and the planned path. */
export const TARGET = BLUE;
/** The error, a try that makes it worse, and an angle past its limit. */
export const ERROR = ORANGE;
/** The columns of the Jacobian J. */
export const COLUMN = YELLOW;
/** The foot, the vectors that locate it, and the speed of the body. */
export const FOOT = WHITE;
/** The thigh and the shank, with their parts of the foot position. */
export const THIGH = '#b58cf0', SHANK = '#e58fb5';
/** The room: its axes, the parts of a vector along them, and the joints a figure is not about. */
export const ROOM = GREY;
/** The leg itself, and earlier poses of it. */
export const LEG = '#8a8a8a', OLD = '#2e2e2e';
/** A leg that cannot reach its target, and earlier tries that made the error larger. */
export const OUT = '#6b3a22';
