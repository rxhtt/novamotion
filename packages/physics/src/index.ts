/**
 * @novamotion/physics
 *
 * Physics engine for NovaMotion.
 * Provides vector math, force simulation, constraints, and the PhysicsWorld simulation container.
 */

// Core math
export { Vec2 } from './Vec2';

// Physics world
export { PhysicsWorld } from './PhysicsWorld';

// Forces
export {
    GravityForce,
    MagnetForce,
    SpringForce,
    WindForce,
    VortexForce,
    CursorFollowForce,
    // Phase 2 — Complete Force System
    RepulsionForce,
    AttractionFieldForce,
    OrbitForce,
    DragForce,
    SurfaceForce,
    TurbulenceFieldForce,
    LayoutEntranceForce,
} from './forces';

// Constraints
export { DistanceConstraint, AnchorConstraint, BoundsConstraint } from './constraints';

// Fields — Spatial physics environments (Phase 3 paradigm feature)
export { PhysicsField } from './fields/PhysicsField';
export {
    MagneticField,
    GravityField,
    RepulsionField,
    VortexField,
    FlowField,
    WindField,
    SpringAnchorField,
} from './fields/fields';
// Special fields — Phase 4 viral features
export { BlackHoleField, ShockwaveField } from './fields/special';
export type {
    PhysicsBody,
    Force,
    ForceContext,
    Constraint,
    SpringConfig,
    CollisionManifold,
    GravityForceConfig,
    MagnetForceConfig,
    WindForceConfig,
    VortexForceConfig,
    ForceConfig,
} from './types';
