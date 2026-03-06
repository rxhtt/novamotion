import { Vec2 } from '../Vec2';
import type { PhysicsBody, ForceContext } from '../types';
import { PhysicsField } from './PhysicsField';

/**
 * MagneticField
 *
 * Pulls every body inside the radius toward the field center.
 * The canonical NovaMotion field — powers cursor magnetism, hover wells,
 * and button attraction effects.
 *
 * When centered on the cursor and updated each frame, this creates the
 * "UI feels alive and aware of you" experience.
 *
 * @example
 * ```typescript
 * // Cursor magnetism — define the field, elements respond automatically
 * const field = new MagneticField(cursorPos, 250, 600)
 * window.addEventListener('mousemove', e => field.moveTo(e.clientX, e.clientY))
 * world.addField(field)
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="magnet" target="cursor" strength={600} radius={250}>
 *   <Card /> <Card /> <Card />
 * </Field>
 * ```
 */
export class MagneticField extends PhysicsField {
    readonly name = 'magnetic';
    debugColor = '#818cf8';

    falloff: 'linear' | 'quadratic' | 'inverse' | 'smooth';

    constructor(
        position: Vec2,
        radius = 250,
        strength = 500,
        falloff: 'linear' | 'quadratic' | 'inverse' | 'smooth' = 'quadratic'
    ) {
        super(position, radius, strength);
        this.falloff = falloff;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = this.position.sub(body.position);
        const distance = delta.magnitude();

        if (distance === 0 || !this.inRange(body)) return;

        const f = this.falloffAt(distance, this.falloff);
        const forceMagnitude = this.strength * f;
        body.force.addSelf(delta.normalize().scale(forceMagnitude));
    }
}

/**
 * GravityField
 *
 * Applies directional gravitational acceleration to all bodies within radius.
 * Unlike system gravity (always downward), a GravityField can point in any
 * direction — left, right, upward, or toward a custom angle.
 *
 * Scroll-linked gravity fields create the "page is a physics world" experience.
 *
 * @example
 * ```typescript
 * // Earth gravity in a bounded area
 * const gravity = new GravityField(Vec2.zero(), Infinity, 980)
 * // Anti-gravity zone
 * const antigrav = new GravityField(sectionCenter, 400, -400)
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="gravity" strength={980}>
 *   <motion.div /> <motion.div />
 * </Field>
 * ```
 */
export class GravityField extends PhysicsField {
    readonly name = 'gravity';
    debugColor = '#f59e0b';

    /** Gravity direction as a unit vector (default: downward) */
    direction: Vec2;

    constructor(
        position: Vec2,
        radius = Infinity,
        strength = 980,
        direction = new Vec2(0, 1)
    ) {
        super(position, radius, strength);
        this.direction = direction.normalize();
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;
        if (!this.inRange(body)) return;

        // F = m * g * direction
        body.force.addSelf(this.direction.scale(this.strength * body.mass));
    }

    /** Rotate gravity direction to a given angle in radians */
    setAngle(radians: number): this {
        this.direction.set(Math.sin(radians), Math.cos(radians));
        return this;
    }
}

/**
 * RepulsionField
 *
 * Pushes bodies AWAY from the field center.
 * This is the inverse of MagneticField.
 *
 * Use cases:
 * - Cursor creates a "force shield" that elements flee from
 * - Elements repel each other when they share a field
 * - Click shockwave: instantaneous repulsion burst then disable
 *
 * @example
 * ```typescript
 * // Cursor repulsion — elements scatter from cursor
 * const shield = new RepulsionField(cursorPos, 150, 800)
 *
 * // Shockwave on click
 * document.addEventListener('click', e => {
 *   const shock = new RepulsionField(new Vec2(e.clientX, e.clientY), 300, 2000)
 *   world.addField(shock)
 *   setTimeout(() => world.removeField(shock.id), 200) // burst then remove
 * })
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="repulsion" target="cursor" strength={600} radius={150}>
 *   <Particles />
 * </Field>
 * ```
 */
export class RepulsionField extends PhysicsField {
    readonly name = 'repulsion';
    debugColor = '#f43f5e';

    falloff: 'linear' | 'quadratic' | 'inverse' | 'smooth';

    constructor(
        position: Vec2,
        radius = 180,
        strength = 700,
        falloff: 'linear' | 'quadratic' | 'inverse' | 'smooth' = 'quadratic'
    ) {
        super(position, radius, strength);
        this.falloff = falloff;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.position); // away from center
        const distance = delta.magnitude();

        if (distance === 0 || !this.inRange(body)) return;

        const f = this.falloffAt(distance, this.falloff);
        body.force.addSelf(delta.normalize().scale(this.strength * f));
    }
}

