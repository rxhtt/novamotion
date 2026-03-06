import { Vec2 } from '../Vec2';
import type { PhysicsBody, ForceContext } from '../types';
import { PhysicsField } from './PhysicsField';

/**
 * BlackHoleField
 *
 * An extreme gravitational singularity.
 *
 * Unlike MagneticField or GravityField, the BlackHoleField:
 * - Uses true r⁻² Newtonian gravity (force increases as bodies approach)
 * - Has an event horizon: bodies that enter it are "consumed"
 * - Creates "spaghettification" — extreme tidal force near center
 * - Triggers an `onConsume` callback when a body is swallowed
 *
 * This is the field that makes the Universe demo go viral.
 * Click anywhere → black hole event → everything collapses inward.
 *
 * @example
 * ```typescript
 * const blackhole = new BlackHoleField(
 *   cursorPos,
 *   { mass: 50000, eventHorizon: 30, onConsume: (body) => respawn(body) }
 * )
 * world.addField(blackhole)
 * setTimeout(() => world.removeField(blackhole.id), 3000) // temporary
 * ```
 *
 * React API:
 * ```tsx
 * // On click — create a temporary black hole
 * <Field
 *   type="blackhole"
 *   target={{ x: clickX, y: clickY }}
 *   strength={50000}
 *   duration={3000}
 * />
 * ```
 */
export class BlackHoleField extends PhysicsField {
    readonly name = 'blackhole';
    debugColor = '#7c3aed';

    /** Gravitational mass (higher = stronger pull at same distance) */
    mass: number;

    /** Distance at which bodies are consumed (pixels) */
    eventHorizon: number;

    /** Maximum effective radius */
    influenceRadius: number;

    /** Callback fired when a body crosses the event horizon */
    onConsume: ((body: PhysicsBody) => void) | null;

    /** Set of consumed body IDs this frame (to avoid double-consume) */
    private _consumed = new Set<string>();

    constructor(
        position: Vec2,
        options: {
            mass?: number;
            eventHorizon?: number;
            influenceRadius?: number;
            onConsume?: (body: PhysicsBody) => void;
        } = {}
    ) {
        super(position, options.influenceRadius ?? Infinity, 1.0);
        this.mass = options.mass ?? 40000;
        this.eventHorizon = options.eventHorizon ?? 24;
        this.influenceRadius = options.influenceRadius ?? Infinity;
        this.onConsume = options.onConsume ?? null;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic || this._consumed.has(body.id)) return;

        const delta = this.position.sub(body.position);
        const distanceSq = delta.x * delta.x + delta.y * delta.y;
        const distance = Math.sqrt(distanceSq);

        if (distance > this.influenceRadius) return;

        // Event horizon check — consume the body
        if (distance < this.eventHorizon) {
            this._consumed.add(body.id);
            this.onConsume?.(body);
            // Freeze body at center briefly
            body.velocity.set(0, 0);
            body.position.set(this.position.x, this.position.y);
            return;
        }

        // True Newtonian gravity: F = G*M*m / r²
        // Using softened gravity (ε² prevents singularity) for stability
        const epsilon = 20; // softening factor
        const softenedDistSq = distanceSq + epsilon * epsilon;
        const forceMagnitude = (this.mass * body.mass) / softenedDistSq;

        // Cap max force to prevent extreme velocities close to horizon
        const cappedForce = Math.min(forceMagnitude, 8000);
        body.force.addSelf(delta.normalize().scale(cappedForce));

        // Tidal/spaghettification effect — increase drag near the black hole
        // This makes slow bodies spiral in rather than directly fall
        const tideFactor = Math.max(0, 1 - distance / 200);
        if (tideFactor > 0) {
            // Tangential velocity boost (creates orbital spiral)
            const perp = new Vec2(-delta.y, delta.x).normalize();
            const tangentialSpeed = body.velocity.dot(perp);
            if (Math.abs(tangentialSpeed) < 80) {
                body.force.addSelf(perp.scale(tideFactor * 400));
            }
        }
    }

    /** Clear consumed set between frames */
    clearConsumed(): void {
        this._consumed.clear();
    }

    /** Temporarily increase mass for dramatic pulse effect */
    pulse(multiplier = 3, durationMs = 300): void {
        const originalMass = this.mass;
        this.mass *= multiplier;
        setTimeout(() => { this.mass = originalMass; }, durationMs);
    }
}

/**
 * ShockwaveField
 *
 * An expanding circular repulsion burst that propagates outward at constant speed.
 * Self-disables once it reaches maxRadius.
 *
 * This is the "click explosion" field. Creates cinematic shockwave physics:
 * - Bodies near the wavefront receive maximum force
 * - Bodies already passed get no force
 * - Creates a ripple of kinetic energy through the physics world
 *
 * Think: explosion in space — a ring of force moves outward.
 *
 * @example
 * ```typescript
 * document.addEventListener('click', (e) => {
 *   const wave = new ShockwaveField(
 *     new Vec2(e.clientX, e.clientY),
 *     { strength: 3000, speed: 800, maxRadius: 600, thickness: 80 }
 *   )
 *   world.addField(wave)
 * })
 * ```
 */
export class ShockwaveField extends PhysicsField {
    readonly name = 'shockwave';
    debugColor = '#f43f5e';

    /** Shockwave propagation speed (pixels/second) */
    speed: number;

    /** Wave thickness — how wide the force ring is (pixels) */
    thickness: number;

    /** Maximum radius before auto-disable */
    maxRadius: number;

    /** Current wave radius (grows over time) */
    currentRadius = 0;

    /** Callback when shockwave completes */
    onComplete: (() => void) | null;

    constructor(
        position: Vec2,
        options: {
            strength?: number;
            speed?: number;
            maxRadius?: number;
            thickness?: number;
            onComplete?: () => void;
        } = {}
    ) {
        super(position, Infinity, options.strength ?? 2800);
        this.speed = options.speed ?? 700;
        this.maxRadius = options.maxRadius ?? 650;
        this.thickness = options.thickness ?? 90;
        this.onComplete = options.onComplete ?? null;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        // Advance wave radius
        this.currentRadius += this.speed * context.dt;

        if (this.currentRadius >= this.maxRadius) {
            this.enabled = false;
            this.onComplete?.();
            return;
        }

        const delta = body.position.sub(this.position);
        const distance = delta.magnitude();

        // Only apply force to bodies within the wave ring
        const distFromWavefront = Math.abs(distance - this.currentRadius);
        if (distFromWavefront > this.thickness / 2) return;

        // Bell curve falloff within the ring
        const t = 1 - (distFromWavefront / (this.thickness / 2));
        const bellFalloff = t * t * (3 - 2 * t); // smoothstep

        if (distance === 0) return;

        // Radial repulsion (outward)
        const forceMagnitude = this.strength * bellFalloff;
        body.force.addSelf(delta.normalize().scale(forceMagnitude));
    }

    /** Current visual progress 0-1 for canvas rendering */
    get progress(): number {
        return this.currentRadius / this.maxRadius;
    }
}
