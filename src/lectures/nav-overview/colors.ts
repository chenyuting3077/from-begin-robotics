/** One colour per role, the same in every figure of the Nav2 overview lecture. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
export const ROBOT = GREEN, GOAL = '#5fc4cf', SPEED = ORANGE, MESSAGE = BLUE, SCAN = YELLOW, COST = '#8a7be0', DANGER = '#ff5a5a', SOLID = '#cdd2d8', QUIET = GREY, TEXT = WHITE, DIM = '#5d646c';
// lifecycle states go from dim to bright rather than by hue, so no state borrows the colour of another role
export const UNCONFIGURED = '#3a3f45', INACTIVE = '#8b9198', ACTIVE = WHITE;
