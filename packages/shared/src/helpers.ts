/**
 * Shared helper utilities used across the NovaMotion ecosystem.
 */

/** Generate a unique ID with an optional prefix */
let _counter = 0;
export const uid = (prefix = 'nm'): string => `${prefix}-${++_counter}`;

/** Reset the counter (useful for testing) */
export const resetUid = (): void => { _counter = 0; };

/**
 * Debounce a function.
 * Delays execution until after `wait` ms have elapsed since last call.
 */
export const debounce = <T extends (...args: unknown[]) => void>(
    fn: T,
    wait: number
): ((...args: Parameters<T>) => void) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    return (...args: Parameters<T>) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => fn(...args), wait);
    };
};

/**
 * Throttle a function.
 * Ensures `fn` is called at most once per `limit` ms.
 */
export const throttle = <T extends (...args: unknown[]) => void>(
    fn: T,
    limit: number
): ((...args: Parameters<T>) => void) => {
    let lastCall = 0;
    return (...args: Parameters<T>) => {
        const now = performance.now();
        if (now - lastCall >= limit) {
            lastCall = now;
            fn(...args);
        }
    };
};

/**
 * Object pool for reusable objects.
 * Avoids GC pressure in the hot physics loop.
 */
export class ObjectPool<T> {
    private _pool: T[] = [];
    private _factory: () => T;
    private _reset: (obj: T) => void;

    constructor(factory: () => T, reset: (obj: T) => void, initialSize = 0) {
        this._factory = factory;
        this._reset = reset;

        for (let i = 0; i < initialSize; i++) {
            this._pool.push(factory());
        }
    }

    acquire(): T {
        if (this._pool.length > 0) {
            return this._pool.pop()!;
        }
        return this._factory();
    }

    release(obj: T): void {
        this._reset(obj);
        this._pool.push(obj);
    }

    get size(): number {
        return this._pool.length;
    }
}

/**
 * Event emitter — a typed, minimal pub/sub.
 */
export class TypedEventEmitter<Events extends Record<string, unknown[]>> {
    private _listeners: {
        [K in keyof Events]?: Array<(...args: Events[K]) => void>;
    } = {};

    on<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): this {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event]!.push(listener);
        return this;
    }

    off<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): this {
        const list = this._listeners[event];
        if (list) {
            const idx = list.indexOf(listener);
            if (idx !== -1) list.splice(idx, 1);
        }
        return this;
    }

    emit<K extends keyof Events>(event: K, ...args: Events[K]): void {
        const list = this._listeners[event];
        if (list) {
            for (const listener of list) {
                listener(...args);
            }
        }
    }

    once<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): this {
        const wrapper = (...args: Events[K]) => {
            listener(...args);
            this.off(event, wrapper);
        };
        return this.on(event, wrapper);
    }
}

/**
 * CSS transform composer.
 * Builds optimized transform strings without string concatenation overhead.
 */
export class TransformComposer {
    private _parts: string[] = [];

    reset(): this {
        this._parts.length = 0;
        return this;
    }

    translate3d(x: number, y: number, z: number): this {
        this._parts.push(`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px)`);
        return this;
    }

    rotateX(deg: number): this {
        if (Math.abs(deg) > 0.001) this._parts.push(`rotateX(${deg.toFixed(2)}deg)`);
        return this;
    }

    rotateY(deg: number): this {
        if (Math.abs(deg) > 0.001) this._parts.push(`rotateY(${deg.toFixed(2)}deg)`);
        return this;
    }

    rotateZ(deg: number): this {
        if (Math.abs(deg) > 0.001) this._parts.push(`rotateZ(${deg.toFixed(2)}deg)`);
        return this;
    }

    scale(sx: number, sy: number): this {
        if (Math.abs(sx - 1) > 0.001 || Math.abs(sy - 1) > 0.001) {
            this._parts.push(`scale(${sx.toFixed(3)},${sy.toFixed(3)})`);
        }
        return this;
    }

    build(): string {
        return this._parts.join(' ');
    }
}
