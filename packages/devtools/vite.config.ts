import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
    plugins: [dts({ include: ['src'] })],
    build: {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: 'NovaDevTools',
            fileName: 'index',
            formats: ['es', 'cjs'],
        },
        rollupOptions: {
            external: ['@novamotion/core', '@novamotion/physics'],
            output: {
                globals: {
                    '@novamotion/core': 'NovaCore',
                    '@novamotion/physics': 'NovaPhysics',
                },
            },
        },
        sourcemap: true,
        minify: 'esbuild',
    },
});
