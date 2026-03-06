# Changelog

All notable changes to NovaMotion are documented in this file.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned

- Spatial broadphase grid — O(n) average collision complexity
- WebGL rendering backend (`@novamotion/renderer`)
- Canvas 2D particle system renderer
- Spring chain and rope constraint simulation
- Scroll-driven physics integration
- WAAPI (Web Animations API) renderer backend
- `play.novamotion.dev` hosted playground

---

## [0.2.0-alpha] — 2026-03-07

### Phase 2: Force System · Scene API · CLI · Field System

This release introduces the Field paradigm, completes the force system, and ships
the CLI scaffolding tool.

### Added

#### `@novamotion/physics` — Special Fields

- **`BlackHoleField`** — True Newtonian r⁻² gravity with configurable softening
  - Event horizon: bodies crossing the radius are consumed and respawned
  - Spaghettification: tidal tangential force near the horizon
  - `pulse()` method for temporary mass amplification
  - `onConsume` callback per consumed body

- **`ShockwaveField`** — Expanding repulsion wavefront
  - Force applied only to bodies near the leading edge of the wave
  - `speed`, `maxRadius`, `strength` configuration
  - Self-disables on reaching maximum radius
  - `progress` property for canvas rendering sync

#### `@novamotion/physics` — Core Forces (7 added)

- **`RepulsionForce`** — Distance-falloff repulsion with linear, quadratic, and inverse modes
- **`AttractionFieldForce`** — Inverse-square gravity well at arbitrary scene position
- **`OrbitForce`** — Stable circular orbit via centripetal and tangential forces
- **`DragForce`** — Quadratic velocity opposition (air resistance model)
- **`SurfaceForce`** — Elastic boundary with configurable restitution and friction
- **`TurbulenceFieldForce`** — Spatially deterministic noise field (layered sine waves)
- **`LayoutEntranceForce`** — Physics-based element entrance; types: `fall`, `rise`, `zoom`, `spin`, `drift`

#### `@novamotion/core` — Scene API

- **`scene()`** — Factory for `NovaScene` (the Motion Graph)
- **`NovaScene.add()`** — Element registration with `enter`, `turbulence`, `orbit`, `stagger`
- **`NovaScene.attract()`**, **`.repel()`**, **`.well()`**, **`.floor()`**, **`.wall()`**
- **`NovaScene.gravity()`**, **`.drag()`** — World-level configuration
- **`NovaScene.on()`** / **`.off()`** — Events: `settle`, `collision`, `tick`, `start`, `stop`
- **`SceneEventMap`** TypeScript types exported

```typescript
scene()
  .add('.card', { mass: 1.2, spring: true, enter: { type: 'fall' }, stagger: 0.08 })
  .attract('.card', '#cursor', { strength: 350, radius: 200 })
  .floor(window.innerHeight - 60, { restitution: 0.5 })
  .on('settle', (e) => e.element.classList.add('settled'))
  .start()
```

#### `@novamotion/react` — Field Component

- **`<Field>`** — React component defining a physics environment for all children
- **`useField()`** — Hook returning `setStrength`, `pause`, `resume`, `fieldRef`
- Children of `<Field>` receive forces automatically — no per-element config

```tsx
<Field type="magnet" target="cursor" strength={500} radius={250}>
  <Card /> <Card /> <Card />
</Field>
```

#### `@novamotion/cli` (v0.1.0)

- **`novamotion init [name]`** — Interactive scaffolding
  - Templates: `vanilla`, `react`, `next`, `astro`
  - Performs git init, initial commit, and npm install
  - `--yes` flag for non-interactive environments
- **`novamotion demo [name]`** — Browse available demos (`--list`)
- **`novamotion info`** — Package versions and environment info

#### Demos

- **Universe UI** — Cursor gravity well, 4 field modes, black hole events, shockwave rings, 500-body stress test
- **Benchmark** — Side-by-side NovaMotion physics vs simulated spring animation
- **Gravity Grid** — 12 UI elements with switchable field modes

---

## [0.1.0-alpha] — 2026-03-06

### Initial Foundation Release

Establishes the core architecture and package structure.

### Added

#### `@novamotion/physics` (v0.1.0)

- **`Vec2`** — 2D vector class with 30+ operations; zero-allocation in-place variants
- **`PhysicsWorld`** — Semi-implicit Euler integration with configurable substeps
- **`GravityForce`** — Directional gravity with configurable strength and angle
- **`SpringForce`** — Damped Hooke's Law spring with stiffness, damping, rest-length
- **`MagnetForce`** — Attraction / repulsion with linear, quadratic, inverse falloff
- **`WindForce`** — Directional wind with sine-wave turbulence
- **`VortexForce`** — Angular force field producing orbital motion
- **`CursorFollowForce`** — Physics-accurate cursor tracking
- **`DistanceConstraint`** — Fixed distance between two bodies
- **`AnchorConstraint`** — Soft pin to world position
- **`BoundsConstraint`** — Elastic boundary collision with configurable restitution

#### `@novamotion/core` (v0.1.0)

- **`NovaMotionEngine`** — Central RAF-based engine with plugin lifecycle
- **`motion()`** — Primary element registration API
- **`timeline()`** — Staggered registration sequencer
- **`InteractionSystem`** — Mouse, touch, scroll, and gyroscope capture
- **`getEngine()`** — Singleton engine access
- Hover behaviors: `hoverLift`, `hoverScale`, `hoverTilt`
- 3D perspective tilt
- Per-entity force system
- Performance stats: FPS, frame time, physics time, render time

#### `@novamotion/react` (v0.1.0)

- **`Motion.*`** — Physics-enhanced versions of 16 HTML elements
- **`useMotion()`** — Generic physics attachment hook
- **`useMagnet()`** — Cursor magnetism with spring return
- **`useParallax()`** — Scroll parallax
- **`useSpring()`** — Spring-to-origin
- Auto-cleanup on component unmount

#### `@novamotion/devtools` (v0.1.0)

- Canvas overlay plugin
- Velocity vector arrows
- Entity bounding box visualization
- Cursor position indicator
- Live stats panel: FPS, entity count, physics time, render time
- Toggle controls for each visualization layer

#### Infrastructure

- TypeScript monorepo with npm workspaces
- Vite build pipeline — ESM and CJS output
- Source maps for all packages
- `tsconfig.base.json` shared configuration
- Interactive playground with live demos

---

[Unreleased]: https://github.com/novamotion/novamotion/compare/v0.2.0-alpha...HEAD
[0.2.0-alpha]: https://github.com/novamotion/novamotion/compare/v0.1.0-alpha...v0.2.0-alpha
[0.1.0-alpha]: https://github.com/novamotion/novamotion/releases/tag/v0.1.0-alpha
