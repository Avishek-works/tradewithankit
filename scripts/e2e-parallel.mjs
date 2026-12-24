/**
 * Runs scripts/e2e.mjs as four processes side by side against one server: node scripts/e2e-parallel.mjs [baseUrl]
 * Start the server with raised limits (see e2e.mjs), including SUBMIT_LIMIT_PER_MINUTE=1000.
 */
import { spawn } from 'node:child_process';

const N = 4;
const runs = Array.from({ length: N }, (_, i) => new Promise((done) => {
  let out = '';
  const p = spawn(process.execPath, ['scripts/e2e.mjs', ...process.argv.slice(2)], { env: { ...process.env, E2E_PART: `${i + 1}/${N}`, E2E_NO_PACE: '1' } });
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => done({ out, code }));
}));
const all = await Promise.all(runs);
const lines = all.flatMap((r) => r.out.split('\n'));
const pass = lines.filter((l) => l.startsWith('PASS')).length;
const fail = lines.filter((l) => l.startsWith('FAIL')).length;
if (process.env.VERBOSE) console.log(lines.join('\n'));
else all.forEach((r, i) => r.code && console.log(`part ${i + 1}:\n${r.out.split('\n').filter((l) => !l.startsWith('PASS')).join('\n')}`));
console.log(`${pass}/${pass + fail} passed`);
process.exit(all.some((r) => r.code) ? 1 : 0);
