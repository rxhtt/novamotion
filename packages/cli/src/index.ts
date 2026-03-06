#!/usr/bin/env node
/**
 * @novamotion/cli
 *
 * The NovaMotion command-line interface.
 * Scaffolds physics-native UI projects in seconds.
 *
 * Usage:
 *   npx novamotion init          → Interactive project scaffolding
 *   novamotion init my-app       → Scaffold to my-app/
 *   novamotion demo              → List and open demo components
 *   novamotion upgrade           → Show migration guide
 */

import { program } from 'commander';
import { initCommand } from './commands/init.js';
import { demoCommand } from './commands/demo.js';
import { infoCommand } from './commands/info.js';

const VERSION = '0.1.0';

program
    .name('novamotion')
    .description(
        'NovaMotion CLI — Scaffold physics-native UI projects with real spring, gravity, and magnetism.\n' +
        'No keyframes. No timelines. Just physics.'
    )
    .version(VERSION, '-v, --version', 'Print NovaMotion version');

// ── Commands ─────────────────────────────────────────────────────────────────

program
    .command('init [project-name]')
    .alias('create')
    .description('Scaffold a new NovaMotion project with interactive setup')
    .option('-t, --template <template>', 'Project template: vanilla|react|next', 'react')
    .option('--no-install', 'Skip npm install after scaffolding')
    .option('--no-git', 'Skip git init')
    .option('-y, --yes', 'Skip prompts, use defaults')
    .action(initCommand);

program
    .command('demo [name]')
    .description('Explore and open NovaMotion demo components')
    .option('-l, --list', 'List all available demos')
    .action(demoCommand);

program
    .command('info')
    .description('Print NovaMotion system info and package versions')
    .action(infoCommand);

// ── Parse ─────────────────────────────────────────────────────────────────────

program.parse();
