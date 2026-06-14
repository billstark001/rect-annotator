// vite.config.lib.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/viewer-entry.ts'),
      name: 'AnnotationViewer',
      fileName: (format) => `annotation-viewer.${format === 'es' ? 'es' : 'cjs'}.js`,
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue',
        },
      },
    },
    outDir: 'dist-lib',
    cssCodeSplit: false,
    minify: 'esbuild', // Minify rollup chunks with esbuild
  },
})
