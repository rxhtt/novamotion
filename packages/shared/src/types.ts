/**
 * Shared type definitions used across the NovaMotion ecosystem.
 * Keeping types here prevents circular imports and ensures consistency.
 */

/** A point in 2D space */
export interface Point2D {
    x: number;
    y: number;
}

/** A 2D size */
export interface Size2D {
    width: number;
    height: number;
}

/** A 2D rectangle */
export interface Rect2D extends Point2D, Size2D { }

/** RGB color */
export interface ColorRGB {
    r: number;
    g: number;
    b: number;
}

/** RGBA color */
export interface ColorRGBA extends ColorRGB {
    a: number;
}

/** A function that runs on every animation frame */
export type FrameCallback = (dt: number, elapsed: number) => void;

/** A cleanup / unsubscribe function */
export type Cleanup = () => void;

/** Priority levels for the scheduler */
export enum Priority {
    /** Input/interaction processing */
    Input = 0,
    /** Physics simulation */
    Physics = 1,
    /** Post-physics constraint solving */
    PostPhysics = 2,
    /** Rendering / DOM writes */
    Render = 3,
    /** Post-render effects */
    AfterRender = 4,
}

/** A schedulable task */
export interface ScheduledTask {
    id: string;
    priority: Priority;
    callback: FrameCallback;
    enabled: boolean;
    /** Timestamp of last execution */
    lastRun: number;
}

/** Engine lifecycle events */
export type EngineEvents = {
    start: [];
    stop: [];
    pause: [];
    resume: [];
    step: [dt: number, elapsed: number];
    error: [error: Error];
};

/** Version info */
export interface VersionInfo {
    version: string;
    buildDate: string;
    commit?: string;
}
