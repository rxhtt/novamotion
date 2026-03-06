import { Vec2 } from './Vec2';
import type { Force, ForceContext, PhysicsBody, SpringConfig } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// EXISTING FORCES (unchanged)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Gravity Force
 *
 * Applies a constant downward (or directional) force to all bodies.
 * Simulates gravitational acceleration.
 */
export class GravityForce implements Force {
    name = 'gravity';
    enabled = true;

    /** Gravitational acceleration in pixels/s² */
    strength: number;

    /** Direction as a unit vector */
    direction: Vec2;

    constructor(strength = 980, direction = new Vec2(0, 1)) {
        this.strength = strength;
        this.direction = direction.normalize();
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;
        // F = m * g
        const force = this.direction.scale(this.strength * body.mass);
        body.force.addSelf(force);
    }
}

/**
 * Magnetic Force (Attraction / Repulsion)
 *
 * Pulls or pushes a body toward/away from a target point.
 * This is the heart of the cursor magnetism system.
 */
export class MagnetForce implements Force {
    name = 'magnet';
    enabled = true;

    /** Attraction strength (positive = attract, negative = repel) */
    strength: number;

    /** Maximum effective radius in pixels */
    radius: number;

    /** Target position - updated each frame */
    target: Vec2;

    /** Force falloff */
    falloff: 'linear' | 'quadratic' | 'inverse';

    constructor(
        target: Vec2,
        strength = 500,
        radius = 200,
        falloff: 'linear' | 'quadratic' | 'inverse' = 'quadratic'
    ) {
        this.target = target;
        this.strength = strength;
        this.radius = radius;
        this.falloff = falloff;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = this.target.sub(body.position);
        const distance = delta.magnitude();

        if (distance === 0 || distance > this.radius) return;

        let forceMagnitude: number;
        const normalizedDist = distance / this.radius;

        switch (this.falloff) {
            case 'linear':
                forceMagnitude = this.strength * (1 - normalizedDist);
                break;
            case 'quadratic':
                forceMagnitude = this.strength * (1 - normalizedDist) ** 2;
                break;
            case 'inverse':
                forceMagnitude = (this.strength * body.mass) / (distance * distance + 1);
                break;
            default:
                forceMagnitude = this.strength * (1 - normalizedDist);
        }

        const direction = delta.normalize();
        body.force.addSelf(direction.scale(forceMagnitude));
    }
}

/**
 * Spring Force
 *
 * Implements a damped spring between a body and an anchor point.
 * Used for elastic, bouncy, responsive motion.
 *
 * Uses the critically-damped spring model for smooth, controllable behavior.
 */
export class SpringForce implements Force {
    name = 'spring';
    enabled = true;

    /** Spring configuration */
    config: SpringConfig;

    /** Anchor point the spring connects to */
    anchor: Vec2;

    constructor(anchor: Vec2, config?: Partial<SpringConfig>) {
        this.anchor = anchor;
        this.config = {
            stiffness: 200,
            damping: 20,
            restLength: 0,
            mass: 1,
            ...config,
        };
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.anchor);
        const distance = delta.magnitude();
        const extension = distance - this.config.restLength;

        if (distance === 0) return;

        const direction = delta.normalize();

        // Hooke's Law: F_spring = -k * x
        const springForce = direction.scale(-this.config.stiffness * extension);

        // Damping force: F_damping = -c * v
        const dampingForce = body.velocity.scale(-this.config.damping);

        body.force.addSelf(springForce);
        body.force.addSelf(dampingForce);
    }
}

/**
 * Wind Force
 *
 * Applies a directional wind force with optional turbulence.
 * Creates organic, natural movement.
 */
export class WindForce implements Force {
    name = 'wind';
    enabled = true;

    /** Wind velocity vector */
    velocity: Vec2;

    /** Turbulence intensity 0-1 */
    turbulence: number;

    /** Internal noise seed */
    private _seed: number = Math.random() * 1000;

    constructor(velocity = new Vec2(50, 0), turbulence = 0.1) {
        this.velocity = velocity;
        this.turbulence = turbulence;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        // Simple pseudo-random turbulence using sine waves
        const noiseX =
            Math.sin(context.elapsed * 2.1 + this._seed) *
            Math.sin(context.elapsed * 1.7 + this._seed + 100) *
            this.turbulence;

        const noiseY =
            Math.sin(context.elapsed * 1.9 + this._seed + 200) *
            Math.sin(context.elapsed * 2.3 + this._seed + 300) *
            this.turbulence;

        const turbulentVelocity = new Vec2(
            this.velocity.x + this.velocity.magnitude() * noiseX,
            this.velocity.y + this.velocity.magnitude() * noiseY
        );

        // Aerodynamic drag model: F = 0.5 * p * v^2 * Cd * A
        // Simplified: F = drag coefficient * relative_velocity
        const relativeVelocity = turbulentVelocity.sub(body.velocity);
        body.force.addSelf(relativeVelocity.scale(body.mass * 0.5));
    }
}

