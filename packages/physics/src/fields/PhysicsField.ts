import { Vec2 } from '../Vec2';
import type { PhysicsBody, ForceContext } from '../types';

/**
 * PhysicsField — Base class for all NovaMotion fields.
 *
 * A Field is a spatial region that applies physics forces to every body inside it.
 * Unlike individual element forces, fields are environment-level — they define
 * the physics rules of a SPACE, not an element.
 *
 * This is NovaMotion's paradigm shift:
 *   Traditional libs: animate each element
 *   NovaMotion: define a physics environment, elements respond naturally
 *
 * @example
 * ```typescript
 * // Old way — per element
 * gsap.to('.card', { y: 0, duration: 0.4 })
 *
 * // NovaMotion — field-based environment
 * new MagneticField(cursorPos, 400, 250)
 * // Every body inside radius reacts automatically
 * ```
 */
export abstract class PhysicsField {
    /** Unique identifier */
    readonly id: string;

    /** Human-readable name for devtools */
    abstract readonly name: string;

    /** Whether this field is currently active */
    enabled = true;

    /** Field center position in world space */
    position: Vec2;

    /** Effective radius in pixels (Infinity = unbounded / global field) */
    radius: number;

    /** Field strength multiplier */
    strength: number;

    /** Visual debug color for devtools overlay (hex) */
    debugColor = '#818cf8';

    private static _idCounter = 0;

    constructor(position: Vec2, radius = 300, strength = 1.0) {
        this.id = `field-${++PhysicsField._idCounter}`;
        this.position = position.clone();
        this.radius = radius;
        this.strength = strength;
    }

    /**
     * Apply field forces to a single body.
     * Called every frame for every body within range.
     *
     * Implementations MUST check this.enabled and range before applying.
     */
    abstract apply(body: PhysicsBody, context: ForceContext): void;

    /**
     * Check if a body is within this field's effective radius.
     */
    inRange(body: PhysicsBody): boolean {
        if (this.radius === Infinity) return true;
        const dx = body.position.x - this.position.x;
        const dy = body.position.y - this.position.y;
        return (dx * dx + dy * dy) <= (this.radius * this.radius);
    }

    /**
     * Distance from field center to a body (cached computation).
     */
    distanceTo(body: PhysicsBody): number {
        const dx = body.position.x - this.position.x;
        const dy = body.position.y - this.position.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Normalized falloff factor: 1 at center, 0 at radius edge.
     * Used by most fields to create smooth force gradients.
     */
    falloffAt(distance: number, mode: 'linear' | 'quadratic' | 'inverse' | 'smooth' = 'quadratic'): number {
        if (this.radius === Infinity) return 1;
        const t = Math.max(0, 1 - distance / this.radius);
        switch (mode) {
            case 'linear': return t;
            case 'quadratic': return t * t;
            case 'inverse': return 1 / (distance + 1);
            case 'smooth': return t * t * (3 - 2 * t); // smoothstep
        }
    }

    /** Enable / disable via fluent API */
    setEnabled(enabled: boolean): this {
        this.enabled = enabled;
        return this;
    }

    /** Update field position (e.g., tracking cursor) */
    moveTo(x: number, y: number): this {
        this.position.set(x, y);
        return this;
    }
}
