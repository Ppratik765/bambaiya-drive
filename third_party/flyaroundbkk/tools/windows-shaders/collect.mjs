// Opens the page as Windows sees it (?win=1) and writes every shader program it makes to a folder, each once: NAME.v, NAME.f and
// names.txt.   node tools/windows-shaders/collect.mjs DIR [options of tools/serve.mjs] [--spot ID]
// A landmark's shaders are made when it first comes into view: --spot opens the page at one of the spots of js/city.js.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const { values: o, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      data: { type: 'string' },
      city: { type: 'string' },
      root: { type: 'string' },
      window: { type: 'boolean' },
      spot: { type: 'string' },
    },
  }),
  dir = path.resolve(positionals[0]),
  server = await serve({ ...o, port: 0 }),
  browser = await chromium.launch({
    headless: !o.window,
    args: [
      ...(o.window ? ['--use-gl=angle', '--use-angle=gl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--disable-gpu-watchdog',
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    ],
  }),
  page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.setDefaultTimeout(600000);
await page.addInitScript(() => {
  window.programs = [];
  const P = WebGL2RenderingContext.prototype,
    source = new Map(),
    parts = new Map(),
    wrap = (name, before) => {
      const f = P[name];
      P[name] = function (...a) {
        before(...a);
        return f.apply(this, a);
      };
    };
  wrap('shaderSource', (s, t) => source.set(s, t));
  wrap('attachShader', (p, s) => parts.set(p, [...(parts.get(p) || []), source.get(s)]));
  wrap('linkProgram', (p) => window.programs.push(parts.get(p)));
});
await page.goto(server.url + '?win=1' + (o.spot ? '#' + o.spot : ''));
await page.waitForFunction(() => document.querySelector('#load.done'), null, { polling: 500 });
await page.waitForTimeout(3000);
const all = new Map();
for (const [v, f] of await page.evaluate(() => window.programs)) {
  // the name three.js was given, if any, and a few letters that change with the source
  const said = f.match(/#define SHADER_NAME (\w+)/)?.[1] || 'program';
  all.set(`${said}-${createHash('sha256').update(v).update('\0').update(f).digest('hex').slice(0, 8)}`, [v, f]);
}
fs.mkdirSync(dir, { recursive: true });
for (const [name, [v, f]] of all) {
  fs.writeFileSync(path.join(dir, name + '.v'), v);
  fs.writeFileSync(path.join(dir, name + '.f'), f);
}
fs.writeFileSync(path.join(dir, 'names.txt'), [...all.keys()].join('\n') + '\n');
console.log(`${all.size} different programs`);
await browser.close();
await server.close();
