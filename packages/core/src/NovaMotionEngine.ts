import {
    PhysicsWorld,
    Vec2,
    GravityForce,
    SpringForce,
    MagnetForce,
    CursorFollowForce,
} from '@novamotion/physics';
import { InteractionSystem } from './InteractionSystem';
import type {
    MotionEntity,
    MotionConfig,
    NovaPlugin,
    EngineConfig,
    EngineStats,
    RenderState,
} from './types';

let _idCounter = 0;
const generateId = () => `nm-${++_idCounter}`;

/**
 * NovaMotionEngine
 *
 * The central orchestrator of the NovaMotion framework.
 *
 * Architecture:
 *   1. User calls motion() with selectors and config
 *   2. Engine creates MotionEntity instances wrapping DOM elements
 *   3. Each entity gets a PhysicsBody in the PhysicsWorld
 *   4. Forces are configured based on MotionConfig
 *   5. RAF loop runs: interaction → physics → render
 *   6. Renderer writes transform states to DOM
 *
 * This design ensures a strict data-flow:
 *   Input → Physics → Render (unidirectional)
 */
export class NovaMotionEngine {
    /** Physics world simulation */
    readonly world: PhysicsWorld;

    /** Interaction capture system */
    readonly interaction: InteractionSystem;

    /** All registered motion entities */
    readonly entities: Map<string, MotionEntity> = new Map();

    /** Installed plugins */
    private _plugins: NovaPlugin[] = [];

    /** RAF handle */
    private _rafId: number | null = null;

    /** Whether the engine is running */
    private _running = false;

    /** Last frame timestamp */
    private _lastTime = 0;

    /** Performance statistics */
    private _stats: EngineStats = {
        fps: 0,
        frameTime: 0,
        entityCount: 0,
        physicsTime: 0,
        renderTime: 0,
        elapsed: 0,
    };

    /** FPS smoothing window */
    private _fpsBuffer: number[] = [];

    /** Element → entity ID map for fast lookup */
    private _elementMap: WeakMap<HTMLElement, string> = new WeakMap();

    constructor(config: EngineConfig = {}) {
        this.world = new PhysicsWorld();
        this.interaction = new InteractionSystem();

        if (config.substeps) {
            this.world.settings.substeps = config.substeps;
        }

        if (config.autoStart !== false) {
            this.start();
        }
    }

    /**
     * Register one or more DOM elements for physics-driven motion.
     *
     * @param target - CSS selector string or HTMLElement(s)
     * @param config - Motion configuration
     * @returns Array of created MotionEntity instances
     */
    motion(target: string | HTMLElement | NodeList | HTMLElement[], config: MotionConfig = {}): MotionEntity[] {
        const elements = this._resolveTarget(target);
        return elements.map((el) => this._registerElement(el, config));
    }

    /**
     * Add a global force to the physics world.
     * Applied to EVERY body in the simulation every frame.
     * Used by the scene API to attach world-level forces.
     */
    addGlobalForce(force: import('@novamotion/physics').Force): this {
        this.world.addGlobalForce(force);
        return this;
    }

    /**
     * Remove a global force by name.
     */
    removeGlobalForce(name: string): this {
        this.world.removeGlobalForce(name);
        return this;
    }

    /**
     * Add a constraint to the physics world.
     */
    addConstraint(constraint: import('@novamotion/physics').Constraint): this {
        this.world.addConstraint(constraint);
        return this;
    }

    // ─── Field System ─────────────────────────────────────────────────────────

    /**
     * Add a physics field to the world.
     * Fields are spatial physics environments — they apply forces to every body inside them.
     *
     * This is Phase 3's paradigm feature: define an environment, elements respond naturally.
     *
     * @example
     * engine.addField(new MagneticField(cursorPos, 250, 500))
     */
    addField(field: import('@novamotion/physics').PhysicsField): this {
        this.world.addField(field);
        return this;
    }

    /**
     * Remove a field from the world by its id.
     */
    removeField(id: string): this {
        this.world.removeField(id);
        return this;
    }

    /**
     * Get a field by id.
     */
    getField(id: string): import('@novamotion/physics').PhysicsField | undefined {
        return this.world.getField(id);
    }

    private _resolveTarget(target: string | HTMLElement | NodeList | HTMLElement[]): HTMLElement[] {
        if (typeof target === 'string') {
            return Array.from(document.querySelectorAll<HTMLElement>(target));
        }
        if (target instanceof HTMLElement) {
            return [target];
        }
        if (target instanceof NodeList) {
            return Array.from(target) as HTMLElement[];
        }
        return target;
    }

