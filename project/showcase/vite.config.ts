import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const REPO_ROOT = path.resolve(__dirname, '../..');
const SIBLING_MOUNTS = ['shared', 'references', 'blender', 'project'] as const;
const MIME_BY_EXT: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
  '.webm': 'video/webm',
  '.srt': 'text/plain; charset=utf-8',
};

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Serves sibling repo mounts (/shared, /references, /blender) during dev
      // so workflow rig-gambar (2D Canvas & preview Three.js) reads shared assets without duplicating files.
      {
        name: 'serve-repo-sibling-mounts',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = decodeURIComponent((req.url || '/').split('?')[0]);
            const rel = rawUrl.replace(/^\/+/, '');
            const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
            if (!mount) {
              next();
              return;
            }
            const target = path.resolve(REPO_ROOT, rel);
            if (!target.startsWith(path.join(REPO_ROOT, mount)) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
              next();
              return;
            }
            const ext = path.extname(target).toLowerCase();
            res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
            fs.createReadStream(target).pipe(res);
          });
        },
      },
      // Copies unbundled studio/shared/reference assets into dist/ for production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const localDirs = ['src/assets', 'scenes', 'engine', 'studio'];
          for (const rel of localDirs) {
            const srcPath = path.resolve(__dirname, rel);
            const destPath = path.resolve(distDir, rel);
            if (fs.existsSync(distDir) && fs.existsSync(srcPath)) {
              fs.cpSync(srcPath, destPath, {recursive: true, force: true});
            }
          }
          const siblingDirs = ['project/showcase/animations', 'project/showcase/backgrounds', 'project/showcase/characters', 'project/showcase/scenes', 'references/characters', 'references/backgrounds'];
          for (const rel of siblingDirs) {
            const srcPath = path.resolve(REPO_ROOT, rel);
            const destPath = path.resolve(distDir, rel);
            if (fs.existsSync(distDir) && fs.existsSync(srcPath)) {
              fs.cpSync(srcPath, destPath, {
                recursive: true,
                force: true,
                filter: (p) => !/(?:^|[\\/])(node_modules|dist)(?:[\\/]|$)|\.(blend1?|mp4)$/i.test(p),
              });
            }
          }
          const blenderCharsSrc = path.resolve(REPO_ROOT, 'blender/characters');
          const blenderCharsDest = path.resolve(distDir, 'blender/characters');
          if (fs.existsSync(distDir) && fs.existsSync(blenderCharsSrc)) {
            fs.cpSync(blenderCharsSrc, blenderCharsDest, {
              recursive: true,
              force: true,
              filter: (p) => !/\.(blend1?|mp4)$/i.test(p),
            });
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: path.resolve(__dirname, 'showcase-karakter.html'),
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      fs: {
        allow: [__dirname, REPO_ROOT],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
