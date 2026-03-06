/**
 * @novamotion/physics — Fields module index
 *
 * Physics fields are spatial regions that apply forces to every body inside them.
 * They are the paradigm-defining feature of NovaMotion:
 *
 *   Traditional: animate each element individually
 *   NovaMotion:  define a physics environment — elements respond naturally
 */

export { PhysicsField } from './PhysicsField';
export {
    MagneticField,
    GravityField,
    RepulsionField,
    VortexField,
    FlowField,
    WindField,
    SpringAnchorField,
} from './fields';
export {
    BlackHoleField,
    ShockwaveField,
} from './special';
