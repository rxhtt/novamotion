import { NovaMotionEngine, getEngine } from '@novamotion/core';
import type { MotionConfig, MotionEntity, NovaPlugin, EngineConfig } from '@novamotion/core';
import { NovaScheduler } from './NovaScheduler';
import { PluginLoader } from './PluginLoader';
import { Priority, TypedEventEmitter } from '@novamotion/shared';
import type { EngineEvents } from '@novamotion/shared';
import {
    NOVAMOTION_VERSION,
    MAX_DELTA_TIME,
    FPS_BUFFER_SIZE,
} from '@novamotion/shared';

export interface RuntimeConfig extends EngineConfig {
    /** Plugins to install immediately on bootstrap */
    plugins?: NovaPlugin[];

    /** Log initialization info to console */
    verbose?: boolean;
}

/**
 * NovaRuntime
 *
 * The top-level orchestrator of the NovaMotion system.
 *
 * Responsibility:
 *   - Bootstrap the engine from configuration
 *   - Own the RAF loop (previously in NovaMotionEngine)
 *   - Route frame work through the NovaScheduler pipeline
 *   - Manage plugin lifecycle via PluginLoader
 *   - Expose clean public API: motion(), timeline(), use(), destroy()
 *
 * Architecture after adding Runtime:
 *
 *   Developer → NovaRuntime (orchestrator)
 *                  ├─ NovaScheduler (pipeline)
 *                  │    ├─ Priority.Input    → InteractionSystem.update()
 *                  │    ├─ Priority.Physics  → PhysicsWorld.step()
 *                  │    ├─ Priority.Render   → DOMRenderer.flush()
 *                  │    └─ Priority.AfterRender → DevTools, effects
 *                  ├─ PluginLoader (lifecycle)
 *                  └─ NovaMotionEngine (entity + physics state)
 */
export class NovaRuntime extends TypedEventEmitter<EngineEvents> {
    readonly version = NOVAMOTION_VERSION;

    /** The underlying engine (entities, physics, interaction) */
    readonly engine: NovaMotionEngine;

    /** Priority-based frame scheduler */
    readonly scheduler: NovaScheduler;

    /** Plugin lifecycle manager */
    readonly plugins: PluginLoader;

    private _rafId: number | null = null;
    private _running = false;
    private _paused = false;
    private _lastTime = 0;
    private _elapsed = 0;

    // FPS tracking
    private _fpsBuffer: number[] = [];
    private _fps = 0;

    constructor(config: RuntimeConfig = {}) {
        super();
        this.engine = getEngine({ autoStart: false, ...config });
        this.scheduler = new NovaScheduler();
        this.plugins = new PluginLoader(this.engine);

        // Register core pipeline tasks in priority order
        this._bootstrapPipeline();

        // Install provided plugins
        if (config.plugins) {
            this.plugins.installAll(config.plugins);
        }

        if (config.verbose !== false) {
            this._printBanner();
        }

        if (config.autoStart !== false) {
            this.start();
        }
    }

    /**
     * Register core system tasks into the scheduler pipeline.
     * This is the wiring that connects physics, interaction, and rendering.
     */
    private _bootstrapPipeline(): void {
        // ── Stage 0: Input ─────────────────────────────────────────────
        this.scheduler.register(
            (dt, elapsed) => {
                this.engine.interaction.update(performance.now());
                this.engine.world.setCursor(
                    this.engine.interaction.cursorX,
                    this.engine.interaction.cursorY
                );
                this.engine.world.setScroll(
                    this.engine.interaction.scrollX,
                    this.engine.interaction.scrollY
                );
            },
            Priority.Input,
            'runtime:input'
        );

        // ── Stage 1: Physics ────────────────────────────────────────────
        this.scheduler.register(
            (dt) => {
                // Pre-step plugin hooks
                for (const plugin of this._getPlugins()) {
                    plugin.beforeStep?.(dt);
                }

                this.engine.world.step(dt);
            },
            Priority.Physics,
            'runtime:physics'
        );

        // ── Stage 2: Post-Physics ────────────────────────────────────────
        this.scheduler.register(
            (dt) => {
                // Post-step plugin hooks
                for (const plugin of this._getPlugins()) {
                    plugin.afterStep?.(dt);
                }
            },
            Priority.PostPhysics,
            'runtime:post-physics'
        );

        // ── Stage 3: Render ─────────────────────────────────────────────
        this.scheduler.register(
            (dt) => {
                this._renderEntities();
            },
            Priority.Render,
            'runtime:render'
        );
    }

