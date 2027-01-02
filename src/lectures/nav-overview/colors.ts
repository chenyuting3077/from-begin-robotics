import { BLUE, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
// roles RViz draws take the colours of nav2_bringup's nav2_default_view.rviz at navigation2 60cc8ca
export const PATH = '#ff0000'; // Path display, topic plan
export const FOOTPRINT_C = '#19ff00'; // Polygon display, published_footprint
export const SCAN = '#ffffff'; // LaserScan display
// TF display axes; RViz's pure blue z is lifted in the same hue, too dark on this background
export const AXIS_X = '#ff0000', AXIS_Y = '#00ff00', AXIS_Z = '#4060ff';
// roles RViz does not draw; DANGER is near the path's red, so no figure draws a failure as a line beside a path
export const GOAL = YELLOW, SPEED = ORANGE, MESSAGE = BLUE, DANGER = '#ff3b30', NODE = '#d8dde3';
export const SOLID = '#cdd2d8', QUIET = GREY, TEXT = WHITE, DIM = '#5d646c', RECOVER = GREY, CART = '#8d7a5a';
// lifecycle states go from dim to bright rather than by hue, so no state borrows the colour of another role
export const UNCONFIGURED = '#3a3f45', INACTIVE = '#8b9198', ACTIVE = WHITE;
// RViz shows the global costmap at alpha 0.3 and the local at 0.7; at 0.3 over this dark floor the cyan and magenta no longer match the key
export const GLOBAL_ALPHA = 0.6, LOCAL_ALPHA = 0.7;

/** RViz's "costmap" colour scheme for one Nav2 cost, as cost_translation_table and makeCostmapPalette turn it into a colour, or null for a clear cell. */
export function costColor(v: number): [number, number, number] | null {
  if (v === 0) return null;
  if (v === 255) return [0x70, 0x89, 0x86];
  if (v === 254) return [255, 0, 255];
  if (v === 253) return [0, 255, 255];
  const i = 1 + Math.floor((97 * (v - 1)) / 251), c = Math.floor((255 * i) / 100);
  return [c, 0, 255 - c];
}
