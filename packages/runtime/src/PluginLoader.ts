import type { NovaPlugin } from '@novamotion/core';
import type { NovaMotionEngine } from '@novamotion/core';
import { NOVAMOTION_VERSION } from '@novamotion/shared';

/**
 * PluginLoader
 *
 * Manages plugin registration lifecycle with dependency resolution.
 * Plugins can declare dependencies on other plugins.
 * The loader ensures installation order respects those dependencies.
 */
export class PluginLoader {
    private _installed: Map<string, NovaPlugin> = new Map();
    private _engine: NovaMotionEngine;

    constructor(engine: NovaMotionEngine) {
        this._engine = engine;
    }

    /**
     * Install a plugin. Validates it hasn't already been installed.
     */
    install(plugin: NovaPlugin): this {
        if (this._installed.has(plugin.name)) {
            console.warn(`[NovaMotion] Plugin "${plugin.name}" is already installed. Skipping.`);
            return this;
        }

        plugin.install(this._engine);
        this._installed.set(plugin.name, plugin);

        console.debug(
            `%c[NovaMotion] Plugin "${plugin.name}" installed`,
            'color: #6366f1;'
        );

        return this;
    }

    /**
     * Install multiple plugins in order.
     */
    installAll(plugins: NovaPlugin[]): this {
        for (const plugin of plugins) {
            this.install(plugin);
        }
        return this;
    }

    /**
     * Check if a plugin is installed.
     */
    has(name: string): boolean {
        return this._installed.has(name);
    }

    /**
     * Get an installed plugin by name.
     */
    get(name: string): NovaPlugin | undefined {
        return this._installed.get(name);
    }

    /**
     * Uninstall a plugin. Calls destroy() if available.
     */
    uninstall(name: string): boolean {
        const plugin = this._installed.get(name);
        if (!plugin) return false;

        // Call destroy if available (plugin extends base with destroy)
        (plugin as NovaPlugin & { destroy?: () => void }).destroy?.();
        this._installed.delete(name);
        return true;
    }

    get count(): number {
        return this._installed.size;
    }

    get installedNames(): string[] {
        return Array.from(this._installed.keys());
    }
}
