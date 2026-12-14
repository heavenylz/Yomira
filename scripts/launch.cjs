// A local-only server. Each extracted copy keeps its own data next to the launcher.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const net = require('node:net');
const dir = path.resolve(__dirname, '..', 'veri');
fs.mkdirSync(dir, { recursive: true });
const dbPath = path.join(dir, 'yomira.db');
const env = process.env;
env.HOSTNAME = '127.0.0.1';
env.NEXT_TELEMETRY_DISABLED = '1';
env.DATABASE_URL = 'file:' + dbPath.replaceAll('\\', '/');
env.YOMIRA_DEMO_FILE = path.join(dir, 'demo-accounts.txt');
if (process.platform === 'win32') {
  env.PRISMA_QUERY_ENGINE_LIBRARY = path.join(
    __dirname,
    'node_modules',
    '.prisma',
    'client',
    'query_engine-windows.dll.node',
  );
}
process.chdir(__dirname);
const sqlite = new DatabaseSync(dbPath);
try {
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='User'").get()) {
    sqlite.exec('BEGIN;\n' + fs.readFileSync('init.sql', 'utf8') + '\nCOMMIT;');
  }
} finally {
  sqlite.close();
}
if (!fs.existsSync(env.YOMIRA_DEMO_FILE)) {
  execFileSync(process.execPath, ['seed.cjs'], { stdio: 'inherit' });
}
function start(port) {
  const probe = net.createServer();
  probe.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 3020) start(port + 1);
    else throw err;
  });
  probe.listen(port, env.HOSTNAME, () =>
    probe.close(() => {
      env.PORT = String(port);
      const url = 'http://127.0.0.1:' + port;
      console.log('Yomira - ' + url + '\nHesaplar: ' + env.YOMIRA_DEMO_FILE + '\nDurdurmak icin Ctrl+C');
      require('./server.js');
      let attempts = 0;
      async function open() {
        try {
          const response = await fetch(url + '/api/state');
          if (response.ok && Array.isArray((await response.json()).books)) {
            if (process.platform === 'win32') spawn('explorer.exe', [url], { stdio: 'ignore' }).unref();
            return;
          }
        } catch {
          /* Wait for the Next listener. */
        }
        if (++attempts < 40) setTimeout(open, 500);
        else console.error('Sunucu hazir degil. Yukaridaki hata mesajlarini kontrol edin.');
      }
      open();
    }),
  );
}
start(3000);
