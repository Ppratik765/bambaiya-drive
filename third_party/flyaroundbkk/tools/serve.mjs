// Shows the page on this computer:  node tools/serve.mjs [--port 8000] [--data DIR] [--city FILE] [--root DIR]
//   --data, --city   another city, without copying its files into the repository
//   --root           another copy of the page, such as dist/
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { root as repo, cityOf, dress } from './html.mjs';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
};
const inside = (dir, name) => {
  const f = path.resolve(dir, '.' + path.posix.normalize('/' + name));
  return f === dir || f.startsWith(dir + path.sep) ? f : null;
};
const exists = (f) => f && fs.existsSync(f) && fs.statSync(f).isFile();
/** seen: called with the path of every file asked for and whether it was there. -> { url, close() } */
export async function serve({ port = 8000, root = repo, data, city, seen } = {}) {
  root = path.resolve(root);
  data = data && path.resolve(data);
  const find = (name) => {
    if (city && name === '/js/city.js') return path.resolve(city);
    if (data && name.startsWith('/data/')) {
      const f = inside(data, name.slice(5));
      // the leaves are the same everywhere
      return exists(f) || name !== '/data/trees2.webp' ? f : path.join(repo, 'data/trees2.webp');
    }
    const f = inside(root, name);
    // a picture and the like that js/city.js names may lie beside it
    return city && !exists(f) && exists(inside(path.dirname(path.resolve(city)), name))
      ? inside(path.dirname(path.resolve(city)), name)
      : f;
  };
  const server = http.createServer(async (q, a) => {
    try {
      let name = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (name.endsWith('/')) name += 'index.html';
      const f = find(name);
      if (!exists(f)) {
        if (name !== '/favicon.ico') seen?.(name, false);
        a.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
        return;
      }
      seen?.(name, true);
      const head = {
        'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache',
      };
      if (city && name === '/index.html') {
        a.writeHead(200, head).end(dress(fs.readFileSync(f, 'utf8'), await cityOf(city)));
        return;
      }
      a.writeHead(200, { ...head, 'content-length': fs.statSync(f).size });
      if (q.method === 'HEAD') a.end();
      else fs.createReadStream(f).on('error', () => a.destroy()).pipe(a); // prettier-ignore
    } catch (e) {
      a.writeHead(400, { 'content-type': 'text/plain' }).end(String(e.message));
    }
  });
  await new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', ok));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    close: () => (server.closeAllConnections(), new Promise((ok) => server.close(ok))),
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { values: o } = parseArgs({
    options: { port: { type: 'string' }, data: { type: 'string' }, city: { type: 'string' }, root: { type: 'string' } },
  });
  const s = await serve({ ...o, port: +(o.port ?? 8000) });
  console.log(s.url);
}
