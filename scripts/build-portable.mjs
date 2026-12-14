import { execFileSync } from 'node:child_process';
if (
  process.platform !== 'win32' ||
  process.arch !== 'x64' ||
  Number(process.versions.node.split('.')[0]) !== 24
)
  throw Error('Bu paketleyici Windows x64 ve Node.js 24 gerektirir.');
execFileSync(process.execPath, ['node_modules/next/dist/bin/next', 'build', '--webpack'], {
  stdio: 'inherit',
  env: { ...process.env, YOMIRA_PORTABLE: '1' },
});
await import('./package.mjs');