    private _registerElement(element: HTMLElement, config: MotionConfig): MotionEntity {
        // Check if already registered
        const existingId = this._elementMap.get(element);
        if (existingId) {
            return this.entities.get(existingId)!;
        }

        const id = generateId();
        const rect = element.getBoundingClientRect();

        // Create physics body at element's current position
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const mass = config.mass ?? 1;
        const drag = config.drag ?? config.friction ?? 0.08;

        const body = PhysicsWorld.createBody(id, centerX, centerY, {
            mass,
            drag,
            restitution: config.restitution ?? 0.3,
            bounds: { width: rect.width, height: rect.height },
            inverseMass: 1 / mass,
        });

        this.world.addBody(body);

        // Translate MotionConfig into physics forces
        const forces = this._buildForces(config, body);
        for (const force of forces) {
            this.world.addBodyForce(id, force);
        }

        const renderState: RenderState = {
            x: 0,
            y: 0,
            rotateX: 0,
            rotateY: 0,
            rotateZ: 0,
            scaleX: 1,
            scaleY: 1,
            translateZ: 0,
            opacity: 1,
            dirty: false,
        };

        const entity: MotionEntity = {
            id,
            element,
            body,
            config,
            forces,
            renderState,
            inView: true,
            cleanups: [],
        };

        // Setup hover behaviors
        this._setupHoverBehaviors(entity);

        // Setup tilt effect
        if (config.tilt) {
            this._setupTiltEffect(entity);
        }

        this.entities.set(id, entity);
        this._elementMap.set(element, id);

        // Notify plugins
        for (const plugin of this._plugins) {
            plugin.onEntityAdded?.(entity);
        }

        config.onRegister?.(entity);
        return entity;
    }

    private _buildForces(config: MotionConfig, body: import('@novamotion/physics').PhysicsBody) {
        const forces = [];

        // Gravity
        if (config.gravity !== false && config.gravity !== undefined && config.gravity > 0) {
            forces.push(new GravityForce(config.gravity, new Vec2(0, 1)));
        }

        // Spring return to origin
        if (config.spring) {
            const springConfig =
                typeof config.spring === 'object' ? config.spring : {};
            const anchor = body.position.clone();
            forces.push(
                new SpringForce(anchor, {
                    stiffness: springConfig.stiffness ?? 180,
                    damping: springConfig.damping ?? 22,
                    restLength: 0,
                    mass: springConfig.mass ?? 1,
                })
            );
        }

        // Cursor magnet
        if (config.cursorMagnet) {
            const strength = typeof config.cursorMagnet === 'number' ? config.cursorMagnet : 600;
            forces.push(new CursorFollowForce(strength));
        }

        return forces;
    }

    private _setupHoverBehaviors(entity: MotionEntity): void {
        const { config, element } = entity;

        if (config.hoverLift || config.hoverScale || config.hoverTilt) {
            const onEnter = () => {
                if (config.hoverLift) {
                    const liftAmount = typeof config.hoverLift === 'number' ? config.hoverLift : 20;
                    entity.renderState.translateZ = liftAmount;
                    entity.renderState.dirty = true;
                }
                if (config.hoverScale) {
                    entity.renderState.scaleX = config.hoverScale;
                    entity.renderState.scaleY = config.hoverScale;
                    entity.renderState.dirty = true;
                }
            };

            const onLeave = () => {
                entity.renderState.translateZ = 0;
                if (config.hoverScale) {
                    entity.renderState.scaleX = 1;
                    entity.renderState.scaleY = 1;
                }
                entity.renderState.dirty = true;
            };

            element.addEventListener('mouseenter', onEnter);
            element.addEventListener('mouseleave', onLeave);

            entity.cleanups.push(
                () => element.removeEventListener('mouseenter', onEnter),
                () => element.removeEventListener('mouseleave', onLeave)
            );
        }
    }

    private _setupTiltEffect(entity: MotionEntity): void {
        const { config, element } = entity;
        const tiltConfig = typeof config.tilt === 'object' ? config.tilt : {};
        const maxTilt = tiltConfig.maxTilt ?? 15;
        const perspective = tiltConfig.perspective ?? 1000;

        element.style.transformStyle = 'preserve-3d';
        element.style.perspective = `${perspective}px`;

        const onMouseMove = (e: MouseEvent) => {
            const rect = element.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            const rotateY = ((e.clientX - centerX) / (rect.width / 2)) * maxTilt;
            const rotateX = -((e.clientY - centerY) / (rect.height / 2)) * maxTilt;

            entity.renderState.rotateX = rotateX;
            entity.renderState.rotateY = rotateY;
            entity.renderState.dirty = true;
        };

        const onMouseLeave = () => {
            entity.renderState.rotateX = 0;
            entity.renderState.rotateY = 0;
            entity.renderState.dirty = true;
        };

        element.addEventListener('mousemove', onMouseMove);
        element.addEventListener('mouseleave', onMouseLeave);

        entity.cleanups.push(
            () => element.removeEventListener('mousemove', onMouseMove),
            () => element.removeEventListener('mouseleave', onMouseLeave)
        );
    }

