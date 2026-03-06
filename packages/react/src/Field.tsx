/**
 * @novamotion/react — Field Component
 *
 * The `<Field>` component is NovaMotion's paradigm-defining React API.
 *
 * Instead of animating each element individually, you define a physics
 * environment. All React children inside the field respond automatically.
 *
 * This is the difference between:
 *   Traditional: animate each card on hover
 *   NovaMotion:  define a magnetic field — every card reacts to cursor
 *
 * @example
 * ```tsx
 * // Cursor magnetism — every child feels the pull
 * <Field type="magnet" target="cursor" strength={500} radius={250}>
 *   <Card /> <Card /> <Card />
 * </Field>
 *
 * // Gravity zone — children fall and settle
 * <Field type="gravity" strength={600}>
 *   <motion.div /> <motion.div />
 * </Field>
 *
 * // Spring environment — children bounce back when disturbed
 * <Field type="spring" stiffness={200} damping={18}>
 *   {items.map(i => <Item key={i.id} />)}
 * </Field>
 *
 * // Cursor repulsion — children flee from cursor
 * <Field type="repulsion" target="cursor" strength={700} radius={160}>
 *   <Particles />
 * </Field>
 *
 * // Combine any motion.div with any field
 * <Field type="magnet" target="cursor">
 *   <Motion.div spring mass={1.2}>Product Card</Motion.div>
 *   <Motion.div spring mass={0.8}>Another Card</Motion.div>
 * </Field>
 * ```
 */

import React, { useRef, useEffect, useCallback, type ReactNode } from 'react';
import { getEngine } from '@novamotion/core';
import {
    Vec2,
    MagneticField,
    GravityField,
    RepulsionField,
    VortexField,
    FlowField,
    WindField,
    SpringAnchorField,
} from '@novamotion/physics';
import type { PhysicsField } from '@novamotion/physics';

// ─────────────────────────────────────────────────────────────────────────────
// Field Props — the developer-facing API
// ─────────────────────────────────────────────────────────────────────────────

export type FieldType =
    | 'magnet'
    | 'gravity'
    | 'repulsion'
    | 'vortex'
    | 'flow'
    | 'wind'
    | 'spring';

/** Where to center cursor-tracking fields */
export type FieldTarget = 'cursor' | 'center' | { x: number; y: number } | string;

export interface FieldProps {
    /** The type of physics field to create */
    type: FieldType;

    /** Where to center the field. 'cursor' tracks mouse position. */
    target?: FieldTarget;

    /** Field strength (force magnitude per second squared) */
    strength?: number;

    /** Effective radius in pixels. Infinity = unbounded. */
    radius?: number;

    /**
     * Force falloff curve within the radius.
     * @default 'quadratic'
     */
    falloff?: 'linear' | 'quadratic' | 'inverse' | 'smooth';

    // ── Gravity / Wind direction ─────────────
    /** Gravity/wind direction angle in radians (0 = right, Math.PI/2 = down) */
    angle?: number;

    // ── Spring settings ──────────────────────
    /** Spring stiffness (for type="spring") */
    stiffness?: number;
    /** Spring damping (for type="spring") */
    damping?: number;

    // ── Wind turbulence ──────────────────────
    /** Turbulence intensity 0-1 (for type="wind") */
    turbulence?: number;

    // ── Flow pattern ────────────────────────
    /** Flow field preset (for type="flow") */
    flowPattern?: 'noise' | 'radial' | 'sink' | 'custom';

    // ── Debug ────────────────────────────────
    /** Show field boundary in devtools overlay */
    debug?: boolean;

