import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const media = JSON.parse(await readFile('src/data/public-media.json', 'utf8'));
const manifest = JSON.parse(await readFile('src/data/media-manifest.json', 'utf8'));
const target = 'projects/visuais/distribuicao-01.webp';
assert(media.includes(target), 'A imagem usada no teste deve estar publicada');

async function exercise(permanentFailure) {
  let attempts = 0;
  const server = createServer((request, response) => {
    const key = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice('/media/'.length));
    if (!manifest[key]) {
      response.writeHead(404).end();
      return;
    }
    if (key === target && (++attempts === 1 || permanentFailure)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Length': manifest[key].size }).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}`;
    const child = spawn(process.execPath, ['scripts/verify-media.mjs'], {
      env: { ...process.env, PORTFOLIO_TEST_URL: url },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', data => { output += data; });
    child.stderr.on('data', data => { output += data; });
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    if (permanentFailure) {
      assert.equal(code, 1, 'Uma mídia realmente ausente deve reprovar a verificação');
      assert.equal(attempts, 5);
      assert.match(output, /distribuicao-01\.webp: HTTP 404/);
    } else {
      assert.equal(code, 0, `Uma falha transitória deve ser recuperada: ${output}`);
      assert.equal(attempts, 2);
    }
  } finally {
    server.closeIdleConnections?.();
    await new Promise(resolve => server.close(resolve));
  }
}

await exercise(false);
await exercise(true);
console.log('Verificação de mídia: recuperação de 404 transitório e rejeição de mídia ausente OK.');
