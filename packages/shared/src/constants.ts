/**
 * Global constants shared across NovaMotion packages.
 * Single source of truth for all magic numbers.
 */

/** Physics */
export const EARTH_GRAVITY = 980;   // px/s² (scaled from 9.8 m/s²)
export const MOON_GRAVITY = 163;   // px/s²
export const MARS_GRAVITY = 370;   // px/s²
export const DEFAULT_MASS = 1;
export const DEFAULT_DRAG = 0.08;
export const DEFAULT_RESTITUTION = 0.3;
export const MAX_VELOCITY = 2000;  // px/s — clamp to prevent instability
export const MIN_FORCE_THRESHOLD = 0.01;  // Forces below this are skipped
export const CONSTRAINT_ITERATIONS = 3;     // Solver iterations per frame

/** Spring defaults */
export const SPRING_STIFFNESS = 180;
export const SPRING_DAMPING = 22;
export const SPRING_MASS = 1;

/** Magnet defaults */
export const MAGNET_STRENGTH = 500;
export const MAGNET_RADIUS = 300;   // px

/** Renderer */
export const WILL_CHANGE_TRANSFORM = 'transform';
export const PIXEL_RATIO = typeof window !== 'undefined' ? window.devicePixelRatio : 1;

/** Engine */
export const TARGET_FPS = 60;
export const MAX_DELTA_TIME = 1 / 30;  // Cap at 30fps equivalent to prevent spiral of death
export const DEFAULT_SUBSTEPS = 1;
export const FPS_BUFFER_SIZE = 60;

/** Interaction */
export const CURSOR_VELOCITY_SCALE = 1.0;
export const HOVER_DETECTION_MARGIN = 0;      // px margin around element bounds

/** DevTools */
export const DEVTOOLS_Z_INDEX = 99998;
export const DEVTOOLS_PANEL_Z_INDEX = 99999;

/** Versioning */
export const NOVAMOTION_VERSION = '0.1.0-alpha';
