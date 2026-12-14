import { cpSync, mkdirSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
import { build } from 'esbuild';
const dir = 'portable-output';
if (existsSync(dir))
  throw Error('Önce portable-output klasörünü başka konuma taşıyın. Veriler korunuyor.');
mkdirSync(dir);
const copy = (src, dest) =>
  cpSync(src, dir + '/' + dest, {
    recursive: true,
    filter: (name) => !/(^|[\\/])\.env($|\.)|\.db($|-)/.test(name),
  });
copy('.next/standalone', 'app');
copy('.next/static', 'app/.next/static');
copy('public', 'app/public');
copy('scripts/launch.cjs', 'app/launch.cjs');
copy('scripts/BASLAT.cmd', 'BASLAT.cmd');
copy('scripts/OKU.txt', 'OKU.txt');
copy('prisma/migrations/20261214000000_init/migration.sql', 'app/init.sql');
copy('docs/SUNUM.md', 'SUNUM.md');
await build({
  entryPoints: ['prisma/seed.ts'],
  outfile: dir + '/app/seed.cjs',
  bundle: true,
  platform: 'node',
  external: ['@prisma/client'],
});
for (const folder of [
  'node_modules',
  'node_modules/@prisma',
  'node_modules/@img',
  'node_modules/@next',
  'node_modules/@swc',
]) {
  if (!existsSync(dir + '/app/' + folder)) continue;
  for (const name of readdirSync(dir + '/app/' + folder)) {
    for (const file of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'NOTICE', 'COPYING']) {
      const src = folder + '/' + name + '/' + file;
      if (existsSync(src)) copy(src, 'app/' + src);
    }
  }
}
if (process.platform === 'win32') copyFileSync(process.execPath, dir + '/app/node.exe');
