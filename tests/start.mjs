import { execFileSync, spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
process.env.DATABASE_URL = 'file:./e2e.db';
process.env.YOMIRA_DEMO_FILE = 'test-accounts.txt';
for (const s of ['', '-journal', '-wal', '-shm']) rmSync('prisma/e2e.db' + s, { force: true });
writeFileSync('prisma/e2e.db', '');
execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
  stdio: 'inherit',
});
execFileSync(process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], { stdio: 'inherit' });
const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3177'],
  { stdio: 'inherit' },
);
server.on('exit', (code) => process.exit(code ?? 0));
