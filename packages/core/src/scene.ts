/**
 * @novamotion/core — Scene API (Motion Graph)
 *
 * The Motion Graph is NovaMotion's paradigm shift:
 * Instead of writing animations, you define a physical scene.
 * Elements become nodes. Forces become edges. Motion emerges.
 *
 * This is Phase 2 of the NovaMotion roadmap.
 *
 * @example
 * ```typescript
 * import { scene } from 'novamotion'
 *
 * const s = scene()
 *   .add('.card', { mass: 1.2, spring: true })
 *   .attract('.card', '#cursor', { strength: 400, radius: 200 })
 *   .repel('.badge', '#cursor', { strength: 600, radius: 100 })
 *   .floor(window.innerHeight - 40, { restitution: 0.5 })
 *   .on('collision', (a, b) => console.log(`${a.id} hit ${b.id}`))
 *
 * s.start()
 * ```
 */

import { NovaMotionEngine } from './NovaMotionEngine';
import { getEngine } from './api';
import type { MotionConfig, MotionEntity } from './types';
import {
    Vec2,
    MagnetForce,
    RepulsionForce,
    AttractionFieldForce,
    OrbitForce,
    SurfaceForce,
    TurbulenceFieldForce,
    LayoutEntranceForce,
    GravityForce,
    SpringForce,
    DragForce,
} from '@novamotion/physics';

// ─────────────────────────────────────────────────────────────────────────────
// Scene Event Types
// ─────────────────────────────────────────────────────────────────────────────

export type SceneEventMap = {
    /** Fired when a body settles (velocity below threshold) */
    settle: [entity: MotionEntity];
    /** Fired when two bodies overlap (AABB check) */
    collision: [entityA: MotionEntity, entityB: MotionEntity];
    /** Fired every frame with scene stats */
    tick: [dt: number, bodyCount: number];
    /** Fired when the scene starts */
    start: [];
    /** Fired when the scene stops */
    stop: [];
};

type SceneEventCallback<K extends keyof SceneEventMap> = (...args: SceneEventMap[K]) => void;

// ─────────────────────────────────────────────────────────────────────────────
// Motion Node — one element + all its forces
// ─────────────────────────────────────────────────────────────────────────────

export interface MotionNode {
    /** The DOM element */
    element: HTMLElement;
    /** The entity registered with the physics engine */
    entity: MotionEntity;
    /** Friendly label (auto-derived from selector or element id) */
    label: string;
    /** Forces attached to this specific node (beyond global forces) */
    localForces: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// NovaScene — The Motion Graph
// ─────────────────────────────────────────────────────────────────────────────

export class NovaScene {
    private _engine: NovaMotionEngine;
    private _nodes: Map<string, MotionNode> = new Map();
    private _listeners: Map<string, Set<Function>> = new Map();
    private _running = false;
    private _forceRegistry: Map<string, { force: any; targetIds: string[] }> = new Map();

    constructor(engine?: NovaMotionEngine) {
        this._engine = engine ?? getEngine();
    }

    // ─── Node Registration ───────────────────────────────────────────────────

    /**
     * Add elements to the scene as physics nodes.
     *
     * @param target  CSS selector, element, or NodeList
     * @param config  MotionConfig (mass, spring, friction, enter, etc.)
     * @param label   Optional human-readable label for devtools
     */
    add(
        target: string | HTMLElement | NodeList | HTMLElement[],
        config: MotionConfig & {
            /** Layout entrance physics — replaces fade-in */
            enter?: {
                type: 'fall' | 'rise' | 'zoom' | 'spin' | 'drift';
                displacement?: number;
                stiffness?: number;
                damping?: number;
                delay?: number;
            };
            /** Turbulence "floating" effect */
            turbulence?: number | { intensity: number; scale?: number };
            /** Orbital motion around a point */
            orbit?: {
                center: Vec2 | string;
                radius: number;
                speed?: number;
            };
            /** Stagger delay between sequential elements (seconds) */
            stagger?: number;
        } = {},
        label?: string
    ): this {
        const { enter, turbulence, orbit, stagger = 0, ...motionConfig } = config;
        const elements = this._resolveTarget(target);

        elements.forEach((el, i) => {
            const registerEl = () => {
                const entities = this._engine.motion(el, motionConfig);
                const entity = entities[0];
                if (!entity) return;

                const nodeLabel = label ?? el.id ?? el.className?.split(' ')[0] ?? `node-${i}`;
                const nodeId = `${nodeLabel}-${i}`;

                const node: MotionNode = {
                    element: el,
                    entity,
                    label: nodeId,
                    localForces: [],
                };

                this._nodes.set(nodeId, node);

                // Apply layout entrance physics
                if (enter) {
                    const { type = 'fall', displacement = 300, stiffness = 100, damping = 12 } = enter;
                    const entranceForce = new LayoutEntranceForce(type, displacement, stiffness, damping);
                    // Fire immediately to displace the body
                    if (entity.body) {
                        entranceForce.fire(entity.body);
                    }
                    this._engine.addGlobalForce(entranceForce);
                    node.localForces.push(entranceForce.name + '-' + nodeId);
                }

                // Apply turbulence
                if (turbulence !== undefined) {
                    const intensity = typeof turbulence === 'number' ? turbulence * 100 : turbulence.intensity;
                    const scale = typeof turbulence === 'object' ? turbulence.scale : 0.004;
                    const tf = new TurbulenceFieldForce(intensity, scale);
                    this._engine.addGlobalForce(tf);
                    node.localForces.push('turbulence-' + nodeId);
                }

                // Apply orbital motion
                if (orbit) {
                    let center: Vec2;
                    if (typeof orbit.center === 'string') {
                        const el = document.querySelector(orbit.center);
                        const rect = el?.getBoundingClientRect();
                        center = rect ? new Vec2(rect.left + rect.width / 2, rect.top + rect.height / 2) : new Vec2(0, 0);
                    } else {
                        center = orbit.center;
                    }
                    const orbitF = new OrbitForce(center, orbit.radius, orbit.speed ?? 1.0);
                    this._engine.addGlobalForce(orbitF);
                    node.localForces.push('orbit-' + nodeId);
                }
            };

            if (stagger > 0) {
                setTimeout(registerEl, i * stagger * 1000);
            } else {
                registerEl();
            }
        });

        return this;
    }

