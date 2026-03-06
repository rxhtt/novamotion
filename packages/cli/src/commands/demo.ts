/**
 * novamotion demo — Browse and open demo components
 */
import chalk from 'chalk';

interface DemoOptions {
    list: boolean;
}

const DEMOS = [
    {
        id: 'magnetic-cards',
        name: 'Magnetic Cards',
        description: 'Cursor magnetism + spring return on card grid',
        file: 'playground/demos/magnetic-nav.html',
        tags: ['magnet', 'spring', 'cursor'],
    },
    {
        id: 'universe-ui',
        name: 'Universe UI',
        description: 'Every element becomes a particle — cursor = gravity well',
        file: 'playground/demos/universe.html',
        tags: ['particles', 'gravity', 'orbit', 'attraction'],
    },
    {
        id: 'ai-workspace',
        name: 'AI Workspace',
        description: 'Physics-driven AI dashboard with floating panels',
        file: 'playground/demos/ai-workspace.html',
        tags: ['layout', 'spring', 'panels'],
    },
    {
        id: 'gravity-field',
        name: 'Gravity Field',
        description: 'Particle simulation — click to spawn, gravity modes',
        file: 'playground/index.html#demo',
        tags: ['gravity', 'particles', 'simulation'],
    },
    {
        id: 'gravity-grid',
        name: 'Gravity Grid',
        description: '12 UI elements across 5 switchable field modes with live physics HUD',
        file: 'playground/demos/gravity-grid.html',
        tags: ['fields', 'grid', 'spring', 'vortex'],
    },
    {
        id: 'benchmark',
        name: 'Benchmark',
        description: 'NovaMotion physics simulation vs spring animation — side by side',
        file: 'playground/demos/benchmark.html',
        tags: ['benchmark', 'performance', 'comparison'],
    },
];


export async function demoCommand(name: string | undefined, options: DemoOptions) {
    if (options.list || !name) {
        console.log('\n' + chalk.hex('#818cf8').bold('  NovaMotion Demos\n'));
        console.log(chalk.dim('  Run: ') + chalk.cyan('npm run dev') + chalk.dim(' in the playground/ directory\n'));

        DEMOS.forEach((demo, i) => {
            console.log(
                chalk.dim(`  ${i + 1}. `) +
                chalk.bold(demo.name) + ' ' +
                chalk.dim(`[${demo.id}]`)
            );
            console.log(chalk.dim(`     ${demo.description}`));
            console.log(
                chalk.dim('     Tags: ') +
                demo.tags.map(t => chalk.hex('#818cf8')(t)).join(chalk.dim(', '))
            );
            if (i < DEMOS.length - 1) console.log();
        });

        console.log('\n' + chalk.dim('  Playground → ') + chalk.hex('#06b6d4')('http://localhost:3000'));
        console.log(chalk.dim('  All demos → ') + chalk.hex('#06b6d4')('http://localhost:3000/#showcase') + '\n');
        return;
    }

    const demo = DEMOS.find(d => d.id === name || d.name.toLowerCase().includes(name.toLowerCase()));
    if (!demo) {
        console.log(chalk.red(`\n  Demo "${name}" not found.\n`));
        console.log(`  Run ${chalk.cyan('novamotion demo --list')} to see all demos.\n`);
        return;
    }

    console.log(`\n  ${chalk.hex('#818cf8').bold(demo.name)}`);
    console.log(chalk.dim(`  ${demo.description}\n`));
    console.log(chalk.dim('  File: ') + chalk.cyan(demo.file));
    console.log(chalk.dim('  Tags: ') + demo.tags.map(t => chalk.hex('#818cf8')(t)).join(', ') + '\n');
}
