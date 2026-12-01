import { mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';

const assets = JSON.parse(readFileSync('.reference-pages/assets.json', 'utf8'));
mkdirSync('public/reference/media', { recursive: true });
const failed = [];
let downloaded = 0;

await Promise.all(Array.from({ length: 10 }, async () => {
  for (let entry = assets.shift(); entry; entry = assets.shift()) {
    const [url, pathname] = entry;
    if (!/^https:\/\/(?:framerusercontent\.com|fonts\.gstatic\.com)\//.test(url) || !/^\/reference\/media\/[\w.]+$/.test(pathname)) {
      throw new Error('Unexpected media address: ' + url);
    }
    const filename = 'public' + pathname;
    if (statSync(filename, { throwIfNoEntry: false })?.size) continue;
    const temporary = filename + '.part';
    const code = await new Promise((resolve) => {
      const child = spawn(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-fsSL', '--retry', '2', '--max-time', '40', '-o', temporary, url], { stdio: 'inherit' });
      child.on('exit', resolve);
      child.on('error', () => resolve(1));
    });
    if (code === 0 && statSync(temporary, { throwIfNoEntry: false })?.size) {
      renameSync(temporary, filename);
      downloaded++;
    } else {
      rmSync(temporary, { force: true });
      failed.push([url, pathname]);
    }
  }
}));

console.log('Downloaded ' + downloaded + ' media files.');
if (failed.length) {
  console.error(JSON.stringify(failed, null, 2));
  process.exitCode = 1;
}