/**
 * VortexField
 *
 * Creates a spinning force field — bodies inside orbit the center.
 * Combines tangential (spin) and inward (centripetal) forces.
 *
 * Creates the "cosmic whirlpool" UI effect.
 * When cursor-linked, moving the cursor shifts the vortex eye.
 *
 * @example
 * ```typescript
 * const vortex = new VortexField(screenCenter, 350, 300)
 * // Reverse spin
 * const reverseVortex = new VortexField(pos, 350, -300)
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="vortex" strength={300} radius={350}>
 *   <FloatingUI />
 * </Field>
 * ```
 */
export class VortexField extends PhysicsField {
    readonly name = 'vortex';
    debugColor = '#a855f7';

    /** Ratio of inward pull to tangential spin (0 = pure spin, 1 = pure inward) */
    inwardRatio: number;

    constructor(
        position: Vec2,
        radius = 350,
        strength = 250,
        inwardRatio = 0.08
    ) {
        super(position, radius, strength);
        this.inwardRatio = inwardRatio;
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;

        const delta = body.position.sub(this.position);
        const distance = delta.magnitude();

        if (distance === 0 || !this.inRange(body)) return;

        const f = this.falloffAt(distance, 'linear');

        // Tangential force (perpendicular to radial)
        const tangent = new Vec2(-delta.y, delta.x).normalize(); // perp
        body.force.addSelf(tangent.scale(this.strength * f));

        // Slight inward pull to maintain orbit
        const inward = delta.normalize().scale(-this.strength * this.inwardRatio * f);
        body.force.addSelf(inward);
    }
}

/**
 * FlowField
 *
 * A vector field where each point in space has a velocity direction.
 * Bodies inside the field are pushed along the flow vectors.
 *
 * Unlike other fields, the FlowField is defined by a 2D grid of vectors
 * or a mathematical function. This enables:
 * - Wind currents
 * - River/fluid simulations
 * - Organic meandering motion
 * - Perlin-noise-driven floating
 *
 * @example
 * ```typescript
 * // Sine-wave flow field (serpentine current)
 * const flow = new FlowField(
 *   Vec2.zero(), Infinity, 200,
 *   (x, y, t) => new Vec2(Math.cos(y * 0.01 + t), Math.sin(x * 0.01 + t))
 * )
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="flow" pattern="sine" strength={200}>
 *   <Particle count={40} />
 * </Field>
 * ```
 */
export class FlowField extends PhysicsField {
    readonly name = 'flow';
    debugColor = '#06b6d4';

    /** Vector function: given world position and time, returns force direction */
    private _vectorFn: (x: number, y: number, t: number) => Vec2;

    /** Spatial scale of the flow pattern */
    scale: number;

    constructor(
        position: Vec2,
        radius = Infinity,
        strength = 150,
        vectorFn?: (x: number, y: number, t: number) => Vec2,
        scale = 0.006
    ) {
        super(position, radius, strength);
        this.scale = scale;

        // Default: layered sine/cosine flow (organic, beautiful)
        this._vectorFn = vectorFn ?? ((x, y, t) => {
            const angle =
                Math.sin(x * scale * 1.1 + t * 0.4) * Math.PI +
                Math.cos(y * scale * 0.9 + t * 0.3) * Math.PI * 0.5 +
                Math.sin((x + y) * scale * 0.5 + t * 0.2) * Math.PI * 0.25;
            return new Vec2(Math.cos(angle), Math.sin(angle));
        });
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;
        if (!this.inRange(body)) return;

        const dir = this._vectorFn(body.position.x, body.position.y, context.elapsed);
        body.force.addSelf(dir.normalize().scale(this.strength * body.mass));
    }

    /** Set a custom vector function */
    setVectorFn(fn: (x: number, y: number, t: number) => Vec2): this {
        this._vectorFn = fn;
        return this;
    }

    /** Preset: Perlin-like layered noise flow */
    static noise(position: Vec2, radius: number, strength: number, scale = 0.005): FlowField {
        return new FlowField(position, radius, strength, (x, y, t) => {
            const nx = Math.sin(x * scale * 1.3 + t * 0.5) * Math.cos(y * scale * 0.7 + t * 0.4);
            const ny = Math.cos(y * scale * 1.1 + t * 0.6) * Math.sin(x * scale * 0.9 + t * 0.3);
            return new Vec2(nx, ny);
        });
    }

    /** Preset: Radial outward flow (explosion/burst) */
    static radial(center: Vec2, radius: number, strength: number): FlowField {
        return new FlowField(center, radius, strength, (x, y) => {
            const dir = new Vec2(x - center.x, y - center.y);
            return dir.magnitude() > 0 ? dir.normalize() : new Vec2(1, 0);
        });
    }

