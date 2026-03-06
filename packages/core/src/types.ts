import type { PhysicsBody, Force } from '@novamotion/physics';

/**
 * A registered motion entity.
 * Wraps a DOM element with its physics body and motion configuration.
 */
export interface MotionEntity {
    /** Unique identifier */
    id: string;

    /** The DOM element */
    element: HTMLElement;

    /** The physics body representing this element */
    body: PhysicsBody;

    /** Motion configuration */
    config: MotionConfig;

    /** Per-entity forces (in addition to global forces) */
    forces: Force[];

    /** Current render state (cached to avoid redundant DOM writes) */
    renderState: RenderState;

    /** Whether this entity is currently in view */
    inView: boolean;

    /** Registered event cleanup functions */
    cleanups: (() => void)[];
}

/**
 * Motion configuration options — the developer-facing API.
 *
 * Developers pass these options to the `motion()` function.
 * NovaMotion translates them into physics forces and constraints.
 */
export interface MotionConfig {
    // === Physics Properties ===

    /** Mass of the element (affects force response) */
    mass?: number;

    /** Drag/friction coefficient (0-1, higher = more damping) */
    friction?: number;

    /** Custom drag coefficient */
    drag?: number;

    /** Bounciness (0-1) */
    restitution?: number;

    /** Gravitational acceleration (pixels/s²), false to disable */
    gravity?: number | false;

    /** Enable spring-return behavior */
    spring?: boolean | Partial<{ stiffness: number; damping: number; mass: number }>;

    // === Interaction Forces ===

    /** Attract/repel towards cursor */
    cursorMagnet?: boolean | number;

    /** Selector or element to attract towards */
    magnet?: string | HTMLElement;

    /** Magnetic attraction strength */
    magnetStrength?: number;

    /** Magnetic effective radius (pixels) */
    magnetRadius?: number;

    // === Hover Behaviors ===

    /** Lift element on hover (translateZ effect) */
    hoverLift?: boolean | number;

    /** Scale element on hover */
    hoverScale?: number;

    /** Tilt element based on cursor position */
    hoverTilt?: boolean | number;

    // === Scroll Behaviors ===

    /** Parallax depth factor (-1 to 1) */
    parallax?: number;

    /** Scroll-driven physics */
    scrollDriven?: boolean;

    // === Special Effects ===

    /** Enable 3D perspective tilt */
    tilt?: boolean | { maxTilt?: number; perspective?: number; scale?: number };

    /** Magnetic snapping to grid */
    snap?: { gridSize: number; strength?: number };

    // === Rendering ===

    /** Custom CSS variables to update from physics state */
    cssVars?: Record<string, (body: PhysicsBody) => string>;

    // === Lifecycle ===

    /** Called when entity is registered */
    onRegister?: (entity: MotionEntity) => void;

    /** Called each physics step */
    onUpdate?: (entity: MotionEntity, dt: number) => void;

    /** Called when entity is removed */
    onRemove?: (entity: MotionEntity) => void;
}

/**
 * Cached render state — used to minimize DOM writes.
 * We only write to the DOM when values change.
 */
export interface RenderState {
    x: number;
    y: number;
    rotateX: number;
    rotateY: number;
    rotateZ: number;
    scaleX: number;
    scaleY: number;
    translateZ: number;
    opacity: number;
    /** Dirty flag — true if any value changed this frame */
    dirty: boolean;
}

/**
 * NovaMotion plugin interface.
 * Plugins extend the motion system with new behaviors.
 */
export interface NovaPlugin {
    /** Unique plugin name */
    name: string;

    /** Called when plugin is installed */
    install(engine: NovaEngine): void;

    /** Called each frame before physics step */
    beforeStep?(dt: number): void;

    /** Called each frame after physics step */
    afterStep?(dt: number): void;

    /** Called when an entity is registered */
    onEntityAdded?(entity: MotionEntity): void;

    /** Called when an entity is removed */
    onEntityRemoved?(entity: MotionEntity): void;
}

/**
 * Engine configuration options.
 */
export interface EngineConfig {
    /** Physics substeps per frame */
    substeps?: number;

    /** Enable DevTools overlay */
    devtools?: boolean;

    /** Target FPS (60 or 120) */
    targetFps?: number;

    /** Global gravity strength */
    gravity?: number;

    /** Auto-start the engine */
    autoStart?: boolean;
}

/**
 * NovaEngine public API interface.
 * Implemented by NovaMotionEngine.
 */
export interface NovaEngine {
    /** Register elements for physics-driven motion */
    motion(
        target: string | HTMLElement | NodeList | HTMLElement[],
        config: MotionConfig
    ): MotionEntity[];

    /** Remove a motion entity */
    unregister(element: HTMLElement): void;

    /** Install a plugin */
    use(plugin: NovaPlugin): this;

    /** Start the animation loop */
    start(): this;

    /** Stop the animation loop */
    stop(): this;

    /** Get all entities */
    readonly entities: Map<string, MotionEntity>;

    /** Get engine stats */
    getStats(): EngineStats;
}

/**
 * Performance statistics.
 */
export interface EngineStats {
    fps: number;
    frameTime: number;
    entityCount: number;
    physicsTime: number;
    renderTime: number;
    elapsed: number;
}
