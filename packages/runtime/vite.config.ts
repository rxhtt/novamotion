import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
    plugins: [dts({ include: ['src'] })],
    build: {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: 'NovaRuntime',
            fileName: 'index',
            formats: ['es', 'cjs'],
        },
        rollupOptions: {
            external: [
                '@novamotion/shared',
                '@novamotion/physics',
                '@novamotion/core',
                '@novamotion/renderer',
            ],
            output: {
                globals: {
                    '@novamotion/shared': 'NovaShared',
                    '@novamotion/physics': 'NovaPhysics',
                    '@novamotion/core': 'NovaCore',
                    '@novamotion/renderer': 'NovaRenderer',
                },
            },
        },
        sourcemap: true,
        minify: 'esbuild',
    },
});
