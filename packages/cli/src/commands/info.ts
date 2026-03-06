/**
 * novamotion info — Print system and package info
 */
import chalk from 'chalk';

export async function infoCommand() {
    const packages = [
        { name: 'novamotion', version: '0.1.0', desc: 'Core motion engine + Scene API' },
        { name: '@novamotion/physics', version: '0.1.0', desc: 'Full physics force system' },
        { name: '@novamotion/react', version: '0.1.0', desc: 'React hooks + Motion.div' },
        { name: '@novamotion/devtools', version: '0.1.0', desc: 'Physics debugger overlay' },
        { name: '@novamotion/runtime', version: '0.1.0', desc: 'Engine bootstrapper + plugin loader' },
        { name: '@novamotion/renderer', version: '0.1.0', desc: 'DOM/CSS transform pipeline' },
        { name: '@novamotion/shared', version: '0.1.0', desc: 'Shared types and utilities' },
        { name: '@novamotion/cli', version: '0.1.0', desc: 'This CLI' },
    ];

    console.log('\n' + chalk.hex('#818cf8').bold('  NovaMotion System Info\n'));
    console.log(chalk.dim('  Node: ') + process.version);
    console.log(chalk.dim('  Platform: ') + process.platform);
    console.log();

    packages.forEach(pkg => {
        console.log(
            '  ' + chalk.bold(pkg.name) +
            chalk.dim('@') +
            chalk.hex('#06b6d4')(pkg.version) +
            chalk.dim(' — ' + pkg.desc)
        );
    });

    console.log('\n' + chalk.dim('  Docs →') + chalk.hex('#818cf8')(' https://novamotion.dev'));
    console.log(chalk.dim('  GitHub →') + chalk.hex('#818cf8')(' https://github.com/novamotion/novamotion'));
    console.log(chalk.dim('  npm →') + chalk.hex('#818cf8')(' https://npmjs.com/package/novamotion') + '\n');
}
