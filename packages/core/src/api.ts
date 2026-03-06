import { NovaMotionEngine } from './NovaMotionEngine';
import type { EngineConfig, MotionConfig, MotionEntity } from './types';

/**
 * Global engine singleton.
 * NovaMotion uses a single shared engine instance for performance.
 * Multiple engines can be created manually via new NovaMotionEngine().
 */
let _globalEngine: NovaMotionEngine | null = null;

/**
 * Get or create the global NovaMotion engine instance.
 */
export function getEngine(config?: EngineConfig): NovaMotionEngine {
    if (!_globalEngine) {
        _globalEngine = new NovaMotionEngine(config ?? { autoStart: true });
    }
    return _globalEngine;
}

/**
 * motion() — The primary developer API.
 *
 * Registers DOM element(s) for physics-driven motion.
 *
 * @example
 * ```typescript
 * // Apply cursor magnetism and spring return to all cards
 * motion(".card", {
 *   cursorMagnet: true,
 *   spring: true,
 *   friction: 0.9,
 *   hoverLift: true
 * })
 *
 * // Gravity simulation
 * motion(".particle", {
 *   gravity: 980,
 *   restitution: 0.6,
 *   drag: 0.02
 * })
 * ```
 */
export function motion(
    target: string | HTMLElement | NodeList | HTMLElement[],
    config: MotionConfig = {}
): MotionEntity[] {
    return getEngine().motion(target, config);
}

/**
 * timeline() — Staggered motion sequencer.
 *
 * Chains multiple motion() calls with automatic staggering.
 *
 * @example
 * ```typescript
 * timeline()
 *   .add(".hero", { hoverLift: true, spring: true })
 *   .add(".cards", { cursorMagnet: 400, stagger: 0.1 })
 *   .add(".nav", { parallax: 0.5 })
 * ```
 */
export function timeline(): NovaTimeline {
    return new NovaTimeline(getEngine());
}

/**
 * NovaTimeline
 *
 * Allows chaining multiple motion registrations with
 * optional stagger timing between sequential elements.
 */
export class NovaTimeline {
    private _engine: NovaMotionEngine;
    private _entities: MotionEntity[] = [];

    constructor(engine: NovaMotionEngine) {
        this._engine = engine;
    }

    /**
     * Add elements to the timeline with optional stagger.
     */
    add(
        target: string | HTMLElement | NodeList | HTMLElement[],
        config: MotionConfig & { stagger?: number } = {}
    ): this {
        const { stagger = 0, ...motionConfig } = config;

        const elements = this._resolveTarget(target);

        elements.forEach((el, i) => {
            if (stagger > 0) {
                setTimeout(() => {
                    const entity = this._engine.motion(el, motionConfig)[0];
                    if (entity) this._entities.push(entity);
                }, i * stagger * 1000);
            } else {
                const entity = this._engine.motion(el, motionConfig)[0];
                if (entity) this._entities.push(entity);
            }
        });

        return this;
    }

    /** Get all entities registered through this timeline */
    getEntities(): MotionEntity[] {
        return this._entities;
    }

    private _resolveTarget(target: string | HTMLElement | NodeList | HTMLElement[]): HTMLElement[] {
        if (typeof target === 'string') {
            return Array.from(document.querySelectorAll<HTMLElement>(target));
        }
        if (target instanceof HTMLElement) return [target];
        if (target instanceof NodeList) return Array.from(target) as HTMLElement[];
        return target;
    }
}

/**
 * destroy() — Clean up the global engine.
 * Called on page teardown.
 */
export function destroy(): void {
    if (_globalEngine) {
        _globalEngine.stop();
        _globalEngine = null;
    }
}
