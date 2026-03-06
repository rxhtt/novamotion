import type { MotionEntity } from './types';

/**
 * InteractionSystem
 *
 * Captures real-world user interactions and feeds them into
 * the physics simulation. This is the bridge between human input
 * and the virtual physics world.
 *
 * Tracks:
 * - Cursor position and velocity
 * - Scroll position and velocity
 * - Hover states per entity
 * - Touch and pointer events
 * - Device orientation (gyroscope)
 */
export class InteractionSystem {
    /** Current cursor position in window space */
    cursorX = 0;
    cursorY = 0;

    /** Cursor velocity (pixels/s) */
    cursorVX = 0;
    cursorVY = 0;

    /** Current scroll offset */
    scrollX = 0;
    scrollY = 0;

    /** Scroll velocity (pixels/s) */
    scrollVX = 0;
    scrollVY = 0;

    /** Device orientation (if available) */
    deviceTiltX = 0;
    deviceTiltY = 0;

    private _prevCursorX = 0;
    private _prevCursorY = 0;
    private _prevScrollX = 0;
    private _prevScrollY = 0;
    private _prevTime = 0;

    private _onMouseMove: (e: MouseEvent) => void;
    private _onTouchMove: (e: TouchEvent) => void;
    private _onScroll: () => void;
    private _onDeviceOrientation: (e: DeviceOrientationEvent) => void;

    /** Entities currently being hovered */
    private _hoveredEntities: Set<string> = new Set();

    /** Pointer is active (mouse button down) */
    isPointerDown = false;

    constructor() {
        this._onMouseMove = this._handleMouseMove.bind(this);
        this._onTouchMove = this._handleTouchMove.bind(this);
        this._onScroll = this._handleScroll.bind(this);
        this._onDeviceOrientation = this._handleDeviceOrientation.bind(this);
    }

    /** Attach all event listeners */
    attach(): void {
        window.addEventListener('mousemove', this._onMouseMove, { passive: true });
        window.addEventListener('touchmove', this._onTouchMove, { passive: true });
        window.addEventListener('scroll', this._onScroll, { passive: true });
        window.addEventListener('mousedown', () => { this.isPointerDown = true; });
        window.addEventListener('mouseup', () => { this.isPointerDown = false; });

        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', this._onDeviceOrientation, { passive: true });
        }
    }

    /** Remove all event listeners */
    detach(): void {
        window.removeEventListener('mousemove', this._onMouseMove);
        window.removeEventListener('touchmove', this._onTouchMove);
        window.removeEventListener('scroll', this._onScroll);
        window.removeEventListener('deviceorientation', this._onDeviceOrientation);
    }

    /**
     * Update interaction velocities.
     * Called each frame.
     */
    update(timestamp: number): void {
        const dt = this._prevTime > 0 ? (timestamp - this._prevTime) / 1000 : 0.016;
        this._prevTime = timestamp;

        if (dt > 0) {
            this.cursorVX = (this.cursorX - this._prevCursorX) / dt;
            this.cursorVY = (this.cursorY - this._prevCursorY) / dt;
            this.scrollVX = (this.scrollX - this._prevScrollX) / dt;
            this.scrollVY = (this.scrollY - this._prevScrollY) / dt;
        }

        this._prevCursorX = this.cursorX;
        this._prevCursorY = this.cursorY;
        this._prevScrollX = this.scrollX;
        this._prevScrollY = this.scrollY;
    }

    /**
     * Update hover states for all entities.
     */
    updateHoverStates(entities: Map<string, MotionEntity>): void {
        for (const entity of entities.values()) {
            const rect = entity.element.getBoundingClientRect();
            const isHovered =
                this.cursorX >= rect.left &&
                this.cursorX <= rect.right &&
                this.cursorY >= rect.top &&
                this.cursorY <= rect.bottom;

            const wasHovered = this._hoveredEntities.has(entity.id);

            if (isHovered && !wasHovered) {
                this._hoveredEntities.add(entity.id);
                entity.element.dispatchEvent(new CustomEvent('nova:hoverenter'));
            } else if (!isHovered && wasHovered) {
                this._hoveredEntities.delete(entity.id);
                entity.element.dispatchEvent(new CustomEvent('nova:hoverleave'));
            }
        }
    }

    isHovered(entityId: string): boolean {
        return this._hoveredEntities.has(entityId);
    }

    private _handleMouseMove(e: MouseEvent): void {
        this.cursorX = e.clientX;
        this.cursorY = e.clientY;
    }

    private _handleTouchMove(e: TouchEvent): void {
        if (e.touches.length > 0) {
            this.cursorX = e.touches[0].clientX;
            this.cursorY = e.touches[0].clientY;
        }
    }

    private _handleScroll(): void {
        this.scrollX = window.scrollX;
        this.scrollY = window.scrollY;
    }

    private _handleDeviceOrientation(e: DeviceOrientationEvent): void {
        // Normalize gyroscope data to -1/+1 range
        this.deviceTiltX = (e.gamma ?? 0) / 45;
        this.deviceTiltY = (e.beta ?? 0) / 45;
    }

    /** Get cursor as normalized viewport coordinates (-1 to 1) */
    getNormalizedCursor(): { x: number; y: number } {
        return {
            x: (this.cursorX / window.innerWidth) * 2 - 1,
            y: (this.cursorY / window.innerHeight) * 2 - 1,
        };
    }
}