/**
 * Vortex Force
 *
 * Creates a spinning force field around a center point.
 * Creates swirling, orbital motion.
 */
export class VortexForce implements Force {
    name = 'vortex';
    enabled = true;

    center: Vec2;
    strength: number;
    radius: number;

    constructor(center: Vec2, strength = 200, radius = 300) {
        this.center = center;
        this.strength = strength;
        this.radius = radius;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.center);
        const distance = delta.magnitude();

        if (distance === 0 || distance > this.radius) return;

        // Tangential force (perpendicular to radial direction)
        const tangent = delta.perp().normalize();
        const falloff = 1 - distance / this.radius;
        const forceMagnitude = this.strength * falloff;

        body.force.addSelf(tangent.scale(forceMagnitude));

        // Optional: slight inward pull to keep orbiting
        const inward = delta.normalize().scale(-forceMagnitude * 0.1);
        body.force.addSelf(inward);
    }
}

/**
 * Cursor Follow Force
 *
 * Makes a body smoothly follow the cursor position.
 * Updated every frame from the interaction system.
 */
export class CursorFollowForce implements Force {
    name = 'cursorFollow';
    enabled = true;

    strength: number;
    radius: number;

    constructor(strength = 800, radius = Infinity) {
        this.strength = strength;
        this.radius = radius;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = context.cursor.sub(body.position);
        const distance = delta.magnitude();

        if (distance > this.radius) return;

        const forceMagnitude = Math.min(this.strength, this.strength * (distance / 100));
        const direction = delta.normalize();
        body.force.addSelf(direction.scale(forceMagnitude * body.mass));
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// NEW FORCES — Phase 2 Force System Expansion
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Repulsion Force
 *
 * Pushes bodies AWAY from a target point (cursor, element, or coordinate).
 * Inverse of MagnetForce. Used for cursor repulsion, force shields, and
 * personal-space physics where elements flee from the cursor.
 *
 * @example
 * motion('.pill', { repulse: { radius: 120, strength: 600 } })
 */
export class RepulsionForce implements Force {
    name = 'repulsion';
    enabled = true;

    target: Vec2;
    strength: number;
    radius: number;
    falloff: 'linear' | 'quadratic' | 'inverse';

    constructor(
        target: Vec2,
        strength = 800,
        radius = 160,
        falloff: 'linear' | 'quadratic' | 'inverse' = 'quadratic'
    ) {
        this.target = target;
        this.strength = strength;
        this.radius = radius;
        this.falloff = falloff;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.target); // reversed — away from target
        const distance = delta.magnitude();

        if (distance === 0 || distance > this.radius) return;

        const normalizedDist = distance / this.radius;
        let forceMagnitude: number;

        switch (this.falloff) {
            case 'linear':
                forceMagnitude = this.strength * (1 - normalizedDist);
                break;
            case 'quadratic':
                forceMagnitude = this.strength * (1 - normalizedDist) ** 2;
                break;
            case 'inverse':
                forceMagnitude = (this.strength * body.mass) / (distance + 1);
                break;
            default:
                forceMagnitude = this.strength * (1 - normalizedDist);
        }

        body.force.addSelf(delta.normalize().scale(forceMagnitude));
    }
}

/**
 * Attraction Field Force
 *
 * A global gravity well at any point in the scene — not just downward.
 * Multiple attraction fields can coexist, creating complex force landscapes.
 * This is the foundation of the "Universe UI" paradigm.
 *
 * @example
 * // Create a gravity well at a fixed point
 * scene.addForce(new AttractionFieldForce(new Vec2(400, 300), 200, Infinity))
 */
export class AttractionFieldForce implements Force {
    name = 'attractionField';
    enabled = true;

    center: Vec2;
    strength: number;
    radius: number;

    constructor(center: Vec2, strength = 300, radius = Infinity) {
        this.center = center;
        this.strength = strength;
        this.radius = radius;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = this.center.sub(body.position);
        const distanceSq = delta.x * delta.x + delta.y * delta.y;
        const distance = Math.sqrt(distanceSq);

        if (distance === 0 || distance > this.radius) return;

        // Newtonian: F = G * m1 * m2 / r^2 (simplified with unit mass ratio)
        const forceMagnitude = (this.strength * body.mass) / (distanceSq + 1);
        body.force.addSelf(delta.normalize().scale(forceMagnitude));
    }
}

/**
 * Orbit Force
 *
 * Keeps a body in a stable circular orbit around a center point.
 * Applies centripetal + tangential forces to maintain orbital motion.
 * Creates the "planet" behavior seen in Universe UI.
 *
 * @example
 * motion('.planet', { orbit: { center: '#sun', radius: 200, speed: 0.8 } })
 */
export class OrbitForce implements Force {
    name = 'orbit';
    enabled = true;

