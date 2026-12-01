import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { parse } from 'parse5';

const origin = 'https://safetails.framer.website';
const directory = '.reference-pages';
const curl = process.platform === 'win32' ? 'curl.exe' : 'curl';
const filename = (route) => (route === '/' ? 'home' : route.slice(1).replaceAll('/', '--')) + '.html';
const eligible = /^\/(?:about|contact|adoption|events|blog|policies)(?:\/[a-z0-9-]+)?$/;
mkdirSync(directory, { recursive: true });

function linkedRoutes(file, route) {
  const links = new Set();
  const pending = [parse(readFileSync(file, 'utf8'))];
  while (pending.length) {
    const node = pending.pop();
    pending.push(...(node.childNodes ?? []));
    if (node.tagName !== 'a') continue;
    const href = node.attrs.find((attr) => attr.name === 'href')?.value;
    if (!href || href.startsWith('#')) continue;
    const target = new URL(href, origin + route);
    if (target.origin === origin && eligible.test(target.pathname)) links.add(target.pathname);
  }
  return links;
}

const existing = new Set(readdirSync(directory));
const seen = new Set(['/']);
const failed = [];
let queue = ['/', '/about', '/adoption', '/events', '/contact'];

while (queue.length) {
  const next = new Set();
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let route = queue.shift(); route; route = queue.shift()) {
      const name = filename(route);
      const file = directory + '/' + name;
      if (!existing.has(name)) {
        const code = await new Promise((resolve) => {
          const child = spawn(curl, ['-fsSL', '--retry', '1', '--max-time', '25', '-o', file, origin + route], { stdio: 'inherit' });
          child.on('exit', resolve);
          child.on('error', () => resolve(1));
        });
        if (code !== 0) {
          failed.push(route);
          continue;
        }
        console.log(route);
      }
      for (const linked of linkedRoutes(file, route)) {
        if (!seen.has(linked)) next.add(linked);
      }
    }
  }));
  queue = [...next];
  for (const route of queue) seen.add(route);
}

if (failed.length) {
  console.error('Unavailable pages: ' + failed.join(', '));
  process.exitCode = 1;
}
