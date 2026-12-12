import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

// Local credentials are optional; CI can provide scoped credentials via its environment.
if (fs.existsSync('.env.cloudflare') && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile('.env.cloudflare');
}

const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'deploy'], {
  stdio: 'inherit',
  env: process.env,
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
