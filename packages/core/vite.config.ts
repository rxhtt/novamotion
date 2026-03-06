import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
    plugins: [dts({ include: ['src'] })],
    build: {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: 'NovaCore',
            fileName: 'index',
            formats: ['es', 'cjs'],
        },
        rollupOptions: {
            external: ['@novamotion/physics'],
            output: {
                globals: {
                    '@novamotion/physics': 'NovaPhysics',
                },
            },
        },
        sourcemap: true,
        minify: 'esbuild',
    },
});
