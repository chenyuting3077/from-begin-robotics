/** The colour of each role in the 3DGS overview: one colour means one thing in every figure and in the coloured symbols of the text. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';

/** The photos and the Cameras that took them: what was observed. */
export const PHOTO = WHITE;
/** The new Camera and the Image drawn for it. */
export const DRAWN = GREEN;
/** A 3D Gaussian and its splat on the screen. */
export const GAUSS = ORANGE;
/** Error: what the loss measures, and what an earlier method gets wrong. */
export const ERROR = YELLOW;
/** Gradients, as the blue arrows of Fig. 2. */
export const GRAD = BLUE;
/** Not in use, or outside what is measured. */
export const UNUSED = GREY;
/** Signs of a spherical harmonic, used only in the basis figure. */
export const SH_POS = '#e57ab0', SH_NEG = '#3dbfb8';
