import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { glslStrip } from './scripts/glsl-strip.ts';
import { prerender } from './scripts/prerender.ts';
import { threeCatalog } from './scripts/three-catalog.ts';
import { threeShaders } from './scripts/three-shaders.ts';

export default defineConfig({
  plugins: [react(), threeCatalog(), threeShaders(), glslStrip(), prerender()],
  build: {
    // Every browser that can draw the scene supports <link rel="modulepreload">, so the shell
    // does not carry Vite's polyfill for it.
    modulePreload: { polyfill: false },
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
