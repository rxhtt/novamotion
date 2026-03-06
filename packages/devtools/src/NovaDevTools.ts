import type { NovaPlugin } from '@novamotion/core';
import type { NovaMotionEngine } from '@novamotion/core';
import type { MotionEntity } from '@novamotion/core';

/**
 * NovaDevTools
 *
 * Visual debugging overlay for the NovaMotion physics simulation.
 * Renders on a canvas overlaid on top of the page.
 *
 * Shows:
 * - Physics body positions and bounds
 * - Velocity vectors (arrows)
 * - Force accumulations
 * - FPS and performance stats
 * - Cursor position indicator
 *
 * Usage:
 * ```typescript
 * import { NovaDevTools } from '@novamotion/devtools';
 * getEngine().use(new NovaDevTools());
 * ```
 */
export class NovaDevTools implements NovaPlugin {
    name = 'devtools';

    private _canvas: HTMLCanvasElement | null = null;
    private _ctx: CanvasRenderingContext2D | null = null;
    private _panel: HTMLElement | null = null;
    private _engine: NovaMotionEngine | null = null;

    /** DevTools configuration */
    config = {
        showVelocity: true,
        showForce: true,
        showBounds: true,
        showCursor: true,
        showStats: true,
        velocityScale: 0.05,
        forceScale: 0.01,
        opacity: 0.85,
    };

    install(engine: NovaMotionEngine): void {
        this._engine = engine;
        this._createOverlay();
        this._createPanel();
        console.log(
            '%c[NovaMotion DevTools] 🚀 Initialized',
            'color: #6366f1; font-weight: bold; font-size: 14px;'
        );
    }

    private _createOverlay(): void {
        this._canvas = document.createElement('canvas');
        this._canvas.id = 'nova-devtools-canvas';
        Object.assign(this._canvas.style, {
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100vw',
            height: '100vh',
            pointerEvents: 'none',
            zIndex: '99998',
            opacity: String(this.config.opacity),
        });

        this._canvas.width = window.innerWidth;
        this._canvas.height = window.innerHeight;
        this._ctx = this._canvas.getContext('2d');

        document.body.appendChild(this._canvas);

        window.addEventListener('resize', () => {
            if (this._canvas) {
                this._canvas.width = window.innerWidth;
                this._canvas.height = window.innerHeight;
            }
        });
    }

    private _createPanel(): void {
        this._panel = document.createElement('div');
        this._panel.id = 'nova-devtools-panel';
        Object.assign(this._panel.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: 'rgba(10, 10, 20, 0.92)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '12px',
            padding: '16px 20px',
            color: '#e2e8f0',
            fontFamily: 'JetBrains Mono, Consolas, monospace',
            fontSize: '11px',
            lineHeight: '1.8',
            zIndex: '99999',
            minWidth: '240px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1)',
            userSelect: 'none',
        });

