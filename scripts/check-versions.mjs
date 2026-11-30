import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const expected = JSON.parse(await read('package.json')).version;
const lock = JSON.parse(await read('package-lock.json'));
const files = Object.fromEntries(await Promise.all(
  ['web/index.html', 'web/app.js', 'android/app/build.gradle.kts', 'server.mjs', 'vercel.json', 'README.md', 'docs/API.md', 'docs/ACCEPTANCE.md']
    .map(async path => [path, await read(path)])
));

const checks = [
  ['package-lock root version', lock.version === expected],
  ['package-lock package version', lock.packages?.['']?.version === expected],
  ['web cache busting', files['web/index.html'].includes(`?v=${expected}`) && !files['web/index.html'].includes('?v=0.9.1')],
  ['web download links', (files['web/app.js'].match(new RegExp(`TowerFlow-v${expected.replaceAll('.', '\\.')}\\.apk`, 'g')) || []).length >= 2],
  ['Android version name', files['android/app/build.gradle.kts'].includes(`versionName = "${expected}"`)],
  ['APK download headers', files['server.mjs'].includes(`TowerFlow-v${expected}.apk`) && files['vercel.json'].includes(`TowerFlow-v${expected}.apk`)],
  ['download QR image', existsSync(new URL('../web/download-qr.png', import.meta.url)) && files['web/app.js'].includes(`/download-qr.png?v=${expected}`)],
  ['README release heading', files['README.md'].includes(`## الإصدار ${expected} `)],
  ['API documentation', files['docs/API.md'].includes(`# HTTP API v${expected}`)],
  ['acceptance documentation', files['docs/ACCEPTANCE.md'].includes(`(v${expected})`)]
];

let failed = false;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'ok' : 'FAIL'}  ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exitCode = 1;
else console.log(`Version ${expected} is consistent across web, Android, API and docs.`);