    center: Vec2;
    /** Target orbital radius in pixels */
    orbitRadius: number;
    /** Angular speed (radians/second, positive = counterclockwise) */
    angularSpeed: number;
    /** How strongly the body is pulled toward the target orbit radius */
    radialStiffness: number;

    constructor(center: Vec2, orbitRadius = 150, angularSpeed = 1.0, radialStiffness = 80) {
        this.center = center;
        this.orbitRadius = orbitRadius;
        this.angularSpeed = angularSpeed;
        this.radialStiffness = radialStiffness;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.center);
        const currentRadius = delta.magnitude();

        if (currentRadius === 0) return;

        // 1. Radial correction — spring toward target orbit radius
        const radialError = currentRadius - this.orbitRadius;
        const radialForce = delta.normalize().scale(-this.radialStiffness * radialError);
        body.force.addSelf(radialForce);

        // 2. Tangential — maintain angular velocity
        const tangent = delta.perp().normalize();
        const targetTangentialSpeed = this.angularSpeed * currentRadius;
        const currentTangentialSpeed = body.velocity.dot(tangent);
        const tangentialForce = tangent.scale(
            (targetTangentialSpeed - currentTangentialSpeed) * body.mass * 2
        );
        body.force.addSelf(tangentialForce);
    }
}

/**
 * Drag Force
 *
 * Opposes velocity proportionally — creates smooth, air-resistance deceleration.
 * Unlike the body's built-in drag coefficient, this force can vary spatially
 * (denser at certain positions) and can be added/removed dynamically.
 *
 * @example
 * motion('.card', { drag: 0.08 })
 */
export class DragForce implements Force {
    name = 'drag';
    enabled = true;

    /** Drag coefficient. Higher = more resistance. Typical range: 0.01–0.2 */
    coefficient: number;

    constructor(coefficient = 0.05) {
        this.coefficient = coefficient;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        // F_drag = -c * v * |v|  (quadratic drag, physically accurate)
        const speed = body.velocity.magnitude();
        if (speed < 0.001) return;

        const dragMagnitude = this.coefficient * speed * speed;
        body.force.addSelf(body.velocity.normalize().scale(-dragMagnitude));
    }
}

/**
 * Surface Force (Floor / Wall Bounce)
 *
 * Defines an invisible boundary surface. Bodies that hit the surface
 * bounce with configurable restitution (elasticity) and friction.
 * This enables "floor physics" where elements fall and land.
 *
 * @example
 * scene.addForce(new SurfaceForce('bottom', window.innerHeight - 80, 0.6))
 */
export class SurfaceForce implements Force {
    name = 'surface';
    enabled = true;

    /** Which edge to enforce */
    edge: 'top' | 'bottom' | 'left' | 'right';
    /** Position of the surface in screen coordinates */
    position: number;
    /** Energy retained after bounce (0 = no bounce, 1 = perfect elastic) */
    restitution: number;
    /** Friction along the surface (0-1) */
    friction: number;

    constructor(
        edge: 'top' | 'bottom' | 'left' | 'right',
        position: number,
        restitution = 0.4,
        friction = 0.85
    ) {
        this.edge = edge;
        this.position = position;
        this.restitution = restitution;
        this.friction = friction;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        switch (this.edge) {
            case 'bottom':
                if (body.position.y > this.position) {
                    body.position.y = this.position;
                    body.velocity.y = -body.velocity.y * this.restitution;
                    body.velocity.x *= this.friction;
                }
                break;
            case 'top':
                if (body.position.y < this.position) {
                    body.position.y = this.position;
                    body.velocity.y = -body.velocity.y * this.restitution;
                    body.velocity.x *= this.friction;
                }
                break;
            case 'left':
                if (body.position.x < this.position) {
                    body.position.x = this.position;
                    body.velocity.x = -body.velocity.x * this.restitution;
                    body.velocity.y *= this.friction;
                }
                break;
            case 'right':
                if (body.position.x > this.position) {
                    body.position.x = this.position;
                    body.velocity.x = -body.velocity.x * this.restitution;
                    body.velocity.y *= this.friction;
                }
                break;
        }
    }
}