    // ─── Force Relationships ─────────────────────────────────────────────────

    /**
     * Make elements ATTRACT toward a target (cursor, element, or point).
     *
     * @example
     * scene.attract('.card', '#cursor', { strength: 400, radius: 200 })
     */
    attract(
        source: string | HTMLElement | HTMLElement[],
        target: string | HTMLElement | Vec2,
        options: { strength?: number; radius?: number; falloff?: 'linear' | 'quadratic' | 'inverse' } = {}
    ): this {
        const { strength = 500, radius = 250, falloff = 'quadratic' } = options;
        const targetPos = this._resolvePosition(target);
        const magnet = new MagnetForce(targetPos, strength, radius, falloff);

        const forceId = `attract-${Date.now()}`;
        this._forceRegistry.set(forceId, { force: magnet, targetIds: [] });
        this._engine.addGlobalForce(magnet);

        // If target is a cursor, update the force position each frame
        if (target === '#cursor' || target === 'cursor') {
            this._trackCursorForForce(magnet);
        }

        return this;
    }

    /**
     * Make elements REPEL away from a target.
     *
     * @example
     * scene.repel('.pill', '#cursor', { strength: 600, radius: 120 })
     */
    repel(
        source: string | HTMLElement | HTMLElement[],
        target: string | HTMLElement | Vec2,
        options: { strength?: number; radius?: number; falloff?: 'linear' | 'quadratic' | 'inverse' } = {}
    ): this {
        const { strength = 700, radius = 150, falloff = 'quadratic' } = options;
        const targetPos = this._resolvePosition(target);
        const repulsion = new RepulsionForce(targetPos, strength, radius, falloff);

        const forceId = `repel-${Date.now()}`;
        this._forceRegistry.set(forceId, { force: repulsion, targetIds: [] });
        this._engine.addGlobalForce(repulsion);

        if (target === '#cursor' || target === 'cursor') {
            this._trackCursorForForce(repulsion);
        }

        return this;
    }

    /**
     * Add a gravity well at any point in the scene.
     *
     * @example
     * scene.well(new Vec2(400, 300), { strength: 200 })
     */
    well(center: Vec2 | string, options: { strength?: number; radius?: number } = {}): this {
        const { strength = 200, radius = Infinity } = options;
        const pos = this._resolvePosition(center);
        const field = new AttractionFieldForce(pos, strength, radius);
        this._engine.addGlobalForce(field);
        return this;
    }

    /**
     * Add a floor/wall boundary. Elements physically bounce off it.
     *
     * @example
     * scene.floor(window.innerHeight - 60, { restitution: 0.5 })
     */
    floor(y?: number, options: { restitution?: number; friction?: number } = {}): this {
        const { restitution = 0.4, friction = 0.85 } = options;
        const pos = y ?? (typeof window !== 'undefined' ? window.innerHeight : 600);
        this._engine.addGlobalForce(new SurfaceForce('bottom', pos, restitution, friction));
        return this;
    }

    /**
     * Add ceiling, left wall, or right wall.
     */
    wall(
        edge: 'top' | 'left' | 'right',
        position?: number,
        options: { restitution?: number } = {}
    ): this {
        const { restitution = 0.3 } = options;
        const pos = position ?? (edge === 'right' ? window.innerWidth : 0);
        this._engine.addGlobalForce(new SurfaceForce(edge, pos, restitution));
        return this;
    }