    /**
     * Unregister a DOM element from the engine.
     */
    unregister(element: HTMLElement): void {
        const id = this._elementMap.get(element);
        if (!id) return;

        const entity = this.entities.get(id);
        if (!entity) return;

        // Run cleanups
        for (const cleanup of entity.cleanups) cleanup();

        // Notify plugins
        for (const plugin of this._plugins) {
            plugin.onEntityRemoved?.(entity);
        }

        entity.config.onRemove?.(entity);

        this.world.removeBody(id);
        this.entities.delete(id);
        this._elementMap.delete(element);
    }

    /**
     * Install a plugin into the engine.
     */
    use(plugin: NovaPlugin): this {
        this._plugins.push(plugin);
        plugin.install(this);
        return this;
    }

    /**
     * Start the main animation loop.
     */
    start(): this {
        if (this._running) return this;
        this._running = true;
        this.interaction.attach();
        this._lastTime = performance.now();
        this._rafId = requestAnimationFrame(this._loop.bind(this));
        return this;
    }

    /**
     * Stop the animation loop.
     */
    stop(): this {
        this._running = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this.interaction.detach();
        return this;
    }

    /**
     * The main animation loop.
     * Runs at requestAnimationFrame frequency (typically 60-120 fps).
     */
    private _loop(timestamp: number): void {
        if (!this._running) return;

        const dt = Math.min((timestamp - this._lastTime) / 1000, 1 / 30);
        this._lastTime = timestamp;
        this._stats.elapsed += dt;

        // === Update Interaction System ===
        this.interaction.update(timestamp);

        // Update physics world cursor
        this.world.setCursor(this.interaction.cursorX, this.interaction.cursorY);
        this.world.setScroll(this.interaction.scrollX, this.interaction.scrollY);

        // === Plugin pre-step hooks ===
        for (const plugin of this._plugins) {
            plugin.beforeStep?.(dt);
        }

        // === Physics Step ===
        const physicsStart = performance.now();
        this.world.step(dt);
        this._stats.physicsTime = performance.now() - physicsStart;

        // === Plugin post-step hooks ===
        for (const plugin of this._plugins) {
            plugin.afterStep?.(dt);
        }

        // === Render ===
        const renderStart = performance.now();
        this._render();
        this._stats.renderTime = performance.now() - renderStart;

        // === Update Stats ===
        this._updateStats(dt);

        this._rafId = requestAnimationFrame(this._loop.bind(this));
    }

    /**
     * Render phase: translate physics state → DOM transforms.
     * Batched to avoid layout thrashing.
     */
    private _render(): void {
        for (const entity of this.entities.values()) {
            const { body, renderState, element, config } = entity;

            // Compute translation offset from rest position
            const dx = body.position.x - (parseFloat(element.dataset.novaOriginX ?? '0') || body.position.x);
            const dy = body.position.y - (parseFloat(element.dataset.novaOriginY ?? '0') || body.position.y);

            // Run custom onUpdate callback
            config.onUpdate?.(entity, this._stats.elapsed);

            // Apply CSS variables if configured
            if (config.cssVars) {
                for (const [varName, fn] of Object.entries(config.cssVars)) {
                    element.style.setProperty(varName, fn(body));
                }
            }

            // Compose the transform string
            const { rotateX, rotateY, rotateZ, scaleX, scaleY, translateZ } = renderState;

            const transform = [
                `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, ${translateZ.toFixed(2)}px)`,
                rotateX !== 0 || rotateY !== 0
                    ? `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
                    : '',
                rotateZ !== 0 ? `rotateZ(${rotateZ.toFixed(2)}deg)` : '',
                scaleX !== 1 || scaleY !== 1 ? `scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})` : '',
            ]
                .filter(Boolean)
                .join(' ');

            // Only write if something changed (avoid unnecessary style mutations)
            if (transform !== element.style.transform) {
                element.style.transform = transform;
                element.style.willChange = 'transform';
            }
        }
    }

    private _updateStats(dt: number): void {
        this._fpsBuffer.push(1 / dt);
        if (this._fpsBuffer.length > 60) this._fpsBuffer.shift();
        this._stats.fps = this._fpsBuffer.reduce((a, b) => a + b, 0) / this._fpsBuffer.length;
        this._stats.frameTime = dt * 1000;
        this._stats.entityCount = this.entities.size;
    }

    /** Get current performance stats */
    getStats(): EngineStats {
        return { ...this._stats };
    }

    /** Access the physics world directly */
    get physicsWorld(): PhysicsWorld {
        return this.world;
    }
}
