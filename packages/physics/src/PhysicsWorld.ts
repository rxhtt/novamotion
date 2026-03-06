import { Vec2 } from './Vec2';
import type { PhysicsBody, Force, Constraint, ForceContext } from './types';
import type { PhysicsField } from './fields/PhysicsField';

/**
 * PhysicsWorld
 *
 * The core simulation container. Manages all physics bodies,
 * forces, and constraints. Advances the simulation using
 * semi-implicit Euler integration.
 *
 * This is the heart of the NovaMotion physics engine.
 */
export class PhysicsWorld {
    /** All registered physics bodies */
    readonly bodies: Map<string, PhysicsBody> = new Map();

    /** Global forces applied to all bodies */
    readonly globalForces: Force[] = [];

    /** Physics fields — spatial regions with environmental forces */
    readonly fields: PhysicsField[] = [];

    /** Field registry for fast lookup by id */
    private _fieldMap: Map<string, PhysicsField> = new Map();

    /** Per-body force overrides */
    private _bodyForces: Map<string, Force[]> = new Map();

    /** Active constraints */
    readonly constraints: Constraint[] = [];

    /** Physics simulation settings */
    settings = {
        /** Pixels per meter (affects natural-feeling gravity) */
        pixelsPerMeter: 100,
        /** Maximum velocity magnitude to prevent instability */
        maxVelocity: 2000,
        /** Constraint solver iterations */
        constraintIterations: 3,
        /** Substep count for higher accuracy */
        substeps: 1,
    };

    private _context: ForceContext;

    constructor() {
        this._context = {
            dt: 0,
            elapsed: 0,
            cursor: Vec2.zero(),
            scroll: Vec2.zero(),
            bodies: this.bodies,
        };
    }

    /**
     * Register a physics body into the world.
     */
    addBody(body: PhysicsBody): this {
        this.bodies.set(body.id, body);
        return this;
    }

    /**
     * Remove a physics body from the world.
     */
    removeBody(id: string): this {
        this.bodies.delete(id);
        this._bodyForces.delete(id);
        return this;
    }

    /**
     * Add a global force that affects all bodies.
     */
    addGlobalForce(force: Force): this {
        this.globalForces.push(force);
        return this;
    }

    /**
     * Remove a global force by name.
     */
    removeGlobalForce(name: string): this {
        const idx = this.globalForces.findIndex((f) => f.name === name);
        if (idx !== -1) this.globalForces.splice(idx, 1);
        return this;
    }

    // ─── Field System ────────────────────────────────────────────────────

    /**
     * Add a physics field to the world.
     * Fields are spatial regions that apply forces to all bodies within them.
     *
     * @example
     * world.addField(new MagneticField(cursorPos, 250, 500))
     */
    addField(field: PhysicsField): this {
        this.fields.push(field);
        this._fieldMap.set(field.id, field);
        return this;
    }

    /**
     * Remove a field by id.
     */
    removeField(id: string): this {
        const idx = this.fields.findIndex(f => f.id === id);
        if (idx !== -1) this.fields.splice(idx, 1);
        this._fieldMap.delete(id);
        return this;
    }

    /**
     * Get a field by id.
     */
    getField(id: string): PhysicsField | undefined {
        return this._fieldMap.get(id);
    }

    /**
     * Get all fields of a given type by name.
     */
    getFieldsByName(name: string): PhysicsField[] {
        return this.fields.filter(f => f.name === name);
    }

    /**
     * Add a force that only affects a specific body.
     */
    addBodyForce(bodyId: string, force: Force): this {
        if (!this._bodyForces.has(bodyId)) {
            this._bodyForces.set(bodyId, []);
        }
        this._bodyForces.get(bodyId)!.push(force);
        return this;
    }

    /**
     * Add a constraint to the world.
     */
    addConstraint(constraint: Constraint): this {
        this.constraints.push(constraint);
        return this;
    }

    /**
     * Update cursor position (from interaction system).
     */
    setCursor(x: number, y: number): void {
        this._context.cursor.set(x, y);
    }

    /**
     * Update scroll offset (from interaction system).
     */
    setScroll(x: number, y: number): void {
        this._context.scroll.set(x, y);
    }

    /**
     * Step the simulation forward by dt seconds.
     *
     * Uses semi-implicit Euler integration:
     *   v' = v + (F/m) * dt
     *   x' = x + v' * dt  (note: uses NEW velocity for stability)
     *
     * This is the Symplectic Euler method - simple, fast, energy-conserving.
     */
    step(dt: number): void {
        const cappedDt = Math.min(dt, 1 / 30); // Cap at 30fps equivalent
        const subDt = cappedDt / this.settings.substeps;

        this._context.dt = subDt;
        this._context.elapsed += cappedDt;

        for (let sub = 0; sub < this.settings.substeps; sub++) {
            this._stepOnce(subDt);
        }
    }

    private _stepOnce(dt: number): void {
        // 1. Clear forces
        for (const body of this.bodies.values()) {
            if (!body.active || body.isStatic) continue;
            body.force.set(0, 0);
        }

        // 2. Accumulate forces — fields first, then global forces, then body forces
        for (const body of this.bodies.values()) {
            if (!body.active || body.isStatic) continue;

            // Apply physics fields (spatial environment forces)
            for (const field of this.fields) {
                if (field.enabled) field.apply(body, this._context);
            }

            // Apply global forces
            for (const force of this.globalForces) {
                if (force.enabled) force.apply(body, this._context);
            }

            // Apply body-specific forces
            const bodyForces = this._bodyForces.get(body.id);
            if (bodyForces) {
                for (const force of bodyForces) {
                    if (force.enabled) force.apply(body, this._context);
                }
            }
        }

        // 3. Integrate (semi-implicit Euler)
        for (const body of this.bodies.values()) {
            if (!body.active || body.isStatic) continue;

            // a = F / m
            const acceleration = body.force.scale(body.inverseMass);

            // v' = v + a * dt
            body.velocity.addSelf(acceleration.scale(dt));

            // Apply drag (exponential decay model)
            const dragFactor = Math.pow(1 - body.drag, dt);
            body.velocity.scaleSelf(dragFactor);

            // Clamp velocity to prevent instability
            const speed = body.velocity.magnitude();
            if (speed > this.settings.maxVelocity) {
                body.velocity.scaleSelf(this.settings.maxVelocity / speed);
            }

            // x' = x + v' * dt
            body.previousPosition.copy(body.position);
            body.position.addSelf(body.velocity.scale(dt));
        }

        // 4. Solve constraints
        for (let i = 0; i < this.settings.constraintIterations; i++) {
            for (const constraint of this.constraints) {
                if (constraint.enabled) constraint.solve(this.bodies, dt);
            }
        }
    }

    /**
     * Create a default physics body with sensible defaults.
     */
    static createBody(id: string, x = 0, y = 0, overrides?: Partial<PhysicsBody>): PhysicsBody {
        const mass = overrides?.mass ?? 1;
        return {
            id,
            position: new Vec2(x, y),
            previousPosition: new Vec2(x, y),
            velocity: Vec2.zero(),
            force: Vec2.zero(),
            mass,
            inverseMass: mass > 0 ? 1 / mass : 0,
            drag: 0.05,
            restitution: 0.3,
            isStatic: false,
            collidable: false,
            bounds: { width: 100, height: 100 },
            active: true,
            userData: {},
            ...overrides,
        };
    }

    /** Get simulation statistics */
    getStats() {
        return {
            bodyCount: this.bodies.size,
            forceCount: this.globalForces.length,
            constraintCount: this.constraints.length,
            elapsed: this._context.elapsed,
        };
    }
}
