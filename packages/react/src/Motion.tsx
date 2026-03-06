import React, { useRef, useEffect, forwardRef, ElementType } from 'react';
import { getEngine } from '@novamotion/core';
import type { MotionConfig } from '@novamotion/core';

/**
 * Props for the Motion component.
 * Extends all HTML element props with motion configuration.
 */
export type MotionComponentProps<T extends ElementType = 'div'> = {
    as?: T;
    gravity?: number;
    friction?: number;
    spring?: boolean | { stiffness?: number; damping?: number };
    cursorMagnet?: boolean | number;
    hoverLift?: boolean | number;
    hoverScale?: number;
    tilt?: boolean | { maxTilt?: number; perspective?: number };
    parallax?: number;
    mass?: number;
    drag?: number;
    onMotionUpdate?: (entity: import('@novamotion/core').MotionEntity, dt: number) => void;
    children?: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
    [key: string]: unknown;
};

/**
 * createMotionComponent
 *
 * Factory that creates a Motion-enhanced version of any HTML element.
 */
function createMotionComponent<T extends keyof JSX.IntrinsicElements>(tag: T) {
    const MotionComponent = forwardRef<HTMLElement, MotionComponentProps>(
        (
            {
                gravity,
                friction,
                spring,
                cursorMagnet,
                hoverLift,
                hoverScale,
                tilt,
                parallax,
                mass,
                drag,
                onMotionUpdate,
                children,
                ...rest
            },
            externalRef
        ) => {
            const internalRef = useRef<HTMLElement>(null);

            useEffect(() => {
                const element = internalRef.current;
                if (!element) return;

                const config: MotionConfig = {
                    gravity,
                    friction,
                    spring: spring === true ? true : typeof spring === 'object' ? spring : undefined,
                    cursorMagnet,
                    hoverLift,
                    hoverScale,
                    tilt,
                    parallax,
                    mass,
                    drag,
                    onUpdate: onMotionUpdate,
                };

                // Remove undefined keys
                Object.keys(config).forEach((k) => {
                    if (config[k as keyof MotionConfig] === undefined) {
                        delete config[k as keyof MotionConfig];
                    }
                });

                const engine = getEngine();
                engine.motion(element, config);

                return () => {
                    engine.unregister(element);
                };
            }, []);

            return React.createElement(
                tag,
                {
                    ref: (node: HTMLElement | null) => {
                        (internalRef as React.MutableRefObject<HTMLElement | null>).current = node;
                        if (typeof externalRef === 'function') externalRef(node);
                        else if (externalRef) (externalRef as React.MutableRefObject<HTMLElement | null>).current = node;
                    },
                    ...rest,
                },
                children
            );
        }
    );

    MotionComponent.displayName = `Motion.${String(tag)}`;
    return MotionComponent;
}

/**
 * Motion
 *
 * Namespace of physics-enhanced React components.
 * Mirrors the standard HTML element set.
 *
 * @example
 * ```tsx
 * <Motion.div
 *   cursorMagnet={400}
 *   spring={{ stiffness: 200, damping: 25 }}
 *   hoverLift={20}
 *   tilt={true}
 *   className="my-card"
 * >
 *   Card Content
 * </Motion.div>
 * ```
 */
export const Motion = {
    div: createMotionComponent('div'),
    span: createMotionComponent('span'),
    section: createMotionComponent('section'),
    article: createMotionComponent('article'),
    header: createMotionComponent('header'),
    footer: createMotionComponent('footer'),
    nav: createMotionComponent('nav'),
    main: createMotionComponent('main'),
    aside: createMotionComponent('aside'),
    button: createMotionComponent('button'),
    a: createMotionComponent('a'),
    img: createMotionComponent('img'),
    p: createMotionComponent('p'),
    h1: createMotionComponent('h1'),
    h2: createMotionComponent('h2'),
    h3: createMotionComponent('h3'),
    ul: createMotionComponent('ul'),
    li: createMotionComponent('li'),
} as const;