    /**
     * Render all registered entities to the DOM.
     * Translate physics body positions into CSS transforms.
     */
    private _renderEntities(): void {
        for (const entity of this.engine.entities.values()) {
            const { body, renderState, element, config } = entity;

            // Compute displacement from rest position
            // We store origin on first render
            if (!element.dataset.novaOriginX) {
                const rect = element.getBoundingClientRect();
                element.dataset.novaOriginX = String(rect.left + rect.width / 2);
                element.dataset.novaOriginY = String(rect.top + rect.height / 2);
                // Sync body position to DOM origin
                body.position.set(
                    parseFloat(element.dataset.novaOriginX),
                    parseFloat(element.dataset.novaOriginY)
                );
                body.previousPosition.copy(body.position);
                return;
            }

            const originX = parseFloat(element.dataset.novaOriginX);
            const originY = parseFloat(element.dataset.novaOriginY);
            const dx = body.position.x - originX;
            const dy = body.position.y - originY;

            // Invoke user callback
            config.onUpdate?.(entity, this._elapsed);

            // Apply CSS variables
            if (config.cssVars) {
                for (const [varName, fn] of Object.entries(config.cssVars)) {
                    element.style.setProperty(varName, fn(body));
                }
            }

            // Compose transform
            const { rotateX, rotateY, rotateZ, scaleX, scaleY, translateZ } = renderState;

            let transform = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,${translateZ.toFixed(2)}px)`;

            if (Math.abs(rotateX) > 0.01 || Math.abs(rotateY) > 0.01) {
                transform += ` rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
            }
            if (Math.abs(rotateZ) > 0.01) {
                transform += ` rotateZ(${rotateZ.toFixed(2)}deg)`;
            }
            if (Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001) {
                transform += ` scale(${scaleX.toFixed(3)},${scaleY.toFixed(3)})`;
            }

            // Only write if changed — avoids style invalidation
            if (element.style.transform !== transform) {
                element.style.transform = transform;
                element.style.willChange = 'transform';
            }
        }
    }

    /**
     * The main RAF loop. Owned by Runtime (not by the engine).
     */
    private _tick(timestamp: number): void {
        if (!this._running) return;

        if (!this._paused) {
            const rawDt = (timestamp - this._lastTime) / 1000;
            const dt = Math.min(rawDt, MAX_DELTA_TIME);
            this._elapsed += dt;

            // Update FPS
            if (rawDt > 0) {
                this._fpsBuffer.push(1 / rawDt);
                if (this._fpsBuffer.length > FPS_BUFFER_SIZE) this._fpsBuffer.shift();
                this._fps = this._fpsBuffer.reduce((a, b) => a + b, 0) / this._fpsBuffer.length;
            }

            // Run all pipeline stages
            this.scheduler.run(dt, this._elapsed);

            // Emit step event
            this.emit('step', dt, this._elapsed);
        }

        this._lastTime = timestamp;
        this._rafId = requestAnimationFrame(this._tick.bind(this));
    }

    /** Start the runtime loop */
    start(): this {
        if (this._running) return this;
        this._running = true;
        this._paused = false;
        this._lastTime = performance.now();
        this.engine.interaction.attach();
        this._rafId = requestAnimationFrame(this._tick.bind(this));
        this.emit('start');
        return this;
    }

    /** Stop the runtime loop completely */
    stop(): this {
        this._running = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this.engine.interaction.detach();
        this.emit('stop');
        return this;
    }

    /** Pause — keeps RAF running but skips physics/render */
    pause(): this {
        this._paused = true;
        this.emit('pause');
        return this;
    }

    /** Resume from pause */
    resume(): this {
        this._paused = false;
        this._lastTime = performance.now(); // Avoid dt spike after pause
        this.emit('resume');
        return this;
    }

    /**
     * The developer-facing `motion()` API.
     * Identical to core's motion() but runs through Runtime.
     */
    motion(
        target: string | HTMLElement | NodeList | HTMLElement[],
        config: MotionConfig = {}
    ): MotionEntity[] {
        return this.engine.motion(target, config);
    }

    /** Install a plugin */
    use(plugin: NovaPlugin): this {
        this.plugins.install(plugin);
        return this;
    }

    /** Get runtime performance stats */
    getStats() {
        return {
            ...this.engine.getStats(),
            fps: this._fps,
            elapsed: this._elapsed,
            schedulerTasks: this.scheduler.taskCount,
            plugins: this.plugins.installedNames,
        };
    }

    private _getPlugins() {
        return Array.from(
            (this.plugins as unknown as { _installed: Map<string, NovaPlugin> })
            ['_installed'].values()
        );
    }

    private _printBanner(): void {
        console.log(
            `%c⚡ NovaMotion v${this.version}%c Physics-driven UI motion engine`,
            'color: #818cf8; font-weight: bold; font-size: 13px;',
            'color: #94a3b8; font-size: 12px;'
        );
    }
}

// ──────────────────────────────────────────────────────────
//  Singleton Runtime access
// ──────────────────────────────────────────────────────────

let _globalRuntime: NovaRuntime | null = null;

/**
 * Get or create the global NovaRuntime singleton.
 */
export function getRuntime(config?: RuntimeConfig): NovaRuntime {
    if (!_globalRuntime) {
        _globalRuntime = new NovaRuntime(config ?? {});
    }
    return _globalRuntime;
}

/**
 * Destroy the global runtime and clean up all resources.
 */
export function destroyRuntime(): void {
    if (_globalRuntime) {
        _globalRuntime.stop();
        _globalRuntime = null;
    }
}
