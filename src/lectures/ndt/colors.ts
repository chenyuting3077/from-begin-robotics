/** The colour of each role in the NDT figures of lecture 15: one colour means one thing in every figure. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';

/** The map's points, which the voxels sum up. */
export const MAP_POINT = '#8a9096';
/** The scan being aligned, and the initial pose it starts from. */
export const SOURCE = ORANGE;
/** A voxel, and a voxel whose term is kept. */
export const VOXEL = GREEN;
/** The Gaussian of a voxel, drawn as an ellipsoid. */
export const GAUSS = BLUE;
/** A point's pull: ICP's line to its partner, Gao's pull, and the point that is followed. */
export const PULL = YELLOW;
/** A pose: where the scan was, the true pose, the pose that comes out. */
export const POSE = WHITE;
/** Rejected or under the cut, and the text of keys and axes. */
export const UNUSED = GREY;
/** The section numbers on the flowchart, green on every page. */
export const NUMBER = GREEN;
/** Arrows of the flowchart and starts not yet tried: drawn, but not what to look at. */
export const FAINT = '#555';
/** PCL's pull, which shares its colour with the Gaussians. */
export const PCL_PULL = BLUE;
/** A start from which Gauss-Newton found the true pose: a pose. */
export const FOUND = WHITE;
/** A start from which it stopped elsewhere: of no use. */
export const MISSED = GREY;
/** Titles, numbers and the ruler of the inset: text, not a thing in the scene. */
export const TEXT = WHITE;