    /**
     * Add global gravity to the scene (downward by default).
     *
     * @example
     * scene.gravity(980)          // Earth
     * scene.gravity(163)          // Moon
     * scene.gravity(-400)         // Anti-gravity
     */
    gravity(strength = 980): this {
        this._engine.addGlobalForce(new GravityForce(strength));
        return this;
    }

    /**
     * Add global drag (air resistance) to all bodies.
     *
     * @example
     * scene.drag(0.06)
     */
    drag(coefficient = 0.05): this {
        this._engine.addGlobalForce(new DragForce(coefficient));
        return this;
    }

    // ─── Event System ────────────────────────────────────────────────────────

    /**
     * Subscribe to scene events.
     *
     * @example
     * scene.on('settle', (entity) => console.log(entity.label, 'settled'))
     * scene.on('collision', (a, b) => highlight(a.element, b.element))
     * scene.on('tick', (dt, count) => updateHUD(dt, count))
     */
    on<K extends keyof SceneEventMap>(event: K, callback: SceneEventCallback<K>): this {
        if (!this._listeners.has(event)) {
            this._listeners.set(event, new Set());
        }
        this._listeners.get(event)!.add(callback);
        return this;
    }

    /**
     * Remove an event listener.
     */
    off<K extends keyof SceneEventMap>(event: K, callback: SceneEventCallback<K>): this {
        this._listeners.get(event)?.delete(callback);
        return this;
    }

    private _emit<K extends keyof SceneEventMap>(event: K, ...args: SceneEventMap[K]): void {
        this._listeners.get(event)?.forEach(cb => (cb as Function)(...args));
    }

    // ─── Lifecycle ───────────────────────────────────────────────────────────

    /**
     * Start the scene simulation.
     */
    start(): this {
        if (!this._running) {
            this._running = true;
            this._engine.start();
            this._emit('start');
        }
        return this;
    }

    /**
     * Pause the scene.
     */
    pause(): this {
        this._engine.stop();
        this._running = false;
        return this;
    }

    /**
     * Stop and destroy the scene, freeing all resources.
     */
    destroy(): void {
        this._engine.stop();
        this._nodes.clear();
        this._listeners.clear();
        this._forceRegistry.clear();
        this._running = false;
        this._emit('stop');
    }

    /**
     * Get all nodes in this scene.
     */
    getNodes(): MotionNode[] {
        return Array.from(this._nodes.values());
    }

    /**
     * Get a specific node by label.
     */
    getNode(label: string): MotionNode | undefined {
        return this._nodes.get(label);
    }

    // ─── Utilities ───────────────────────────────────────────────────────────

    private _resolveTarget(target: string | HTMLElement | NodeList | HTMLElement[]): HTMLElement[] {
        if (typeof target === 'string') {
            return Array.from(document.querySelectorAll<HTMLElement>(target));
        }
        if (target instanceof HTMLElement) return [target];
        if (target instanceof NodeList) return Array.from(target) as HTMLElement[];
        return target;
    }

    private _resolvePosition(target: string | HTMLElement | Vec2): Vec2 {
        if (target instanceof Vec2) return target;
        if (typeof target === 'string') {
            if (target === '#cursor' || target === 'cursor') return new Vec2(0, 0);
            const el = document.querySelector<HTMLElement>(target);
            if (el) {
                const rect = el.getBoundingClientRect();
                return new Vec2(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }
            return new Vec2(0, 0);
        }
        const rect = target.getBoundingClientRect();
        return new Vec2(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    private _trackCursorForForce(force: MagnetForce | RepulsionForce): void {
        if (typeof window === 'undefined') return;
        window.addEventListener('mousemove', (e: MouseEvent) => {
            force.target.x = e.clientX;
            force.target.y = e.clientY;
        }, { passive: true });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// scene() — Factory function (the primary API)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a new physics scene (Motion Graph).
 *
 * A scene is a self-contained universe of elements, forces, and interactions.
 * Chain methods to build the physical simulation declaratively.
 *
 * @example
 * ```typescript
 * import { scene } from 'novamotion'
 *
 * scene()
 *   .add('.hero', { mass: 2, enter: { type: 'fall' }, stagger: 0.08 })
 *   .add('.card', { mass: 1.2, spring: true, cursorMagnet: true })
 *   .attract('.card', '#cursor', { strength: 300 })
 *   .floor()
 *   .on('settle', (e) => e.element.classList.add('settled'))
 *   .start()
 * ```
 */
export function scene(engine?: NovaMotionEngine): NovaScene {
    return new NovaScene(engine ?? getEngine());
}
