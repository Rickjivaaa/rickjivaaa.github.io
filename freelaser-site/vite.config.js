import { defineConfig } from 'vite';
// base relativo: o build funciona em qualquer pasta (ex.: rickjivaaa.github.io/freelaser/)
export default defineConfig({ base: './', build: { outDir: '../freelaser', emptyOutDir: true } });
