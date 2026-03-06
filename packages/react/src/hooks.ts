import { useEffect, useRef } from 'react';
import { getEngine } from '@novamotion/core';
import type { MotionConfig, MotionEntity } from '@novamotion/core';

/**
 * useMotion hook
 *
 * Attaches NovaMotion physics to a React element ref.
 *
 * @example
 * ```tsx
 * function Card() {
 *   const ref = useMotion({
 *     spring: true,
 *     cursorMagnet: 400,
 *     hoverLift: true,
 *     tilt: true
 *   });
 *   return <div ref={ref} className="card">Hello</div>;
 * }
 * ```
 */
export function useMotion<T extends HTMLElement = HTMLElement>(
    config: MotionConfig = {}
): React.RefObject<T> {
    const ref = useRef<T>(null);
    const configRef = useRef(config);

    useEffect(() => {
        if (!ref.current) return;

        const engine = getEngine();
        const [entity] = engine.motion(ref.current, configRef.current);

        return () => {
            if (ref.current) {
                engine.unregister(ref.current);
            }
        };
    }, []);

    return ref;
}

/**
 * useParallax hook
 *
 * Creates a scroll-driven parallax effect.
 *
 * @param depth - Parallax depth (-1 to 1)
 */
export function useParallax<T extends HTMLElement = HTMLElement>(
    depth: number
): React.RefObject<T> {
    return useMotion<T>({ parallax: depth });
}

/**
 * useMagnet hook
 *
 * Creates a cursor-magnetic element.
 *
 * @param strength - Attraction strength
 */
export function useMagnet<T extends HTMLElement = HTMLElement>(
    strength = 400
): React.RefObject<T> {
    return useMotion<T>({
        cursorMagnet: strength,
        spring: { stiffness: 200, damping: 25 },
        hoverLift: true,
    });
}

/**
 * useSpring hook
 *
 * Creates a spring-return element.
 */
export function useSpring<T extends HTMLElement = HTMLElement>(
    config?: Partial<{ stiffness: number; damping: number }>
): React.RefObject<T> {
    return useMotion<T>({
        spring: { stiffness: 180, damping: 22, ...config },
    });
}
