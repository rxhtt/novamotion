/**
 * @novamotion/core
 *
 * The core engine for NovaMotion.
 * Provides entity management, the RAF update loop, interaction system, and plugin support.
 */

// Main engine class
export { NovaMotionEngine } from './NovaMotionEngine';

// Interaction system
export { InteractionSystem } from './InteractionSystem';

// Public API functions
export { motion, timeline, getEngine, destroy, NovaTimeline } from './api';

// Motion Graph — Scene API (Phase 2)
export { scene, NovaScene } from './scene';
export type { MotionNode, SceneEventMap } from './scene';


// Types
export type {
    MotionEntity,
    MotionConfig,
    NovaPlugin,
    EngineConfig,
    EngineStats,
    RenderState,
} from './types';
