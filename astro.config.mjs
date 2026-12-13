// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

/** @type {Record<string, string>} */
const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
};

/** @returns {import('vite').Plugin} */
function localR2DevMiddleware() {
  return {
    name: 'local-r2-media-dev',
    configureServer(server) {
      server.middlewares.use('/media', (req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          return next();
        }
        const cleanPath = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
        if (!cleanPath || cleanPath.includes('..')) return next();

        const mediaRoot = path.resolve(process.cwd(), 'media');
        const filePath = path.resolve(mediaRoot, cleanPath);
        if (!filePath.startsWith(mediaRoot + path.sep) || !fs.existsSync(filePath)) {
          return next();
        }

        const stat = fs.statSync(filePath);
        if (!stat.isFile()) return next();

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
        const urlObj = new URL(req.url, 'http://localhost');
        const download = urlObj.searchParams.get('download');

        res.setHeader('Content-Type', contentType);
        res.setHeader('Accept-Ranges', 'bytes');
        if (download) {
          res.setHeader('Content-Disposition', `attachment; filename="${download.replace(/["\r\n]/g, '')}"`);
        }

        const rangeHeader = req.headers.range;
        if (rangeHeader) {
          const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
          if (match) {
            const start = Number.parseInt(match[1], 10);
            const end = match[2] ? Math.min(stat.size - 1, Number.parseInt(match[2], 10)) : stat.size - 1;
            if (start <= end && start < stat.size) {
              res.statusCode = 206;
              res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
              res.setHeader('Content-Length', end - start + 1);
              if (req.method === 'HEAD') return res.end();
              return fs.createReadStream(filePath, { start, end }).pipe(res);
            }
          }
        }

        res.statusCode = 200;
        res.setHeader('Content-Length', stat.size);
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://portfolio.ane-lanza2020.workers.dev',
  integrations: [mdx(), sitemap()],
  adapter: cloudflare({
    imageService: 'compile',
    platformProxy: {
      enabled: true,
    },
  }),
  vite: {
    plugins: [localR2DevMiddleware()],
    server: {
      watch: { ignored: ['**/_raw/**', '**/media/**', '**/media-inbox/**', '**/.wrangler/**'] },
    },
  },
});
