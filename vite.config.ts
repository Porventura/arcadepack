import { defineConfig } from 'vite';

// Using relative base './' ensures the build works both locally
// and when hosted under any GitHub Pages subpath (e.g. /jogos-arcade/).
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