/**
 * Turbulence Field Force
 *
 * Applies spatially-varying pseudo-random forces using layered sine waves.
 * Creates organic, natural-feeling motion — floating, breathing, restless elements.
 * Unlike WindForce, turbulence here is position-dependent (same position = same force).
 *
 * @example
 * motion('.floater', { turbulence: { intensity: 0.4, scale: 0.003 } })
 */
export class TurbulenceFieldForce implements Force {
    name = 'turbulence';
    enabled = true;

    /** Force intensity (pixels/s² at peak) */
    intensity: number;
    /** Spatial frequency of the field (lower = larger swirls) */
    scale: number;
    /** Time variation speed */
    timeScale: number;

    constructor(intensity = 80, scale = 0.004, timeScale = 0.6) {
        this.intensity = intensity;
        this.scale = scale;
        this.timeScale = timeScale;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const t = context.elapsed * this.timeScale;
        const px = body.position.x * this.scale;
        const py = body.position.y * this.scale;

        // Layered harmonic noise (cheap but convincing)
        const nx =
            Math.sin(px * 1.3 + t * 0.7) * Math.cos(py * 0.9 + t * 1.1) +
            Math.sin(px * 2.7 + t * 1.3) * 0.5 +
            Math.cos(px * 0.5 + py * 1.7 + t * 0.4) * 0.25;

        const ny =
            Math.cos(py * 1.3 + t * 0.8) * Math.sin(px * 0.9 + t * 1.0) +
            Math.cos(py * 2.7 + t * 1.2) * 0.5 +
            Math.sin(py * 0.5 + px * 1.7 + t * 0.5) * 0.25;

        // Normalize to [-1, 1] range then scale by intensity
        const scale = this.intensity / 1.75; // 1.75 ≈ max sum of terms
        body.force.addSelf(new Vec2(nx * scale, ny * scale));
    }
}

/**
 * Layout Entrance Force
 *
 * **The "Layout Physics" paradigm.**
 *
 * Replaces fade-in/slide-in CSS animations with real physics simulations.
 * When an element enters the DOM, it physically falls, rises, zooms, or spins
 * into place — then settles via spring damping.
 *
 * This is what makes NovaMotion fundamentally different from every other library.
 * No timeline. No keyframes. Just physics.
 *
 * @example
 * motion('.card', {
 *   enter: { type: 'fall', height: 300, stiffness: 120, damping: 14 }
 * })
 */
export class LayoutEntranceForce implements Force {
    name = 'layoutEntrance';
    enabled = true;

    type: 'fall' | 'rise' | 'zoom' | 'spin' | 'drift';
    /** Initial displacement from rest position */
    displacement: number;
    /** Spring stiffness for return */
    stiffness: number;
    /** Spring damping */
    damping: number;
    /** Whether entrance has fired */
    private _fired = false;
    private _restPosition: Vec2 | null = null;

    constructor(
        type: 'fall' | 'rise' | 'zoom' | 'spin' | 'drift' = 'fall',
        displacement = 300,
        stiffness = 100,
        damping = 12
    ) {
        this.type = type;
        this.displacement = displacement;
        this.stiffness = stiffness;
        this.damping = damping;
    }

    /** Called once when the body first enters the simulation */
    fire(body: PhysicsBody): void {
        if (this._fired) return;
        this._fired = true;
        this._restPosition = body.position.clone();

        switch (this.type) {
            case 'fall':
                body.position.y -= this.displacement;
                body.velocity.y = 0;
                break;
            case 'rise':
                body.position.y += this.displacement;
                body.velocity.y = 0;
                break;
            case 'drift':
                body.position.x -= this.displacement;
                body.velocity.x = 0;
                break;
            case 'zoom':
                // Velocity toward center simulates zoom-in from afar
                body.velocity.x = 0;
                body.velocity.y = this.displacement * 0.5;
                break;
            case 'spin':
                body.velocity.x = this.displacement * 0.3;
                body.velocity.y = -this.displacement * 0.3;
                break;
        }
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic || !this._restPosition) return;

        // Spring toward rest position — this IS the animation
        const delta = this._restPosition.sub(body.position);
        const springForce = delta.scale(this.stiffness);
        const dampingForce = body.velocity.scale(-this.damping);

        body.force.addSelf(springForce);
        body.force.addSelf(dampingForce);

        // Auto-disable when settled (saves CPU)
        const settled =
            body.velocity.magnitude() < 0.2 &&
            delta.magnitude() < 0.5;

        if (settled) {
            body.position = this._restPosition.clone();
            body.velocity = new Vec2(0, 0);
            this.enabled = false;
        }
    }
}
