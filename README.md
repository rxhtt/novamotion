<p align="center">
  <img src="./assets/logo.png" width="160" alt="NovaMotion Logo" />
</p>

<h1 align="center">NovaMotion</h1>

<p align="center">
  <b>Physics-driven UI for the modern web.</b>
</p>

<p align="center">
  Define forces. Motion emerges.
</p>

<p align="center">
  <a href="https://novamotion.dev">Website</a> &nbsp;•&nbsp;
  <a href="#demos">Demos</a> &nbsp;•&nbsp;
  <a href="#installation">Installation</a> &nbsp;•&nbsp;
  <a href="#quick-example">Quick Example</a> &nbsp;•&nbsp;
  <a href="#docs">Docs</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.2.0--alpha-818cf8?style=flat-square&labelColor=0f172a" />
  <img src="https://img.shields.io/badge/license-MIT-10b981?style=flat-square&labelColor=0f172a" />
  <img src="https://img.shields.io/badge/language-TypeScript-3178c6?style=flat-square&labelColor=0f172a" />
  <img src="https://img.shields.io/badge/bundle-~5kb_core-f59e0b?style=flat-square&labelColor=0f172a" />
  <img src="https://img.shields.io/badge/status-alpha-0f172a?style=flat-square" />
</p>

<br/>

<p align="center">
  <img src="./assets/demo.gif" width="100%" alt="NovaMotion — live physics simulation: gravity wells, orbital motion, particle trails" />
</p>

---

## What is NovaMotion?

NovaMotion is a **physics engine for UI**.

Instead of writing animations for each element, you define **forces and fields**.
The interface responds naturally.

Traditional animation:

```
animate element → move → stop
```

NovaMotion:

```
define environment → motion emerges
```

---

## Installation

```bash
npm install novamotion
```

```bash
pnpm add novamotion
```

---

## Quick Example

```ts
import { scene } from "novamotion"

scene()
  .add(".card", {
    spring: true,
    enter: { type: "fall" },
    stagger: 0.08,
  })
  .attract(".card", "#cursor", { strength: 350 })
  .repel(".pill",  "#cursor", { strength: 600, radius: 120 })
  .floor()
  .start()
```

No timelines. No keyframes. Just physics.

---

## React Example

```tsx
import { Field } from "@novamotion/react"

<Field type="magnet" target="cursor" strength={500} radius={250}>
  <Card />
  <Card />
  <Card />
</Field>
```

One field defines the physics environment. Every child responds automatically.

---

## Features

- Field-based UI physics
- Real-time force simulation
- React integration — `<Field>`, `<Motion.*>`, hooks
- CLI project scaffolding — Vanilla, React, Next.js, Astro
- CSS transform rendering — no layout thrashing
- 60fps interaction systems

---

## Physics Fields

| Field | Behavior |
|---|---|
| `MagneticField` | Attraction to cursor or points |
| `GravityField` | Directional gravitational pull |
| `RepulsionField` | Push objects away |
| `VortexField` | Orbital spinning motion |
| `FlowField` | Organic vector field movement |
| `WindField` | Directional turbulence |
| `SpringAnchorField` | Elastic layout systems |
| `BlackHoleField` | Newtonian r⁻² gravity, event horizon |
| `ShockwaveField` | Expanding repulsion wavefront |

---

## Demos

<table>
<tr>
<td width="50%">

**Universe UI**

Cursor becomes a gravity well. Elements orbit, collide, and respond to Newtonian forces. Click to create a black hole.

</td>
<td width="50%">
<img src="./assets/demo-universe.png" width="100%" alt="Universe UI — physics bodies orbiting cursor gravity well" />
</td>
</tr>
<tr>
<td width="50%">
<img src="./assets/demo-blackhole.png" width="100%" alt="Black hole event — bodies collapsing inward with accretion disk" />
</td>
<td width="50%">

**Black Hole Event**

Click triggers a `BlackHoleField`. Bodies crossing the event horizon are consumed with real tidal physics and accretion disk visualization.

</td>
</tr>
<tr>
<td width="50%">

**Gravity Grid**

12 UI cards across 5 switchable field modes — Magnetism, Repulsion, Gravity, Vortex, Flow Field. Live physics HUD.

</td>
<td width="50%">
<img src="./assets/demo-gravity-grid.png" width="100%" alt="Gravity Grid — UI cards responding to cursor magnetic field" />
</td>
</tr>
<tr>
<td width="50%">
<img src="./assets/demo-benchmark.png" width="100%" alt="Benchmark — NovaMotion physics vs spring animation side by side" />
</td>
<td width="50%">

**Benchmark**

NovaMotion physics simulation vs spring animation side by side. Select 40 to 1000 bodies. Different categories — not a speed comparison.

</td>
</tr>
</table>

Run locally:

```bash
npm run dev
```

Open `http://localhost:3000/demos`

---

## CLI

```bash
npx novamotion init my-app
```

Templates:

- `vanilla` — HTML + TypeScript + Vite
- `react` — React 18 + Vite + `@novamotion/react`
- `next` — Next.js App Router + Field components
- `astro` — Astro + React islands + NovaMotion

---

## Project Structure

```
novamotion/
  packages/
    ├─ core        engine · RAF loop · entity system · Scene API
    ├─ physics     Vec2 · forces · constraints · PhysicsWorld
    ├─ react       Motion.* · Field · hooks
    ├─ cli         npx novamotion init
    └─ devtools    canvas debug overlay
  demos/
    ├─ gravity-grid
    ├─ universe
    └─ benchmark
  docs/
  website/
```

---

## Philosophy

User interfaces should behave like **physical systems**, not scripted timelines.

Gravity. Momentum. Inertia. Fields.

The browser becomes a simulation environment for UI.

---

## Author

Created by **Rohit Bagewadi**

[github.com/rxhtt](https://github.com/rxhtt) &nbsp;·&nbsp; [Portfolio](https://portfolio-rohit-teal.vercel.app)

<img src="https://github.com/rxhtt.png" width="64" style="border-radius:50%;margin-top:8px" />

---

## Contributing

Feedback, experiments, and contributions are welcome.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, force implementation guidelines, and performance requirements.

---

## License

MIT License
