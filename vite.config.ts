import { defineConfig } from 'vite';
import type { Connect, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/* Unity builds under /game-builds/ are stored Brotli-compressed. In production
   vercel.json names the encoding; this does the same for dev and preview. */
const TYPES: Record<string, string> = {
  js: 'application/javascript',
  wasm: 'application/wasm',
  data: 'application/octet-stream',
};
const gameBuildHeaders: Connect.NextHandleFunction = (req, res, next) => {
  const ext = /^\/game-builds\/.*\.(js|wasm|data)\.br(?:\?|$)/.exec(req.url ?? '')?.[1];
  if (ext) {
    res.setHeader('Content-Encoding', 'br');
    res.setHeader('Content-Type', TYPES[ext]);
  }
  next();
};
const gameBuilds: Plugin = {
  name: 'game-build-headers',
  configureServer: (server) => void server.middlewares.use(gameBuildHeaders),
  configurePreviewServer: (server) => void server.middlewares.use(gameBuildHeaders),
};

export default defineConfig({
  plugins: [react(), gameBuilds],
  build: { outDir: 'dist', sourcemap: false },
});
