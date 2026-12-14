import { closeSync, copyFileSync, existsSync, openSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

if (!existsSync('.env')) copyFileSync('.env.example', '.env');
loadEnvFile('.env');
// Some Prisma engine builds require an existing SQLite file on first deploy.
// Never truncate a database or touch a custom connection.
if (process.env.DATABASE_URL === 'file:./yomira.db') {
  closeSync(openSync('prisma/yomira.db', 'a'));
}
