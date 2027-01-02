/** One colour per role in the figures of the walking lecture. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
/** A foot on the ground. */
export const DOWN = GREEN;
/** Where the ground pushes, the ZMP p, and the area where it can push. */
export const PUSH = BLUE;
/** The centre of mass c, its path and its speed. */
export const BODY = WHITE;
/** The divergent component of motion ξ. */
export const DCM = YELLOW;
/** What takes the body away from p: its acceleration, the part that grows, an error. */
export const AWAY = ORANGE;
/** The part that fades, the planned path to compare with, a foot in the air. */
export const OTHER = GREY;
/** The path and the speed of the swing foot. */
export const SWING = '#b58cf0';
/** Footprints and feet that do not matter at this moment. */
export const FAINT = '#3a3a3a';
