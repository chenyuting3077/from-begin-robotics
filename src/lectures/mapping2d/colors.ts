/** The colour of each role in the figures of lecture 14: one colour means one thing in every figure; the first five match lecture 15. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';

/** The map: the points a scan is matched against, and occupied cells. */
export const MAP = '#8a9096';
/** The scan being matched, and its end points. */
export const SOURCE = ORANGE;
/** A point's pull: its partner, its distance to a line, the slope of the field. */
export const PULL = YELLOW;
/** A pose: the true one, or the one that comes out. */
export const POSE = WHITE;
/** Nothing there: rays and free cells. */
export const FREE = BLUE;
/** Occupied cells drawn on the floor, and the newest submap's: lighter than the map's points, to stand out against hatching and older submaps. */
export const OCCUPIED = '#c8ced4';
/** Free cells drawn faint, under the submaps' occupied cells. */
export const FREE_FAINT = '#2f4f7a';
/** The likelihood field: the distance to the map, brighter when closer. */
export const FIELD = '#a77bf0';
/** A submap: its frame, its name, and the loop it closes; not green, which the flowchart's section numbers use. */
export const SUBMAP = '#e86fb0';
/** What is not looked at, and marks that are not things: keys, the clamp, the followed cell. */
export const UNUSED = GREY;
/** The section numbers on the flowchart, green on every page. */
export const NUMBER = GREEN;
/** Arrows of the flowchart. */
export const FAINT = '#555';
