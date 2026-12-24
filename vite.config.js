import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Výsledkom je jediný dist/index.html, ktorý sa dá otvoriť alebo nahrať kamkoľvek.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { target: 'es2022', chunkSizeWarningLimit: 4000 } });
