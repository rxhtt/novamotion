/**
 * Vec2 - High-performance 2D Vector implementation
 *
 * The fundamental primitive of the NovaMotion physics engine.
 * Every force, velocity, position, and acceleration is a Vec2.
 * Designed for zero-allocation hot-path operations.
 */
export class Vec2 {
    x: number;
    y: number;

    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    /** Create a Vec2 from an angle in radians */
    static fromAngle(angle: number, magnitude = 1): Vec2 {
        return new Vec2(Math.cos(angle) * magnitude, Math.sin(angle) * magnitude);
    }

    /** Zero vector */
    static zero(): Vec2 {
        return new Vec2(0, 0);
    }

    /** Returns a new Vec2 with the same values */
    clone(): Vec2 {
        return new Vec2(this.x, this.y);
    }

    /** Set values in-place (avoids allocation) */
    set(x: number, y: number): this {
        this.x = x;
        this.y = y;
        return this;
    }

    /** Copy from another Vec2 in-place */
    copy(v: Vec2): this {
        this.x = v.x;
        this.y = v.y;
        return this;
    }

    /** Add another vector, returns new Vec2 */
    add(v: Vec2): Vec2 {
        return new Vec2(this.x + v.x, this.y + v.y);
    }

    /** Add in-place */
    addSelf(v: Vec2): this {
        this.x += v.x;
        this.y += v.y;
        return this;
    }

    /** Subtract another vector, returns new Vec2 */
    sub(v: Vec2): Vec2 {
        return new Vec2(this.x - v.x, this.y - v.y);
    }

    /** Subtract in-place */
    subSelf(v: Vec2): this {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    }

    /** Multiply by scalar, returns new Vec2 */
    scale(s: number): Vec2 {
        return new Vec2(this.x * s, this.y * s);
    }

    /** Scale in-place */
    scaleSelf(s: number): this {
        this.x *= s;
        this.y *= s;
        return this;
    }

    /** Dot product */
    dot(v: Vec2): number {
        return this.x * v.x + this.y * v.y;
    }

    /** Cross product (z-component of 3D cross product) */
    cross(v: Vec2): number {
        return this.x * v.y - this.y * v.x;
    }

    /** Magnitude (length) of the vector */
    magnitude(): number {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    /** Squared magnitude (cheaper, avoids sqrt) */
    magnitudeSq(): number {
        return this.x * this.x + this.y * this.y;
    }

    /** Normalize to unit vector, returns new Vec2 */
    normalize(): Vec2 {
        const mag = this.magnitude();
        if (mag === 0) return Vec2.zero();
        return new Vec2(this.x / mag, this.y / mag);
    }

    /** Normalize in-place */
    normalizeSelf(): this {
        const mag = this.magnitude();
        if (mag > 0) {
            this.x /= mag;
            this.y /= mag;
        }
        return this;
    }

    /** Distance to another Vec2 */
    distanceTo(v: Vec2): number {
        return this.sub(v).magnitude();
    }

    /** Squared distance to another Vec2 */
    distanceSqTo(v: Vec2): number {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        return dx * dx + dy * dy;
    }

    /** Linear interpolation towards another Vec2 */
    lerp(v: Vec2, t: number): Vec2 {
        return new Vec2(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t);
    }

    /** Lerp in-place */
    lerpSelf(v: Vec2, t: number): this {
        this.x += (v.x - this.x) * t;
        this.y += (v.y - this.y) * t;
        return this;
    }

    /** Clamp magnitude to a maximum */
    clampMagnitude(max: number): Vec2 {
        const mag = this.magnitude();
        if (mag > max) {
            return this.normalize().scale(max);
        }
        return this.clone();
    }

    /** Reflect around a normal vector */
    reflect(normal: Vec2): Vec2 {
        const dot2 = this.dot(normal) * 2;
        return new Vec2(this.x - dot2 * normal.x, this.y - dot2 * normal.y);
    }

    /** Rotate by angle in radians */
    rotate(angle: number): Vec2 {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return new Vec2(this.x * cos - this.y * sin, this.x * sin + this.y * cos);
    }

    /** Get angle in radians */
    angle(): number {
        return Math.atan2(this.y, this.x);
    }

    /** Angle to another Vec2 in radians */
    angleTo(v: Vec2): number {
        return Math.atan2(v.y - this.y, v.x - this.x);
    }

    /** Perpendicular vector (rotated 90°) */
    perp(): Vec2 {
        return new Vec2(-this.y, this.x);
    }

    /** Check equality with epsilon tolerance */
    equals(v: Vec2, epsilon = 1e-6): boolean {
        return Math.abs(this.x - v.x) < epsilon && Math.abs(this.y - v.y) < epsilon;
    }

    /** Check if vector is approximately zero */
    isZero(epsilon = 1e-6): boolean {
        return Math.abs(this.x) < epsilon && Math.abs(this.y) < epsilon;
    }

    toString(): string {
        return `Vec2(${this.x.toFixed(3)}, ${this.y.toFixed(3)})`;
    }

    /** Serialize to plain object */
    toJSON(): { x: number; y: number } {
        return { x: this.x, y: this.y };
    }
}