        this._panel.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;border-bottom:1px solid rgba(99,102,241,0.2);padding-bottom:10px;">
        <div style="width:8px;height:8px;border-radius:50%;background:#10b981;box-shadow:0 0 6px #10b981;"></div>
        <span style="color:#6366f1;font-weight:700;font-size:13px;letter-spacing:0.05em;">NOVA DEVTOOLS</span>
      </div>
      <div id="nova-dt-fps">FPS: --</div>
      <div id="nova-dt-entities">Entities: 0</div>
      <div id="nova-dt-physics">Physics: --ms</div>
      <div id="nova-dt-render">Render: --ms</div>
      <div style="margin-top:10px;border-top:1px solid rgba(99,102,241,0.2);padding-top:10px;">
        <div id="nova-dt-cursor">Cursor: (0, 0)</div>
        <div id="nova-dt-scroll">Scroll: (0, 0)</div>
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;">
        <button id="nova-dt-toggle-vel" style="background:rgba(99,102,241,0.2);border:1px solid rgba(99,102,241,0.4);color:#a5b4fc;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:10px;font-family:inherit;">⚡ Velocity</button>
        <button id="nova-dt-toggle-bounds" style="background:rgba(99,102,241,0.2);border:1px solid rgba(99,102,241,0.4);color:#a5b4fc;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:10px;font-family:inherit;">📦 Bounds</button>
      </div>
    `;

        document.body.appendChild(this._panel);

        // Toggle buttons
        document.getElementById('nova-dt-toggle-vel')?.addEventListener('click', () => {
            this.config.showVelocity = !this.config.showVelocity;
        });
        document.getElementById('nova-dt-toggle-bounds')?.addEventListener('click', () => {
            this.config.showBounds = !this.config.showBounds;
        });
    }

    afterStep(_dt: number): void {
        this._drawOverlay();
        this._updatePanel();
    }

    private _drawOverlay(): void {
        if (!this._ctx || !this._canvas || !this._engine) return;

        const ctx = this._ctx;
        ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

        for (const entity of this._engine.entities.values()) {
            const { body } = entity;
            const { x, y } = body.position;

            // Draw bounds
            if (this.config.showBounds) {
                const hw = body.bounds.width / 2;
                const hh = body.bounds.height / 2;

                ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 4]);
                ctx.strokeRect(x - hw, y - hh, body.bounds.width, body.bounds.height);
                ctx.setLineDash([]);

                // Center dot
                ctx.fillStyle = '#6366f1';
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw velocity vector
            if (this.config.showVelocity) {
                const vx = body.velocity.x * this.config.velocityScale;
                const vy = body.velocity.y * this.config.velocityScale;
                const speed = Math.sqrt(vx * vx + vy * vy);

                if (speed > 0.5) {
                    ctx.strokeStyle = '#10b981';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + vx, y + vy);
                    ctx.stroke();

                    // Arrowhead
                    const angle = Math.atan2(vy, vx);
                    const arrowSize = 6;
                    ctx.fillStyle = '#10b981';
                    ctx.beginPath();
                    ctx.moveTo(x + vx, y + vy);
                    ctx.lineTo(
                        x + vx - arrowSize * Math.cos(angle - Math.PI / 6),
                        y + vy - arrowSize * Math.sin(angle - Math.PI / 6)
                    );
                    ctx.lineTo(
                        x + vx - arrowSize * Math.cos(angle + Math.PI / 6),
                        y + vy - arrowSize * Math.sin(angle + Math.PI / 6)
                    );
                    ctx.closePath();
                    ctx.fill();
                }
            }
        }

        // Draw cursor indicator
        if (this.config.showCursor && this._engine.interaction) {
            const cx = this._engine.interaction.cursorX;
            const cy = this._engine.interaction.cursorY;

            ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, 20, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
            ctx.beginPath();
            ctx.arc(cx, cy, 50, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    private _updatePanel(): void {
        if (!this._panel || !this._engine) return;

        const stats = this._engine.getStats();

        const update = (id: string, text: string) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        update('nova-dt-fps', `FPS: ${stats.fps.toFixed(1)}`);
        update('nova-dt-entities', `Entities: ${stats.entityCount}`);
        update('nova-dt-physics', `Physics: ${stats.physicsTime.toFixed(2)}ms`);
        update('nova-dt-render', `Render: ${stats.renderTime.toFixed(2)}ms`);

        if (this._engine.interaction) {
            const ix = this._engine.interaction.cursorX.toFixed(0);
            const iy = this._engine.interaction.cursorY.toFixed(0);
            update('nova-dt-cursor', `Cursor: (${ix}, ${iy})`);

            const sx = this._engine.interaction.scrollX.toFixed(0);
            const sy = this._engine.interaction.scrollY.toFixed(0);
            update('nova-dt-scroll', `Scroll: (${sx}, ${sy})`);
        }
    }

    destroy(): void {
        this._canvas?.remove();
        this._panel?.remove();
        this._canvas = null;
        this._ctx = null;
        this._panel = null;
    }
}
