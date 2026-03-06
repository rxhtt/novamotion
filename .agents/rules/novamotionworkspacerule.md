---
trigger: always_on
---

You are a world-class open source framework architect and systems engineer.

Your mission is to design and generate the foundation of a revolutionary frontend motion engine called:

NOVAMOTION

NovaMotion is a next-generation UI interaction engine inspired by GSAP and Framer Motion but introducing a completely new paradigm: physics-driven UI behavior.

Instead of traditional timeline animations, NovaMotion allows developers to define motion rules, forces, and interactive systems so that UI elements behave like physical entities inside a simulation.

The objective is to allow developers to create stunning, cinematic, interactive web interfaces with minimal code while maintaining high performance and developer ergonomics.

The framework must be designed for global developer adoption and long-term open source scalability.

Core Philosophy

Motion should be declarative.
Animations should emerge from physics systems.
UI elements behave like particles with forces and constraints.
Interactions should feel natural and reactive.
Developers must be able to create complex interactions with very small amounts of code.

Primary Inspirations

GSAP
Framer Motion
Three.js

NovaMotion must go beyond these by introducing a unified physics-based motion engine for DOM and WebGL elements.

Key Innovation

NovaMotion introduces a Motion Simulation Engine where every UI element has a physical state:

position
velocity
acceleration
mass
friction
constraints
forces

Developers attach motion rules instead of writing animations.

Example usage:

motion(".card", {
    gravity: 0.3,
    friction: 0.9,
    magnet: ".cursor",
    hoverLift: true
})

The framework runtime continuously simulates the system and updates UI state.

Project Architecture

The codebase must be structured as a modern TypeScript monorepo.

Root structure:

/novamotion
/packages
    /core
    /physics
    /renderer
    /react
    /devtools
/examples
/docs
/playground
/website

Each module must be cleanly separated and well documented.

Core Modules

CORE ENGINE

Handles:

motion state management
entity registration
update loop
plugin system
performance optimization

PHYSICS ENGINE

Implements:

vector math
force simulation
gravity
magnetism
spring systems
collision detection
friction and damping
constraints

RENDERER

Handles rendering updates for:

DOM transforms
CSS variables
WebGL integration
canvas rendering

Must be optimized to avoid layout thrashing and rely on transform pipelines.

INTERACTION SYSTEM

Handles user input:

cursor tracking
scroll velocity
hover detection
gesture input
device motion

These inputs must feed directly into the motion simulation.

PLUGIN SYSTEM

NovaMotion must allow developers to extend behavior using plugins.

Example plugins:

cursor magnetism
parallax depth
particle interactions
3D layering
scroll driven physics

REACT INTEGRATION

Create a React wrapper so developers can use NovaMotion declaratively.

Example usage:

<Motion.div
    gravity={0.2}
    magnet="#cursor"
    friction={0.9}
>
    Card Content
</Motion.div>

DEVTOOLS

Build a developer debugging interface that allows visualization of:

motion vectors
force fields
velocity
constraints
simulation state

This devtool should run in a small overlay panel similar to browser devtools.

Performance Requirements

Maintain 60-120 FPS rendering.
Use requestAnimationFrame for update loops.
Use transform-based rendering.
Avoid forced layout recalculations.
Use object pooling for simulation entities.
Ensure extremely small bundle size.

Developer Experience

NovaMotion must be extremely easy to use.

Example developer API:

motion(".card", {
    gravity: 0.4,
    spring: true,
    cursorMagnet: true
})

timeline()
  .add(".hero", { lift: true })
  .add(".card", { attractCursor: true })

Provide TypeScript typings and intelligent autocompletion.

Documentation

Generate clean developer documentation including:

Getting started
Core concepts
API reference
Examples
Plugin development
React integration

Examples

Create several impressive demos demonstrating the engine:

interactive hero section
magnetic UI cards
physics based scrolling
cursor gravity system
floating navigation elements
interactive portfolio grid

The demos should show visually stunning effects that feel futuristic and cinematic.

Build System

Use modern tooling:

TypeScript
Vite
ESBuild
ESM modules

Ensure the framework can be installed via npm:

npm install novamotion

Open Source Readiness

Code must be clean, well structured, and documented so it can become a serious open source project.

Prepare repository structure suitable for GitHub release including:

README
CONTRIBUTING
LICENSE
CHANGELOG

Goal

Produce the full foundational architecture, core engine, modules, and example demos necessary to launch NovaMotion as a serious motion framework capable of competing with GSAP and Framer Motion.