#!/usr/bin/env node
/**
 * Sincroniza todos os arquivos otimizados da pasta local `media/` com o bucket Cloudflare R2 (`portfolio-media`).
 *
 * Uso:
 *   node scripts/media-sync.mjs           -> Envia apenas arquivos novos/alterados para o R2 remoto (--remote)
 *   node scripts/media-sync.mjs --local   -> Semeia o emulador local do R2 (Miniflare) para preview local
 *   node scripts/media-sync.mjs --force   -> Reenvia todos os arquivos ignorando o cache de hashes local
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const ENV_FILE = path.join(ROOT, '.env.cloudflare');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'media-manifest.json');
const MEDIA_DIR = path.join(ROOT, 'media');
const IS_LOCAL = process.argv.includes('--local');
const FORCE = process.argv.includes('--force');
const STATE_PATH = path.join(
  ROOT,
  '.wrangler',
  IS_LOCAL ? 'media-sync-state.local.json' : 'media-sync-state.remote.json'
);

if (fs.existsSync(ENV_FILE) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(ENV_FILE);
}

const BUCKET_NAME = process.env.R2_BUCKET_NAME || 'portfolio-media';
const WRANGLER_BIN = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

if (!fs.existsSync(MANIFEST_PATH)) {
  throw new Error('src/data/media-manifest.json não encontrado. Rode "npm run media:optimize" primeiro.');
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const previousState = fs.existsSync(STATE_PATH) ? JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) : {};
const nextState = { ...previousState };

const entries = Object.values(manifest);
const pending = entries.filter((item) => FORCE || previousState[item.key] !== item.hash);

if (pending.length === 0) {
  console.log(`R2 (${IS_LOCAL ? 'local' : 'remoto'}) já está 100% sincronizado (${entries.length} arquivos).`);
  process.exit(0);
}

console.log(`Enviando ${pending.length} de ${entries.length} arquivos para o bucket R2 "${BUCKET_NAME}" (${IS_LOCAL ? 'local' : 'remoto'})...`);

const env = {
  ...process.env,
  XDG_CONFIG_HOME: path.join(ROOT, '.wrangler', 'xdg'),
};

async function uploadOne(item, index) {
  const localFile = path.join(MEDIA_DIR, item.key);
  if (!fs.existsSync(localFile)) {
    throw new Error(`Arquivo local ausente: ${localFile}`);
  }

  const cacheControl = 'public, max-age=3600';

  const args = [
    'r2',
    'object',
    'put',
    `${BUCKET_NAME}/${item.key}`,
    '--file',
    localFile,
    '--content-type',
    item.contentType,
    '--cache-control',
    cacheControl,
    IS_LOCAL ? '--local' : '--remote',
  ];

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await execFileAsync(process.execPath, [WRANGLER_BIN, ...args], {
        env,
        maxBuffer: 10 * 1024 * 1024,
      });
      nextState[item.key] = item.hash;
      console.log(`[${index + 1}/${pending.length}] OK: ${item.key} (${(item.size / 1024).toFixed(1)} KB)`);
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, attempt * 1500));
      }
    }
  }
  throw lastErr;
}

const CONCURRENCY = 4;
let cursor = 0;

async function worker() {
  while (cursor < pending.length) {
    const idx = cursor++;
    await uploadOne(pending[idx], idx);
  }
}

try {
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
} finally {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(nextState, null, 2) + '\n', 'utf8');
}

console.log(`Sincronização R2 concluída com sucesso (${pending.length} arquivos enviados).`);
