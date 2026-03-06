/**
 * Math utilities shared across all NovaMotion packages.
 * Kept here to avoid duplication and circular deps.
 */

/** Linear interpolation */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Clamp a value between min and max */
export const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));

/** Map a value from one range to another */
export const mapRange = (
    value: number,
    inMin: number,
    inMax: number,
    outMin: number,
    outMax: number
): number => outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);

/** Degrees to radians */
export const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Radians to degrees */
export const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Smooth step (cubic easing) */
export const smoothstep = (edge0: number, edge1: number, x: number): number => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
};

/** Exponential decay — great for "spring-like" lerps without oscillation */
export const expDecay = (current: number, target: number, decay: number, dt: number): number =>
    target + (current - target) * Math.exp(-decay * dt);

/** Returns true if a number is approximately zero */
export const isNearZero = (n: number, epsilon = 1e-6): boolean => Math.abs(n) < epsilon;

/** Modulo that handles negatives correctly */
export const mod = (n: number, m: number): number => ((n % m) + m) % m;

/** Approach a target by a fixed step (no overshoot) */
export const approach = (current: number, target: number, step: number): number => {
    const diff = target - current;
    if (Math.abs(diff) <= step) return target;
    return current + Math.sign(diff) * step;
};

/** Squared distance between two points */
export const distSq = (x1: number, y1: number, x2: number, y2: number): number => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
};

/** Distance between two points */
export const dist = (x1: number, y1: number, x2: number, y2: number): number =>
    Math.sqrt(distSq(x1, y1, x2, y2));

/** Normalize a value in a range to 0-1 */
export const normalize = (value: number, min: number, max: number): number =>
    (value - min) / (max - min);
