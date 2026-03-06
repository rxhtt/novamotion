import { Vec2 } from './Vec2';
import type { Constraint, PhysicsBody } from './types';

/**
 * Distance Constraint
 *
 * Maintains a fixed distance between two physics bodies.
 * Used for chains, ropes, and rigid connections.
 */
export class DistanceConstraint implements Constraint {
    name = 'distance';
    enabled = true;

    bodyAId: string;
    bodyBId: string;
    restLength: number;
    stiffness: number;

    constructor(bodyAId: string, bodyBId: string, restLength: number, stiffness = 0.5) {
        this.bodyAId = bodyAId;
        this.bodyBId = bodyBId;
        this.restLength = restLength;
        this.stiffness = stiffness;
    }

    solve(bodies: Map<string, PhysicsBody>, _dt: number): void {
        const bodyA = bodies.get(this.bodyAId);
        const bodyB = bodies.get(this.bodyBId);

        if (!bodyA || !bodyB) return;

        const delta = bodyB.position.sub(bodyA.position);
        const distance = delta.magnitude();

        if (distance === 0) return;

        const difference = (distance - this.restLength) / distance;
        const correction = delta.scale(difference * this.stiffness);

        const totalInvMass = bodyA.inverseMass + bodyB.inverseMass;
        if (totalInvMass === 0) return;

        if (!bodyA.isStatic) {
            bodyA.position.addSelf(
                correction.scale(bodyA.inverseMass / totalInvMass)
            );
        }

        if (!bodyB.isStatic) {
            bodyB.position.subSelf(
                correction.scale(bodyB.inverseMass / totalInvMass)
            );
        }
    }
}

/**
 * Anchor Constraint
 *
 * Pins a body to a fixed world position.
 * Static bodies can be used instead, but this allows
 * softer, spring-like anchoring.
 */
export class AnchorConstraint implements Constraint {
    name = 'anchor';
    enabled = true;

    bodyId: string;
    anchor: Vec2;
    stiffness: number;

    constructor(bodyId: string, anchor: Vec2, stiffness = 1.0) {
        this.bodyId = bodyId;
        this.anchor = anchor;
        this.stiffness = stiffness;
    }

    solve(bodies: Map<string, PhysicsBody>, _dt: number): void {
        const body = bodies.get(this.bodyId);
        if (!body || body.isStatic) return;

        const delta = this.anchor.sub(body.position);
        body.position.addSelf(delta.scale(this.stiffness));

        // Dampen velocity towards anchor
        body.velocity.scaleSelf(1 - this.stiffness * 0.5);
    }
}

/**
 * Bounds Constraint
 *
 * Keeps a body within a rectangular boundary.
 * Applies elastic bounce when hitting boundaries.
 */
export class BoundsConstraint implements Constraint {
    name = 'bounds';
    enabled = true;

    bodyId: string;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    /** Energy retained after bounce (0-1) */
    restitution: number;

    constructor(
        bodyId: string,
        minX: number,
        minY: number,
        maxX: number,
        maxY: number,
        restitution = 0.5
    ) {
        this.bodyId = bodyId;
        this.minX = minX;
        this.minY = minY;
        this.maxX = maxX;
        this.maxY = maxY;
        this.restitution = restitution;
    }

    solve(bodies: Map<string, PhysicsBody>, _dt: number): void {
        const body = bodies.get(this.bodyId);
        if (!body || body.isStatic) return;

        const hw = body.bounds.width / 2;
        const hh = body.bounds.height / 2;

        if (body.position.x - hw < this.minX) {
            body.position.x = this.minX + hw;
            body.velocity.x = Math.abs(body.velocity.x) * this.restitution;
        }

        if (body.position.x + hw > this.maxX) {
            body.position.x = this.maxX - hw;
            body.velocity.x = -Math.abs(body.velocity.x) * this.restitution;
        }

        if (body.position.y - hh < this.minY) {
            body.position.y = this.minY + hh;
            body.velocity.y = Math.abs(body.velocity.y) * this.restitution;
        }

        if (body.position.y + hh > this.maxY) {
            body.position.y = this.maxY - hh;
            body.velocity.y = -Math.abs(body.velocity.y) * this.restitution;
        }
    }
}
