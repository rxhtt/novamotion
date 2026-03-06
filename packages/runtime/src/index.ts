/**
 * @novamotion/runtime
 *
 * The orchestration layer for NovaMotion.
 *
 * Wires together:
 *   @novamotion/physics  ← physics simulation
 *   @novamotion/core     ← entities, interaction, plugins
 *   @novamotion/renderer ← DOM/CSS/WebGL writes
 *
 * Through the NovaScheduler pipeline:
 *   Input → Physics → PostPhysics → Render → AfterRender
 *
 * This is the package that `novamotion` (the root package) will
 * re-export as its public API.
 */

export { NovaRuntime, getRuntime, destroyRuntime } from './NovaRuntime';
export { NovaScheduler } from './NovaScheduler';
export { PluginLoader } from './PluginLoader';
export type { RuntimeConfig } from './NovaRuntime';
