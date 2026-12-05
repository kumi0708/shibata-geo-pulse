import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/shibata-geo-pulse/' : '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/three.core')) return 'three-core';
          if (id.includes('/node_modules/three/')) return 'three-addons';
          if (id.includes('/node_modules/@turf/')) return 'geospatial';
          if (id.includes('/node_modules/d3-')) return 'charts';
        },
      },
    },
  },
}));
