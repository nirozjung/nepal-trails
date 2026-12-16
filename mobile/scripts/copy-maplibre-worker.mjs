// maplibre-gl (web) runs its heavy work in a Web Worker. Expo's bundler can't bundle that worker,
// so we serve it as a static file from /public and point maplibre at it (see TrailMap.web.tsx).
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

const source = 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs';
if (existsSync(source)) {
  mkdirSync('public', { recursive: true });
  copyFileSync(source, 'public/maplibre-gl-worker.mjs');
  console.log('Copied maplibre-gl worker to public/');
}
