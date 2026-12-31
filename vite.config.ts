import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
export default defineConfig({ plugins: [react()], build: { outDir: 'dist/client', target: ['chrome79', 'safari13'] } /* تلفازات ذكية قديمة */, server: { proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true } } } });