    /** Preset: Radial inward flow (drain/sink) */
    static sink(center: Vec2, radius: number, strength: number): FlowField {
        return new FlowField(center, radius, strength, (x, y) => {
            const dir = new Vec2(center.x - x, center.y - y);
            return dir.magnitude() > 0 ? dir.normalize() : new Vec2(-1, 0);
        });
    }
}

/**
 * WindField
 *
 * A directional force with spatially-varying turbulence.
 * Creates organic, natural, breathing motion.
 *
 * Unlike a constant wind force, WindField applies only within a bounded region
 * and features spatially coherent turbulence (same point = same noise).
 *
 * @example
 * ```typescript
 * // Gentle rightward breeze
 * const wind = new WindField(Vec2.zero(), Infinity, 80, new Vec2(1, 0), 0.15)
 *
 * // Strong gust in a section
 * const gust = new WindField(sectionCenter, 500, 350, new Vec2(1, -0.3), 0.4)
 * ```
 */
export class WindField extends PhysicsField {
    readonly name = 'wind';
    debugColor = '#10b981';

    /** Primary wind direction (unit vector) */
    direction: Vec2;

    /** Turbulence intensity 0-1 */
    turbulence: number;

    /** Time-varying seed for organic motion */
    private _seed = Math.random() * 1000;

    constructor(
        position: Vec2,
        radius = Infinity,
        strength = 100,
        direction = new Vec2(1, 0),
        turbulence = 0.2
    ) {
        super(position, radius, strength);
        this.direction = direction.normalize();
        this.turbulence = turbulence;
    }

    apply(body: PhysicsBody, context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;
        if (!this.inRange(body)) return;

        const t = context.elapsed;
        const px = body.position.x * 0.003;
        const py = body.position.y * 0.003;

        // Spatially-coherent turbulence
        const tx = Math.sin(px + t * 0.7 + this._seed) * Math.cos(py * 1.3 + t * 0.5) * this.turbulence;
        const ty = Math.cos(py + t * 0.8 + this._seed) * Math.sin(px * 1.1 + t * 0.6) * this.turbulence;

        const force = new Vec2(
            (this.direction.x + tx) * this.strength * body.mass,
            (this.direction.y + ty) * this.strength * body.mass
        );

        body.force.addSelf(force);
    }

    /** Set wind direction by angle in radians */
    setAngle(radians: number): this {
        this.direction.set(Math.cos(radians), Math.sin(radians));
        return this;
    }
}

/**
 * SpringAnchorField
 *
 * Every body in this field has a spring attached to its original rest position.
 * Bodies displace when forces hit them but elastically return.
 *
 * This is the field form of spring forces — instead of adding a spring
 * to each element, you define a spring environment.
 *
 * Use cases:
 * - Grid of cards that spring back after cursor disturbance
 * - Elastic layout where pushing one card disturbs neighbors
 * - "Jelly physics" regions
 *
 * @example
 * ```typescript
 * const springZone = new SpringAnchorField(Vec2.zero(), Infinity, 1, { stiffness: 200, damping: 18 })
 * ```
 *
 * React API:
 * ```tsx
 * <Field type="spring" stiffness={200} damping={18}>
 *   {cards.map(c => <Card key={c.id} />)}
 * </Field>
 * ```
 */
export class SpringAnchorField extends PhysicsField {
    readonly name = 'springAnchor';
    debugColor = '#f59e0b';

    stiffness: number;
    damping: number;

    /** Map from body id to its rest position */
    private _anchors: Map<string, Vec2> = new Map();

    constructor(
        position: Vec2,
        radius = Infinity,
        strength = 1,
        options: { stiffness?: number; damping?: number } = {}
    ) {
        super(position, radius, strength);
        this.stiffness = options.stiffness ?? 180;
        this.damping = options.damping ?? 16;
    }

    /**
     * Register a body's rest position (called when body enters field).
     * If not called manually, rest position is auto-captured on first apply.
     */
    registerAnchor(bodyId: string, restPosition: Vec2): void {
        this._anchors.set(bodyId, restPosition.clone());
    }

    apply(body: PhysicsBody, _context: ForceContext): void {
        if (!this.enabled || body.isStatic) return;
        if (!this.inRange(body)) return;

        // Auto-capture rest position on first apply
        if (!this._anchors.has(body.id)) {
            this._anchors.set(body.id, body.position.clone());
        }

        const anchor = this._anchors.get(body.id)!;
        const delta = anchor.sub(body.position);

        // Hooke's law spring toward rest position
        body.force.addSelf(delta.scale(this.stiffness * this.strength));
        // Critical damping
        body.force.addSelf(body.velocity.scale(-this.damping));
    }

    /** Reset all anchors (re-capture on next frame) */
    resetAnchors(): void {
        this._anchors.clear();
    }
}
