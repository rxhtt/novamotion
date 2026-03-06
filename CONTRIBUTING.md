# Contributing to NovaMotion

Thank you for your interest in contributing. This document covers development setup,
architectural conventions, performance requirements, and the PR process.

---

## Development Setup

```bash
git clone https://github.com/novamotion/novamotion
cd novamotion

# Install all workspace dependencies
npm install

# Build all packages
npm run build

# Start the playground (localhost:3000)
npm run dev

# Run the test suite
npm test
```

---

## Repository Structure

```
novamotion/
  packages/
    physics/     Vec2, forces, constraints, PhysicsWorld
    core/        Engine, RAF loop, entity system, Scene API
    renderer/    DOM / CSS / WebGL rendering pipelines
    react/       Motion components and hooks
    devtools/    Canvas debug overlay
    cli/         npx novamotion init scaffolding
  playground/    Vite dev server — live demos
  docs/          Markdown documentation source
```

---

## Pull Request Guidelines

1. **Branch from `main`** — use the pattern `feat/description` or `fix/description`.
2. **TypeScript** — all code must be fully typed; no `any` outside explicitly annotated escape hatches.
3. **Tests** — new forces, constraints, and engine behaviors require tests in `vitest`.
4. **Performance** — new code must not regress the 60 fps target at 40 bodies. Profile with Chrome DevTools Performance tab before submitting.
5. **Documentation** — update the relevant section of README.md and any affected CHANGELOG entry.
6. **Commit format** — follow Conventional Commits (see below).

---

## Commit Convention

```
feat(physics):  add VortexForce with configurable angular velocity
fix(core):      prevent NaN velocity accumulation when dt = 0
perf(renderer): batch CSS transform writes — eliminate forced reflow
docs(api):      document useParallax depth parameter range
test(physics):  add spring force settlement convergence test
refactor(core): extract entity lifecycle into EntityStore class
```

---

## Implementing a Force

All forces implement the `Force` interface from `@novamotion/physics`:

```typescript
import { Force, PhysicsBody, ForceContext } from '@novamotion/physics'

export class WindForce implements Force {
  name    = 'wind'
  enabled = true

  constructor(private angle: number, private strength: number) {}

  apply(body: PhysicsBody, _ctx: ForceContext): void {
    const rad = (this.angle * Math.PI) / 180
    // Accumulate — never replace body.force
    body.force.addSelf(new Vec2(
      Math.cos(rad) * this.strength,
      Math.sin(rad) * this.strength,
    ))
  }
}
```

Register globally or per-body:

```typescript
// Global — applies to every body each frame
engine.physicsWorld.addGlobalForce(new WindForce(45, 120))

// Per-body — applies only to one entity
engine.physicsWorld.addBodyForce(entityId, new WindForce(45, 120))
```

Export the new class from `packages/physics/src/forces/index.ts` and
`packages/physics/src/index.ts`.

---

## Performance Requirements

The following rules are mandatory for all code touching the simulation loop or renderer.

**No layout reads inside RAF.** Never call `getBoundingClientRect()`, `offsetWidth`,
`offsetHeight`, `clientWidth`, or similar inside `requestAnimationFrame` callbacks.
Pre-read geometry during setup; cache it.

**Minimize allocations.** Prefer in-place vector operations — `addSelf()`, `scaleSelf()`,
`lerpSelf()` — over creating new `Vec2` instances in the hot path. Each allocation in
a 60 fps loop produces 3600 objects per minute.

**CSS transforms only.** Never write `top`, `left`, `width`, or `height`. Use
`transform: translate3d(x, y, 0)` exclusively. This keeps elements in their own
compositing layer.

**`will-change: transform`.** Set on all animated elements during registration.
Remove it if the element is unregistered.

**Object pooling for particles.** Reuse body objects from a pre-allocated pool
instead of creating and discarding per frame.

---

## Code Style

- Descriptive variable names in simulation math (`acceleration`, `distanceSquared`,
  not `a`, `d2`)
- JSDoc for all public API surfaces
- Physics equations commented with the formula being implemented
- `const` by default; `let` only when mutation is required

---

## License

By submitting a pull request, you agree your contribution will be released under
the MIT License.
