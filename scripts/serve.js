import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicFiles, journeyFiles } from './public-files.js';

const options = process.argv.slice(2);
const option = (name, fallback) => options.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = fileURLToPath(new URL(options.includes('--source') ? '../' : '../dist/', import.meta.url));
const port = Number(option('port', '4173'));
const mount = option('mount', '').replace(/\/$/, '');
if (mount && !/^\/[a-z0-9/-]+$/i.test(mount)) throw new Error('Invalid mount path');
const allowed = new Set(publicFiles);
if (options.includes('--source') && options.includes('--with-journey')) {
  for (const file of journeyFiles) allowed.add(file);
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

http.createServer(async (req, res) => {
  if (!['HEAD', 'GET'].includes(req.method)) { res.writeHead(405).end(); return; }
  try {
    const url = new URL(req.url, 'http://localhost');
    const route = decodeURIComponent(url.pathname);
    if (route === mount || (route === mount + '/journey' && allowed.has('journey/index.html'))) {
      res.writeHead(301, { Location: route + '/' + url.search }).end();
      return;
    }
    let file = route.startsWith(mount + '/') ? route.slice(mount.length + 1) : null;
    if (file !== null && (file === '' || file.endsWith('/'))) file += 'index.html';
    const ok = allowed.has(file);
    if (!ok) file = '404.html';
    let body = await readFile(path.join(root, file));
    // A prefixed preview owns a virtual site root. Its 404 links need that prefix
    // even if the browser's address is several levels below the missing page.
    if (file === '404.html' && mount) body = Buffer.from(body.toString('utf8').replaceAll('href="/', `href="${mount}/`));
    res.writeHead(ok ? 200 : 404, { 'Content-Type': types[path.extname(file)] || 'text/plain', 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Page unavailable.');
  }
}).listen(port, '127.0.0.1', () => console.log(`Local preview: http://127.0.0.1:${port}${mount}/`));
