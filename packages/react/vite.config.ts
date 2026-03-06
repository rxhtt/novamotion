import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
    plugins: [dts({ include: ['src'] })],
    build: {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: 'NovaReact',
            fileName: 'index',
            formats: ['es', 'cjs'],
        },
        rollupOptions: {
            external: ['react', 'react-dom', '@novamotion/core', '@novamotion/physics'],
            output: {
                globals: {
                    react: 'React',
                    'react-dom': 'ReactDOM',
                    '@novamotion/core': 'NovaCore',
                    '@novamotion/physics': 'NovaPhysics',
                },
            },
        },
        sourcemap: true,
        minify: 'esbuild',
    },
});
