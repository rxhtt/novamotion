/**
 * NovaMotion Playground — main.ts
 *
 * Real physics demos powering the playground.
 * All simulations run at native RAF speed (~60-120 FPS).
 */

declare const gravityStrength: number;

// ── CURSOR ────────────────────────────────────────────────
const $cur = document.getElementById('cursor')!;
const $ring = document.getElementById('cursor-ring')!;
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    $cur.style.left = mx + 'px';
    $cur.style.top = my + 'px';
});

(function ringLoop() {
    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;
    $ring.style.left = rx + 'px';
    $ring.style.top = ry + 'px';
    requestAnimationFrame(ringLoop);
})();

// ── HERO PARTICLES ────────────────────────────────────────
(function initHeroParticles() {
    const cont = document.getElementById('hp-container')!;
    const CLRS = ['245,80%,70%', '190,80%,65%', '280,70%,70%', '350,75%,72%'];
    for (let i = 0; i < 52; i++) {
        const p = document.createElement('div');
        const sz = Math.random() * 4 + 1;
        const c = CLRS[i % CLRS.length];
        p.className = 'hp';
        p.style.cssText = `width:${sz}px;height:${sz}px;background:hsl(${c});` +
            `left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
            `opacity:${Math.random() * .35 + .08};box-shadow:0 0 ${sz * 3}px hsl(${c})`;
        cont.appendChild(p);
        const sx = parseFloat(p.style.left), sy = parseFloat(p.style.top);
        const ax = Math.random() * .03 + .01, ay = Math.random() * .015 + .005;
        const px = Math.random() * Math.PI * 2, py = Math.random() * Math.PI * 2;
        const ampX = Math.random() * 3 + 1, ampY = Math.random() * 2 + .5;
        let t = Math.random() * 100;
        (function loop() {
            t += .005;
            p.style.left = (((sx + Math.sin(t * .8 + px) * ampX + ax * t * 100) % 100) + 100) % 100 + '%';
            p.style.top = (((sy + Math.sin(t * .6 + py) * ampY + ay * t * 100) % 100) + 100) % 100 + '%';
            requestAnimationFrame(loop);
        })();
    }
})();

// ── MAGNETIC CARDS ────────────────────────────────────────
(function initMagnet() {
    interface CS {
        el: HTMLElement;
        x: number; y: number; vx: number; vy: number;
        rx: number; ry: number; trx: number; try_: number;
        lz: number; tlz: number; tx: number; ty: number;
        hov: boolean;
    }
    const SPRING = 0.10, DAMP = 0.80, MAG_PX = 26, TILT = 16, LIFT = 28;
    const ids = ['mc1', 'mc2', 'mc3', 'mc4', 'mc5', 'mc6'];
    const states: CS[] = ids.map(id => ({
        el: document.getElementById(id)!,
        x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, trx: 0, try_: 0, lz: 0, tlz: 0, tx: 0, ty: 0, hov: false
    }));

    for (const s of states) {
        s.el.addEventListener('mouseenter', () => { s.hov = true; s.tlz = LIFT; });
        s.el.addEventListener('mouseleave', () => {
            s.hov = false; s.tx = 0; s.ty = 0; s.trx = 0; s.try_ = 0; s.tlz = 0;
        });
        s.el.addEventListener('mousemove', (e: MouseEvent) => {
            if (!s.hov) return;
            const r = s.el.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const dx = e.clientX - cx, dy = e.clientY - cy;
            const md = Math.max(r.width, r.height) * 0.8;
            const st = Math.max(0, 1 - Math.hypot(dx, dy) / md);
            s.tx = (dx / md) * MAG_PX * st;
            s.ty = (dy / md) * MAG_PX * st;
            s.trx = -(dy / (r.height / 2)) * TILT;
            s.try_ = (dx / (r.width / 2)) * TILT;
            s.el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
            s.el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
        });
    }

    (function loop() {
        for (const s of states) {
            s.vx = (s.vx + (s.tx - s.x) * SPRING) * DAMP;
            s.vy = (s.vy + (s.ty - s.y) * SPRING) * DAMP;
            s.x += s.vx; s.y += s.vy;
            s.rx += (s.trx - s.rx) * 0.10;
            s.ry += (s.try_ - s.ry) * 0.10;
            s.lz += (s.tlz - s.lz) * 0.10;
            s.el.style.transform = [
                `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,${s.lz.toFixed(2)}px)`,
                `rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg)`,
            ].join(' ');
            s.el.style.transformStyle = 'preserve-3d';
        }
        requestAnimationFrame(loop);
    })();
})();

// ── GRAVITY FIELD ─────────────────────────────────────────
interface GP { el: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; mass: number; res: number; }
(window as any)._gravPool = [];
const gravPool: GP[] = (window as any)._gravPool;
let _grav = 980;

// Proxy gravityStrength from HTML global
Object.defineProperty(window, 'gravityStrength', { get: () => _grav, set: (v) => { _grav = v; }, configurable: true });

(function initGravity() {
    const field = document.getElementById('gravity-field')!;
    const COLORS = ['#6366f1', '#818cf8', '#06b6d4', '#f43f5e', '#f59e0b', '#22c55e', '#a855f7', '#fb7185'];
    const DT = 1 / 60;

    function spawn(x: number, y: number) {
        const sz = Math.random() * 20 + 8, r2 = sz / 2;
        const c = COLORS[Math.floor(Math.random() * COLORS.length)];
        const el = document.createElement('div');
        el.className = 'gp';
        el.style.cssText = `width:${sz}px;height:${sz}px;background:${c};left:0;top:0;box-shadow:0 0 ${sz}px ${c}55;transform:translate(${x - r2}px,${y - r2}px)`;
        field.appendChild(el);
        gravPool.push({ el, x, y, vx: (Math.random() - .5) * 160, vy: -Math.random() * 70, r: r2, mass: sz / 14, res: Math.random() * .4 + .28 });
    }

    // Initial particles
    for (let i = 0; i < 14; i++) {
        setTimeout(() => spawn(
            field.clientWidth * .2 + Math.random() * field.clientWidth * .6,
            30 + Math.random() * 50
        ), i * 55);
    }

    field.addEventListener('click', e => {
        const rect = field.getBoundingClientRect();
        spawn(e.clientX - rect.left, e.clientY - rect.top);
    });

    (function gloop() {
        const w = field.clientWidth, h = field.clientHeight;
        const g = (window as any)._gravStrength ?? 980;
        // Use HTML global
        const gr = typeof (window as any).gravityStrength === 'number' ? (window as any).gravityStrength : 980;

        for (const p of gravPool) {
            p.vy += gr * DT * p.mass;
            p.vx *= 0.9998; p.vy *= 0.9998;
            const spd = Math.hypot(p.vx, p.vy);
            if (spd > 1400) { p.vx *= 1400 / spd; p.vy *= 1400 / spd; }
            p.x += p.vx * DT; p.y += p.vy * DT;
            if (p.x - p.r < 0) { p.x = p.r; p.vx = Math.abs(p.vx) * p.res; }
            if (p.x + p.r > w) { p.x = w - p.r; p.vx = -Math.abs(p.vx) * p.res; }
            if (p.y - p.r < 0) { p.y = p.r; p.vy = Math.abs(p.vy) * p.res; }
            if (p.y + p.r > h) { p.y = h - p.r; p.vy = -Math.abs(p.vy) * p.res; p.vx *= .88; }
            p.el.style.transform = `translate(${(p.x - p.r).toFixed(1)}px,${(p.y - p.r).toFixed(1)}px)`;
        }
        requestAnimationFrame(gloop);
    })();
})();

// Hook up HTML gravity buttons to the pool's gravity
const _origSetGravity = (window as any).setGravity;
(window as any).setGravity = function (g: number, btn: HTMLElement) {
    (window as any).gravityStrength = g;
    document.querySelectorAll('.sc-btn').forEach((b: any) => b.classList.remove('active'));
    btn.classList.add('active');
};

// ── VORTEX FIELD ──────────────────────────────────────────
(function initVortex() {
    const field = document.getElementById('vortex-field')!;
    if (!field) return;
    const COLORS = ['#6366f1', '#818cf8', '#a5b4fc', '#06b6d4', '#67e8f9', '#f43f5e', '#fb7185', '#f59e0b'];
    interface VP { el: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; }
    const vps: VP[] = [];
    let vx = 0, vy = 0, tvx = 0, tvy = 0;
    const DT = 1 / 60;

    function initCenter() { vx = tvx = field.clientWidth / 2; vy = tvy = field.clientHeight / 2; }
    initCenter();

    field.addEventListener('mousemove', e => {
        const rect = field.getBoundingClientRect();
        tvx = e.clientX - rect.left; tvy = e.clientY - rect.top;
    });
    field.addEventListener('mouseleave', initCenter);

    function spawnVP() {
        const c = COLORS[Math.floor(Math.random() * COLORS.length)];
        const sz = Math.random() * 6 + 3;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * 220 + 30;
        const el = document.createElement('div');
        el.className = 'vp';
        el.style.cssText = `width:${sz}px;height:${sz}px;background:${c};left:0;top:0;box-shadow:0 0 ${sz * 2}px ${c}88;opacity:.8`;
        field.appendChild(el);
        const p: VP = {
            el, r: sz / 2, x: vx + Math.cos(ang) * rad, y: vy + Math.sin(ang) * rad,
            vx: -Math.sin(ang) * 80, vy: Math.cos(ang) * 80, life: 1, maxLife: Math.random() * 260 + 190
        };
        vps.push(p);
        return p;
    }

    for (let i = 0; i < 80; i++) spawnVP();

    (function vloop() {
        const w = field.clientWidth, h = field.clientHeight;
        vx += (tvx - vx) * .05; vy += (tvy - vy) * .05;
        for (let i = vps.length - 1; i >= 0; i--) {
            const p = vps[i];
            p.life--;
            if (p.life <= 0) { p.el.remove(); vps.splice(i, 1); spawnVP(); continue; }
            const dx = p.x - vx, dy = p.y - vy;
            const dist = Math.hypot(dx, dy) || 1;
            const fall = Math.max(0, 1 - dist / 330);
            p.vx += (-dy / dist) * 420 * fall * 1.5 * DT;
            p.vy += (dx / dist) * 420 * fall * 1.5 * DT;
            p.vx += (-dx / dist) * 420 * fall * 0.12 * DT;
            p.vy += (-dy / dist) * 420 * fall * 0.12 * DT;
            p.vx *= .97; p.vy *= .97;
            p.x += p.vx * DT; p.y += p.vy * DT;
            if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
            if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
            const lr = p.life / p.maxLife;
            p.el.style.opacity = String(lr < .15 ? (lr / .15) * .8 : .8);
            p.el.style.transform = `translate(${(p.x - p.r).toFixed(1)}px,${(p.y - p.r).toFixed(1)}px)`;
        }
        while (vps.length < 80) spawnVP();
        requestAnimationFrame(vloop);
    })();
})();

// ── SCROLL REVEAL ─────────────────────────────────────────
const io = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) (e.target as HTMLElement).classList.add('vis'); }),
    { threshold: .12, rootMargin: '0px 0px -40px 0px' }
);
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// ── CONSOLE BANNER ────────────────────────────────────────
console.log(
    '%c⚡ NovaMotion%c v0.1.0-alpha | Physics-Driven UI Motion Engine\n%cAll demos are live physics simulations at 60+ FPS',
    'color:#818cf8;font-weight:bold;font-size:15px;',
    'color:#94a3b8;font-size:12px;',
    'color:#475569;font-size:11px;'
);
