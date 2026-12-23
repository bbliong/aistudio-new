import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {assetAliases, assetPath} from './tools/asset-paths.mjs';

const REPO_ROOT = path.resolve(__dirname, '../..');
const SIBLING_MOUNTS = ['references', 'blender', 'project'] as const;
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
      // Keep exported asset URLs consistent with the static preview server.
      {
        name: 'serve-repo-sibling-mounts',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = decodeURIComponent((req.url || '/').split('?')[0]);
            if (rawUrl === '/') req.url = '/showcase-karakter.html' + (req.url || '/').slice(1);
            const rel = rawUrl.replace(/^\/+/, '');
            const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
            if (!mount) {
              next();
              return;
            }
            const source = assetPath(rel);
            const target = path.resolve(REPO_ROOT, source);
            const root = path.join(REPO_ROOT, source === rel ? mount : source.split('/')[0]);
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
              next();
              return;
            }
            const ext = path.extname(target).toLowerCase();
            res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
            fs.createReadStream(target).pipe(res);
          });
        },
      },
      // Copy unbundled showcase and reference assets for production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const localDirs = ['engine', 'studio', 'vendor'];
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
          for (const [url, source] of Object.entries(assetAliases)) {
            fs.cpSync(path.join(REPO_ROOT, source), path.join(distDir, url), {recursive: true});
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
