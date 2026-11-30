import {mkdir,cp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import pg from 'pg';

await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
await mkdir('web/vendor',{recursive:true});
await cp('node_modules/hls.js/dist/hls.mjs','web/vendor/hls.mjs');
await cp('node_modules/hls.js/LICENSE','web/vendor/hls-LICENSE.txt');
await cp('web','dist',{recursive:true});
if (existsSync('release/TowerFlow-latest.apk')) {
  await cp('release/TowerFlow-latest.apk', 'dist/TowerFlow-latest.apk');
}

// Refresh sql-bundle.mjs to keep runtime migrations self-contained
const files = ['schema.sql',...(await readdir(new URL('../db/',import.meta.url))).filter(f=>/^\d+_.*\.sql$/.test(f)).sort()];
const bundle = {};
for (const f of files) {
  bundle[f] = (await readFile(new URL('../db/'+f, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
}
await writeFile(new URL('../lib/sql-bundle.mjs', import.meta.url), '// Auto-generated bundle of database migrations\nexport const sqlBundle = ' + JSON.stringify(bundle, null, 2) + ';\n', 'utf8');

if (process.env.DATABASE_URL) {
  const {migrate} = await import('../lib/migrations.mjs');
  const c = new pg.Client({connectionString: process.env.DATABASE_URL.trim()});
  await c.connect();
  try {
    await migrate(c);
    console.log('Production database migrations verified.');
  } finally {
    await c.end();
  }
}

console.log('TowerFlow web built. No AI services or client secrets.');
