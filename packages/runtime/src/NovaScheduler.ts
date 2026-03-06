import type { FrameCallback, ScheduledTask, Priority } from '@novamotion/shared';
import { uid } from '@novamotion/shared';

/**
 * NovaScheduler
 *
 * A priority-based task scheduler that runs inside the RAF loop.
 *
 * Instead of one monolithic loop, the runtime dispatches work
 * to discrete pipeline stages in order:
 *
 *   Priority 0: Input        — cursor, scroll, device events
 *   Priority 1: Physics      — simulation step
 *   Priority 2: PostPhysics  — constraint solving, second passes
 *   Priority 3: Render       — DOM/CSS transform writes
 *   Priority 4: AfterRender  — post-process effects, DevTools
 *
 * This ensures correct ordering without tight coupling between systems.
 * Any system can register at any priority.
 */
export class NovaScheduler {
    private _tasks: Map<string, ScheduledTask> = new Map();
    private _sortedTasks: ScheduledTask[] = [];
    private _dirty = false;

    /**
     * Register a task at a given priority level.
     * @returns cleanup function to unregister
     */
    register(
        callback: FrameCallback,
        priority: Priority,
        id?: string
    ): () => void {
        const taskId = id ?? uid('task');

        const task: ScheduledTask = {
            id: taskId,
            priority,
            callback,
            enabled: true,
            lastRun: 0,
        };

        this._tasks.set(taskId, task);
        this._dirty = true;

        return () => this.unregister(taskId);
    }

    /** Remove a task by ID */
    unregister(id: string): void {
        this._tasks.delete(id);
        this._dirty = true;
    }

    /** Enable or disable a task */
    setEnabled(id: string, enabled: boolean): void {
        const task = this._tasks.get(id);
        if (task) task.enabled = enabled;
    }

    /**
     * Execute all tasks for this frame.
     * Called once per RAF tick by the Runtime.
     */
    run(dt: number, elapsed: number): void {
        if (this._dirty) {
            this._sortedTasks = Array.from(this._tasks.values())
                .sort((a, b) => a.priority - b.priority);
            this._dirty = false;
        }

        for (const task of this._sortedTasks) {
            if (!task.enabled) continue;

            try {
                task.callback(dt, elapsed);
                task.lastRun = elapsed;
            } catch (err) {
                console.error(`[NovaMotion] Error in task "${task.id}":`, err);
            }
        }
    }

    get taskCount(): number {
        return this._tasks.size;
    }
}
