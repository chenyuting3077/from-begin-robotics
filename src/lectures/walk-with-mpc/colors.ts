/** One colour per role in the figures of the lecture Walk with MPC; a plan is drawn dashed in the colour of what it predicts. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
/** The centre of mass c, measured; dashed, the path MPC plans for it. */
export const BODY = WHITE;
/** The ZMP p that MPC plans. */
export const PUSH = BLUE;
/** Where the floor really pushes: the centre of pressure measured from the contact forces. */
export const FLOOR = YELLOW;
/** A sole on the floor; dashed, a foothold of the plan. */
export const FOOT = GREEN;
/** A fall. */
export const OUTSIDE = ORANGE;
/** A foot in the air, and the case we compare against. */
export const OTHER = GREY;
