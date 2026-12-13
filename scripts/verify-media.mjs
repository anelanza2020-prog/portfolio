import fs from 'node:fs';
import { createHash } from 'node:crypto';

const remoteStorage = process.argv.includes('--r2');
if (remoteStorage && fs.existsSync('.env.cloudflare') && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile('.env.cloudflare');
}

const media = JSON.parse(fs.readFileSync('src/data/public-media.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('src/data/media-manifest.json', 'utf8'));
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
const bucket = process.env.R2_BUCKET_NAME || 'portfolio-media';
if (remoteStorage && (!account || !token)) {
  throw new Error('Configure o acesso à Cloudflare para verificar as mídias no R2.');
}

const base = (process.env.PORTFOLIO_TEST_URL || 'https://portfolio.ane-lanza2020.workers.dev').replace(/\/$/, '');
const failures = [];
let cursor = 0;

async function verify(key) {
  const encoded = key.split('/').map(encodeURIComponent).join('/');
  const url = remoteStorage
    ? `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/r2/buckets/${encodeURIComponent(bucket)}/objects/${encoded}`
    : `${base}/media/${encoded}`;
  let reason = 'falha de conexão';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // The R2 API does not support HEAD. Cancel its GET body immediately after
      // receiving headers so large videos do not need to be downloaded.
      const response = await fetch(url, {
        method: remoteStorage ? 'GET' : 'HEAD',
        headers: remoteStorage ? { Authorization: `Bearer ${token}`, 'Accept-Encoding': 'identity' } : { 'Accept-Encoding': 'identity' },
        signal: AbortSignal.timeout(20000),
      });
      const length = response.headers.get('content-length');
      if (remoteStorage && response.ok && length === null && manifest[key]?.size <= 5 * 1024 * 1024) {
        // Some small files are streamed without a length header; compare their
        // contents to the manifest instead of accepting an unknown size.
        const bytes = Buffer.from(await response.arrayBuffer());
        const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
        if (bytes.length === manifest[key].size && hash === manifest[key].hash) return;
      } else {
        await response.body?.cancel();
        if (response.ok && length !== null && Number(length) === manifest[key]?.size) return;
      }
      reason = response.ok ? 'tamanho diferente do manifesto' : `HTTP ${response.status}`;
      if (response.status >= 400 && response.status < 500 && response.status !== 429) break;
    } catch {
      reason = 'falha de conexão';
    }
    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
  }
  failures.push(`${key}: ${reason}`);
}

await Promise.all(Array.from({ length: 6 }, async () => {
  while (cursor < media.length) await verify(media[cursor++]);
}));

if (failures.length) {
  console.error(`Falha na verificação de ${failures.length} mídias:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`${media.length} mídias verificadas ${remoteStorage ? 'no R2' : 'no site'}.`);
}
