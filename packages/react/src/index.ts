/**
 * @novamotion/react
 *
 * React integration for NovaMotion.
 * Provides declarative Motion components, Field environments, and hooks.
 */

export { Motion } from './Motion';
export { useMotion, useParallax, useMagnet, useSpring } from './hooks';
export type { MotionComponentProps } from './Motion';

// Phase 3 — Field System (the paradigm feature)
export { Field, useField } from './Field';
export type { FieldProps, FieldType, FieldTarget } from './Field';
