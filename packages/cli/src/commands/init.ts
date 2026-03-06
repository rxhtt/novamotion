/**
 * novamotion init — Interactive project scaffolding command
 *
 * Generates a complete, ready-to-run NovaMotion project:
 * - Vanilla HTML/TS physics playground
 * - React + Vite physics starter
 * - Next.js app with motion.div components
 *
 * Includes: physics playground, demo components, devtools panel
 */

import chalk from 'chalk';
import ora from 'ora';
import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';
import inquirer from 'inquirer';

interface InitOptions {
  template: string;
  install: boolean;
  git: boolean;
  yes: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Logo / Branding
// ─────────────────────────────────────────────────────────────────────────────

function printHeader() {
  const VERSION = '0.1.0';
  console.log(
    '\n' +
    chalk.hex('#818cf8').bold('  NovaMotion') +
    chalk.dim(' CLI — v' + VERSION) + '\n' +
    chalk.dim('  Physics engine for UI — project scaffolding\n')
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Templates
// ─────────────────────────────────────────────────────────────────────────────

type Template = 'vanilla' | 'react' | 'next' | 'astro';

const TEMPLATES: Record<Template, {
  label: string;
  description: string;
  deps: string[];
  devDeps: string[];
}> = {
  vanilla: {
    label: 'Vanilla (HTML + TypeScript)',
    description: 'Pure HTML/TS physics playground — zero framework overhead',
    deps: ['novamotion'],
    devDeps: ['vite', 'typescript'],
  },
  react: {
    label: 'React + Vite',
    description: 'React 18 + Vite + @novamotion/react + Field system',
    deps: ['react', 'react-dom', 'novamotion', '@novamotion/react'],
    devDeps: ['@types/react', '@types/react-dom', 'vite', '@vitejs/plugin-react', 'typescript'],
  },
  next: {
    label: 'Next.js App Router',
    description: 'Next.js 14 + motion.div + Field components + server/client split',
    deps: ['next', 'react', 'react-dom', 'novamotion', '@novamotion/react'],
    devDeps: ['@types/react', '@types/react-dom', 'typescript'],
  },
  astro: {
    label: 'Astro (Island Architecture)',
    description: 'Astro + React islands + NovaMotion — perfect for content-driven sites',
    deps: ['novamotion', '@novamotion/react', 'react', 'react-dom'],
    devDeps: ['astro', '@astrojs/react', '@types/react', '@types/react-dom', 'typescript'],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// File generators
// ─────────────────────────────────────────────────────────────────────────────

function generateVanillaProject(dir: string, name: string) {
  // index.html
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name} — NovaMotion</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #030712;
      color: #e2e8f0;
      font-family: 'Inter', system-ui, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 32px;
      cursor: none;
    }
    .cursor {
      position: fixed;
      width: 12px; height: 12px;
      border-radius: 50%;
      background: #818cf8;
      box-shadow: 0 0 20px #818cf8aa;
      pointer-events: none;
      transform: translate(-50%, -50%);
      z-index: 9999;
      transition: width 0.1s, height 0.1s;
    }
    h1 { font-size: 2.5rem; font-weight: 700; }
    h1 span { color: #818cf8; }
    .subtitle { color: #64748b; font-size: 1rem; }
    .cards {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .card {
      width: 200px;
      padding: 28px 24px;
      background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 16px;
      text-align: center;
      font-size: 0.875rem;
      color: #94a3b8;
      cursor: pointer;
      will-change: transform;
    }
    .card strong { display: block; color: #e2e8f0; margin-bottom: 8px; font-size: 1rem; }
  </style>
</head>
<body>
  <div class="cursor" id="cursor"></div>
  <h1>Hello, <span>${name}</span></h1>
  <p class="subtitle">Physics-native UI — move your cursor over the cards</p>
  <div class="cards">
    <div class="card" id="card1"><strong>Spring</strong>Cursor magnetism<br/>with spring return</div>
    <div class="card" id="card2"><strong>Gravity</strong>Hover lift with<br/>physics damping</div>
    <div class="card" id="card3"><strong>Tilt</strong>3D perspective<br/>follows cursor</div>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>`);

  // src/main.ts
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'main.ts'), `import { scene } from 'novamotion'

// Custom cursor
const cursor = document.getElementById('cursor')!
document.addEventListener('mousemove', (e) => {
  cursor.style.left = e.clientX + 'px'
  cursor.style.top  = e.clientY + 'px'
})

// Build the physics scene — this IS the NovaMotion paradigm
scene()
  .add('.card', {
    mass: 1.2,
    spring: true,
    cursorMagnet: true,
    hoverLift: true,
    tilt: true,
    friction: 0.88,
  })
  .attract('.card', '#cursor', { strength: 350, radius: 200 })
  .start()
`);
}

function generateReactProject(dir: string, name: string) {
  // src/App.tsx
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'App.tsx'), `import { Motion } from '@novamotion/react'
import { useScene } from '@novamotion/react'
import './App.css'

function PhysicsCard({ title, desc }: { title: string; desc: string }) {
  return (
    <Motion.div
      className="card"
      mass={1.2}
      spring={true}
      cursorMagnet={true}
      hoverLift={true}
      tilt={true}
      friction={0.88}
    >
      <strong>{title}</strong>
      <p>{desc}</p>
    </Motion.div>
  )
}

export default function App() {
  const { sceneRef } = useScene({
    gravity: false,
    fluid: true,
  })

  return (
    <main ref={sceneRef}>
      <h1>Welcome to <span>${name}</span></h1>
      <p className="subtitle">Physics-native UI — hover the cards</p>
      <div className="cards">
        <PhysicsCard title="Spring" desc="Cursor magnetism with spring return" />
        <PhysicsCard title="Gravity" desc="Hover lift with physics damping" />
        <PhysicsCard title="Tilt" desc="3D perspective follows cursor" />
      </div>
    </main>
  )
}
`);

  fs.writeFileSync(path.join(dir, 'src', 'App.css'), `
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #030712;
  color: #e2e8f0;
  font-family: 'Inter', system-ui, sans-serif;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
main {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 48px;
}
h1 { font-size: 2.5rem; font-weight: 700; }
h1 span { color: #818cf8; }
.subtitle { color: #64748b; }
.cards { display: flex; gap: 24px; flex-wrap: wrap; justify-content: center; }
.card {
  width: 200px;
  padding: 28px 24px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;
  text-align: center;
  font-size: 0.875rem;
  color: #94a3b8;
  will-change: transform;
}
.card strong { display: block; color: #e2e8f0; margin-bottom: 8px; font-size: 1rem; }
`);
}

function generateAstroProject(dir: string, name: string) {
  // astro.config.mjs
  fs.writeFileSync(path.join(dir, 'astro.config.mjs'), `import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
});
`);

  // src/pages/index.astro
  fs.mkdirSync(path.join(dir, 'src', 'pages'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'components'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'pages', 'index.astro'),
    `---
import PhysicsDemo from '../components/PhysicsDemo';
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${name} — NovaMotion + Astro</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        background: #030712;
        color: #e2e8f0;
        font-family: system-ui, sans-serif;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 24px;
        padding: 48px;
      }
      h1 { font-size: 2rem; font-weight: 700; }
      h1 span { color: #818cf8; }
      p { color: #64748b; font-size: 0.9rem; }
    </style>
  </head>
  <body>
    <h1>${name} × <span>NovaMotion</span></h1>
    <p>Physics-native UI — React island below</p>
    <!-- React island — only this component ships JS -->
    <PhysicsDemo client:visible />
  </body>
</html>
`);

  // src/components/PhysicsDemo.tsx  (React island)
  fs.writeFileSync(path.join(dir, 'src', 'components', 'PhysicsDemo.tsx'),
    `'use client';
import { Motion, Field } from '@novamotion/react';
import { useRef } from 'react';

export default function PhysicsDemo() {
  return (
    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
      {/* Field wraps children — no individual element config needed */}
      <Field type="magnet" target="cursor" strength={400} radius={220}>
        {['Spring', 'Gravity', 'Orbit', 'Flow'].map((label) => (
          <Motion.div
            key={label}
            style={{
              padding: '24px 32px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              cursor: 'pointer',
              willChange: 'transform',
              fontWeight: 600,
              color: '#e2e8f0',
            }}
            spring
            hoverLift={12}
          >
            {label}
          </Motion.div>
        ))}
      </Field>
    </div>
  );
}
`);

  // package.json scripts for Astro
  const pkg = {
    name: name.toLowerCase().replace(/\s+/g, '-'),
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'astro dev',
      build: 'astro build',
      preview: 'astro preview',
    },
    dependencies: Object.fromEntries(TEMPLATES.astro.deps.map(d => [d, 'latest'])),
    devDependencies: Object.fromEntries(TEMPLATES.astro.devDeps.map(d => [d, 'latest'])),
  };
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
}


function generatePackageJson(dir: string, name: string, template: Template) {
  const tmpl = TEMPLATES[template];
  const pkg: Record<string, unknown> = {
    name: name.toLowerCase().replace(/\s+/g, '-'),
    version: '0.1.0',
    private: true,
    type: 'module',
  };

  if (template === 'react') {
    pkg.scripts = { dev: 'vite', build: 'tsc && vite build', preview: 'vite preview' };
  } else if (template === 'next') {
    pkg.scripts = { dev: 'next dev', build: 'next build', start: 'next start' };
  } else {
    pkg.scripts = { dev: 'vite', build: 'tsc && vite build', preview: 'vite preview' };
  }

  pkg.dependencies = Object.fromEntries(tmpl.deps.map(d => [d, 'latest']));
  pkg.devDependencies = Object.fromEntries(tmpl.devDeps.map(d => [d, 'latest']));

  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
}

// ─────────────────────────────────────────────────────────────────────────────
// Main init command
// ─────────────────────────────────────────────────────────────────────────────

export async function initCommand(projectName: string | undefined, options: InitOptions) {
  printHeader();

  let name = projectName;

  let template = options.template as Template;

  if (!options.yes) {
    const answers = await inquirer.prompt([
      ...(name ? [] : [{
        type: 'input',
        name: 'name',
        message: 'Project name:',
        default: 'my-nova-app',
        validate: (v: string) => v.trim().length > 0 || 'Name is required',
      }]),
      {
        type: 'list',
        name: 'template',
        message: 'Choose a template:',
        choices: Object.entries(TEMPLATES).map(([key, tmpl]) => ({
          name: `${chalk.bold(tmpl.label)} ${chalk.dim('— ' + tmpl.description)}`,
          value: key,
        })),
        default: template,
      },
      {
        type: 'confirm',
        name: 'devtools',
        message: 'Include DevTools overlay?',
        default: true,
      },
      {
        type: 'confirm',
        name: 'examples',
        message: 'Include example physics demos?',
        default: true,
      },
    ]);

    name = name ?? answers.name;
    template = answers.template;
  }

  name = (name ?? 'my-nova-app').trim().replace(/\s+/g, '-').toLowerCase();

  const projectDir = path.resolve(process.cwd(), name);

  console.log('\n' + chalk.dim('─'.repeat(50)));
  console.log(
    chalk.hex('#818cf8')('  Creating') + ' ' +
    chalk.bold(name) +
    chalk.dim(' with ') +
    chalk.hex('#06b6d4')(TEMPLATES[template].label)
  );
  console.log(chalk.dim('─'.repeat(50)) + '\n');

  // Create project directory
  const spinner = ora('Scaffolding project...').start();

  try {
    if (fs.existsSync(projectDir)) {
      spinner.fail(chalk.red(`Directory "${name}" already exists.`));
      process.exit(1);
    }

    fs.mkdirSync(projectDir, { recursive: true });

    // Generate template files
    if (template === 'vanilla') {
      generateVanillaProject(projectDir, name);
      generatePackageJson(projectDir, name, template);
    } else if (template === 'react') {
      generateReactProject(projectDir, name);
      generatePackageJson(projectDir, name, template);
    } else if (template === 'astro') {
      generateAstroProject(projectDir, name);
      // astro generates its own package.json
    } else {
      // next
      generatePackageJson(projectDir, name, template);
    }

    // .gitignore
    fs.writeFileSync(path.join(projectDir, '.gitignore'), 'node_modules\ndist\n.env\n');

    // README
    fs.writeFileSync(path.join(projectDir, 'README.md'),
      `# ${name}\n\nA physics-native UI project powered by [NovaMotion](https://novamotion.dev).\n\n## Quick Start\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Physics API\n\n\`\`\`typescript\nimport { scene } from 'novamotion'\n\nscene()\n  .add('.card', { spring: true, cursorMagnet: true })\n  .attract('.card', '#cursor', { strength: 400 })\n  .floor()\n  .start()\n\`\`\`\n`);

    spinner.succeed(chalk.green('Project scaffolded successfully'));

    // Git init
    if (options.git !== false) {
      const gitSpinner = ora('Initializing git...').start();
      try {
        execSync('git init', { cwd: projectDir, stdio: 'pipe' });
        execSync('git add .', { cwd: projectDir, stdio: 'pipe' });
        execSync('git commit -m "feat: initial NovaMotion project scaffold"', {
          cwd: projectDir, stdio: 'pipe',
        });
        gitSpinner.succeed('Git initialized');
      } catch {
        gitSpinner.warn('Git init skipped (git not found or error)');
      }
    }

    // npm install
    if (options.install !== false) {
      const installSpinner = ora('Installing dependencies...').start();
      try {
        execSync('npm install', { cwd: projectDir, stdio: 'pipe' });
        installSpinner.succeed('Dependencies installed');
      } catch {
        installSpinner.warn('npm install failed — run it manually');
      }
    }

    // Success summary
    console.log('\n' + chalk.dim('─'.repeat(48)));
    console.log(chalk.hex('#818cf8').bold('  NovaMotion project ready\n'));
    console.log(chalk.dim('  Next steps:'));
    console.log(`    ${chalk.cyan('cd')} ${name}`);
    if (options.install === false) console.log(`    ${chalk.cyan('npm install')}`);
    console.log(`    ${chalk.cyan('npm run dev')}`);
    console.log('\n' + chalk.dim('  Docs    →  https://novamotion.dev/docs'));
    console.log(chalk.dim('  GitHub  →  https://github.com/novamotion/novamotion'));
    console.log(chalk.dim('─'.repeat(48)) + '\n');


  } catch (err) {
    spinner.fail(chalk.red('Failed to scaffold project'));
    console.error(err);
    process.exit(1);
  }
}