    children?: ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

// ─────────────────────────────────────────────────────────────────────────────
// Field factory — creates the right PhysicsField from props
// ─────────────────────────────────────────────────────────────────────────────

function createField(type: FieldType, pos: Vec2, props: FieldProps): PhysicsField {
    const { strength, radius = 300, falloff = 'quadratic', angle } = props;

    switch (type) {
        case 'magnet':
            return new MagneticField(pos, radius, strength ?? 500, falloff);

        case 'gravity': {
            const dir = angle !== undefined
                ? new Vec2(Math.sin(angle), Math.cos(angle))
                : new Vec2(0, 1);
            return new GravityField(pos, radius, strength ?? 980, dir);
        }

        case 'repulsion':
            return new RepulsionField(pos, radius, strength ?? 700, falloff);

        case 'vortex':
            return new VortexField(pos, radius, strength ?? 300);

        case 'flow':
            if (props.flowPattern === 'radial') return FlowField.radial(pos, radius, strength ?? 200);
            if (props.flowPattern === 'sink') return FlowField.sink(pos, radius, strength ?? 200);
            return FlowField.noise(pos, radius, strength ?? 150);

        case 'wind': {
            const windDir = angle !== undefined
                ? new Vec2(Math.cos(angle), Math.sin(angle))
                : new Vec2(1, 0);
            return new WindField(pos, radius, strength ?? 120, windDir, props.turbulence ?? 0.2);
        }

        case 'spring':
            return new SpringAnchorField(pos, radius, 1, {
                stiffness: props.stiffness ?? 180,
                damping: props.damping ?? 16,
            });

        default:
            return new MagneticField(pos, radius, strength ?? 500, falloff);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// useFieldPosition — resolves cursor/element/fixed position
// ─────────────────────────────────────────────────────────────────────────────

function resolveTarget(target: FieldTarget | undefined, containerRef: React.RefObject<HTMLElement>): Vec2 {
    if (!target || target === 'center') {
        const el = containerRef.current;
        if (el) {
            const r = el.getBoundingClientRect();
            return new Vec2(r.left + r.width / 2, r.top + r.height / 2);
        }
        return new Vec2(window.innerWidth / 2, window.innerHeight / 2);
    }
    if (target === 'cursor') return new Vec2(0, 0); // updated by mousemove
    if (typeof target === 'object' && 'x' in target) return new Vec2(target.x, target.y);
    if (typeof target === 'string') {
        const el = document.querySelector<HTMLElement>(target);
        if (el) {
            const r = el.getBoundingClientRect();
            return new Vec2(r.left + r.width / 2, r.top + r.height / 2);
        }
    }
    return new Vec2(0, 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Field Component
// ─────────────────────────────────────────────────────────────────────────────

/**
 * `<Field>` — Physics environment for React children.
 *
 * The Field component is the highest-level NovaMotion abstraction.
 * Wrap any children in a Field to create a shared physics environment.
 * No per-element configuration needed — the field handles everything.
 *
 * **This is the category-creation moment for NovaMotion.**
 *
 * @example
 * ```tsx
 * <Field type="magnet" target="cursor" strength={500}>
 *   <ProjectCard />
 *   <ProjectCard />
 *   <ProjectCard />
 * </Field>
 * ```
 */
export function Field({
    type,
    target = 'cursor',
    children,
    className,
    style,
    ...fieldProps
}: FieldProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const fieldRef = useRef<PhysicsField | null>(null);
    const engine = getEngine();

    // Create and register the field
    useEffect(() => {
        const pos = resolveTarget(target, containerRef as React.RefObject<HTMLElement>);
        const field = createField(type, pos, { type, target, ...fieldProps });
        fieldRef.current = field;
        engine.addField(field);

        // Track cursor if target is 'cursor'
        let mouseMoveHandler: ((e: MouseEvent) => void) | null = null;
        if (target === 'cursor') {
            mouseMoveHandler = (e: MouseEvent) => {
                field.moveTo(e.clientX, e.clientY);
            };
            window.addEventListener('mousemove', mouseMoveHandler, { passive: true });
        }

        return () => {
            engine.removeField(field.id);
            fieldRef.current = null;
            if (mouseMoveHandler) {
                window.removeEventListener('mousemove', mouseMoveHandler);
            }
        };
    }, [type, target]);

    // Update field strength/radius if props change
    useEffect(() => {
        if (fieldRef.current) {
            if (fieldProps.strength !== undefined) fieldRef.current.strength = fieldProps.strength;
            if (fieldProps.radius !== undefined) fieldRef.current.radius = fieldProps.radius;
        }
    }, [fieldProps.strength, fieldProps.radius]);

    return (
        <div
            ref={containerRef}
            className={className}
            style={{ position: 'relative', ...style }}
            data-nova-field={type}
        >
            {children}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// useField hook — programmatic field control
// ─────────────────────────────────────────────────────────────────────────────

/**
 * `useField` — Programmatic access to a physics field.
 *
 * Returns a ref to the created field and control functions.
 *
 * @example
 * ```tsx
 * const { fieldRef, pause, resume, setStrength } = useField('magnet', {
 *   target: 'cursor',
 *   strength: 500,
 *   radius: 250,
 * })
 * ```
 */
export function useField(type: FieldType, options: Omit<FieldProps, 'type' | 'children'> = {}) {
    const fieldRef = useRef<PhysicsField | null>(null);
    const engine = getEngine();

    useEffect(() => {
        const containerRef = { current: document.body } as unknown as React.RefObject<HTMLElement>;
        const pos = resolveTarget(options.target, containerRef);
        const field = createField(type, pos, { type, children: null, ...options } as FieldProps);
        fieldRef.current = field;
        engine.addField(field);

        let handler: ((e: MouseEvent) => void) | null = null;
        if (options.target === 'cursor') {
            handler = (e: MouseEvent) => field.moveTo(e.clientX, e.clientY);
            window.addEventListener('mousemove', handler, { passive: true });
        }

        return () => {
            engine.removeField(field.id);
            if (handler) window.removeEventListener('mousemove', handler);
        };
    }, [type]);

    const pause = useCallback(() => { if (fieldRef.current) fieldRef.current.enabled = false; }, []);
    const resume = useCallback(() => { if (fieldRef.current) fieldRef.current.enabled = true; }, []);
    const setStrength = useCallback((s: number) => { if (fieldRef.current) fieldRef.current.strength = s; }, []);
    const setRadius = useCallback((r: number) => { if (fieldRef.current) fieldRef.current.radius = r; }, []);
    const moveTo = useCallback((x: number, y: number) => { fieldRef.current?.moveTo(x, y); }, []);

    return { fieldRef, pause, resume, setStrength, setRadius, moveTo };
}
