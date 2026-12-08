import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const command = process.argv[2];
if (!['build', 'preview', 'dev', 'check'].includes(command)) throw new Error('Unknown Astro command');
const pkg = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8'));
const child = spawn(process.execPath, [resolve('node_modules/astro', pkg.bin.astro), command, ...(['preview','dev'].includes(command) ? ['--host', '127.0.0.1', '--port', command === 'preview' ? '4322' : '4321'] : [])], {
  stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', HERO_PROTOTYPE: process.argv.includes('--prototype') ? '1' : '0' }
});
child.on('exit', code => process.exit(code ?? 1));
