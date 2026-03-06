import type { Vec2 } from './Vec2';

/**
 * The physical state of a simulation entity.
 * Every UI element that participates in the physics simulation
 * has one of these attached to it.
 */
export interface PhysicsBody {
    /** Unique identifier */
    id: string;

    /** Current position in world space (pixels) */
    position: Vec2;

    /** Previous position (for Verlet integration) */
    previousPosition: Vec2;

    /** Current velocity */
    velocity: Vec2;

    /** Accumulated force for this frame */
    force: Vec2;

    /** Mass of the body (affects force response) */
    mass: number;

    /** Inverse mass (precomputed for performance) */
    inverseMass: number;

    /** Drag coefficient (0 = no drag, 1 = infinite drag) */
    drag: number;

    /** Coefficient of restitution (bounciness, 0-1) */
    restitution: number;

    /** Whether the body is fixed in space (infinite mass) */
    isStatic: boolean;

    /** Whether the body participates in collision detection */
    collidable: boolean;

    /** AABB bounds for broad-phase collision */
    bounds: { width: number; height: number };

    /** Whether physics simulation is active */
    active: boolean;

    /** Custom metadata for plugins */
    userData: Record<string, unknown>;
}

/**
 * A force that can be applied to physics bodies.
 * Forces are accumulated per-frame and reset after integration.
 */
export interface Force {
    /** Unique name for this force */
    name: string;

    /**
     * Apply the force to a body.
     * Should use body.force.addSelf() to accumulate.
     */
    apply(body: PhysicsBody, context: ForceContext): void;

    /** Whether this force is currently active */
    enabled: boolean;
}

/**
 * Context passed to force calculations each frame.
 */
export interface ForceContext {
    /** Delta time in seconds */
    dt: number;

    /** Total elapsed time in seconds */
    elapsed: number;

    /** Current cursor position */
    cursor: Vec2;

    /** Current scroll offset */
    scroll: Vec2;

    /** All active bodies in the simulation */
    bodies: Map<string, PhysicsBody>;
}

/**
 * A constraint between two or more bodies.
 * Constraints are resolved after integration.
 */
export interface Constraint {
    name: string;
    solve(bodies: Map<string, PhysicsBody>, dt: number): void;
    enabled: boolean;
}

/**
 * Configuration for a spring constraint between two points.
 */
export interface SpringConfig {
    /** Stiffness of the spring (higher = stiffer, faster return) */
    stiffness: number;

    /** Damping ratio (higher = more damping, less oscillation) */
    damping: number;

    /** Rest length of the spring */
    restLength: number;

    /**
     * Mass of the simulated particle.
     * Lower values = faster, more responsive.
     */
    mass: number;
}

/**
 * Result of a collision detection test.
 */
export interface CollisionManifold {
    bodyA: PhysicsBody;
    bodyB: PhysicsBody;
    /** Penetration depth */
    depth: number;
    /** Collision normal pointing from B to A */
    normal: Vec2;
    /** Contact point(s) */
    contacts: Vec2[];
}

/**
 * Built-in force configurations available to developers.
 */
export interface GravityForceConfig {
    type: 'gravity';
    /** Gravitational acceleration (pixels/s²) */
    strength: number;
    /** Direction angle in radians (default: Math.PI/2 = downward) */
    direction?: number;
}

export interface MagnetForceConfig {
    type: 'magnet';
    /** Target position or element selector */
    target: Vec2 | string;
    /** Attraction strength (negative = repulsion) */
    strength: number;
    /** Maximum effective radius (pixels) */
    radius?: number;
    /** Force falloff curve */
    falloff?: 'linear' | 'quadratic' | 'inverse';
}

export interface WindForceConfig {
    type: 'wind';
    /** Wind direction and speed as Vec2 */
    velocity: Vec2;
    /** Turbulence intensity (0-1) */
    turbulence?: number;
}

export interface VortexForceConfig {
    type: 'vortex';
    /** Center of the vortex */
    center: Vec2;
    /** Angular velocity */
    strength: number;
    /** Effective radius */
    radius: number;
}

export type ForceConfig =
    | GravityForceConfig
    | MagnetForceConfig
    | WindForceConfig
    | VortexForceConfig;
