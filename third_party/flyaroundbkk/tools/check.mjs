// Opens the page in Chromium the way a visitor would, on a desktop and on a phone, and fails when something is wrong:
//   node tools/check.mjs [--data DIR] [--city FILE] [--root DIR] [--url ADDRESS] [--only desktop|phone] [--at "x,z,distance,turn,tilt,height"]
//                        [--hour 18.7] [--out DIR] [--timeout 300] [--window]
//   --at       a picture of one place instead of the opening flight: x east and z south of the origin in metres (or longitude and
//              latitude), how far away the camera stands, which way it looks (degrees: 0 north, 90 west, 180 south, 270 east), how steeply down, and the
//              height above the ground it aims at (0)
//   --window   opens a real window; quicker where there is a graphics card, and needed where headless Chromium has no WebGL
// Pictures go to --out (check/ by default).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, devices } from 'playwright';
import { serve } from './serve.mjs';
import { root } from './html.mjs';
// `--at -1107,966,…` reads like another option because of the minus sign: join the two
const args = process.argv.slice(2);
for (let i = args.length - 1; i > 0; i--) if (args[i - 1] === '--at') args.splice(i - 1, 2, `--at=${args[i]}`);
const { values: o } = parseArgs({
  args,
  options: {
    data: { type: 'string' },
    city: { type: 'string' },
    root: { type: 'string' },
    url: { type: 'string' },
    only: { type: 'string' },
    at: { type: 'string' },
    hour: { type: 'string' },
    out: { type: 'string', default: path.join(root, 'check') },
    timeout: { type: 'string', default: '300' },
    window: { type: 'boolean', default: false },
  },
});
fs.mkdirSync(o.out, { recursive: true });
const missing = new Set(),
  used = new Set(),
  server = o.url
    ? null
    : await serve({ port: 0, root: o.root, data: o.data, city: o.city, seen: (f, there) => (there ? used : missing).add(f) }),
  soft = process.env.LIBGL_ALWAYS_SOFTWARE === '1' || !o.window,
  browser = await chromium.launch({
    headless: !o.window,
    args: [
      ...(o.window ? ['--use-gl=angle', '--use-angle=gl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--disable-gpu-watchdog',
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    ],
  });
// files that not every city has; the page does without them
const OPTIONAL = /\/data\/(g[01]s?\.webp|temples\.json|river\.json|hero.*\.json|watercut\.png|places\.json)$/;
const looks = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { ...devices['iPhone 14'], defaultBrowserType: undefined },
};
let bad = 0;
for (const [name, look] of Object.entries(looks)) {
  if (o.only && o.only !== name) continue;
  const errors = [],
    page = await (await browser.newContext(look)).newPage(),
    t0 = Date.now(),
    limit = +o.timeout * 1000,
    fail = (e) => errors.push(e.slice(0, 600));
  page.setDefaultTimeout(limit);
  page.on('pageerror', (e) => fail('error: ' + (e.stack || e.message)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const from = m.location().url || '';
    if (/Failed to load resource/.test(m.text()) && (OPTIONAL.test(from) || /favicon|fonts\.g/.test(from))) return;
    fail(`console: ${m.text()} ${from}`);
  });
  const q = new URLSearchParams();
  if (o.at) (q.set('still', ''), q.set('at', o.at), q.set('h', o.hour || '15'));
  try {
    await page.goto(new URL(o.url || server.url) + (o.at ? '?' + q : ''), { timeout: limit });
    if (o.at) await page.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
    else await page.waitForFunction(() => document.querySelector('#load.done') && window.B?.gov, null, { polling: 500 });
    const shown = ((Date.now() - t0) / 1000).toFixed(0);
    const place = () => page.evaluate(() => (B.mods.bird?.flying?.() ? B.mods.bird.state.p.toArray() : null)),
      a = o.at ? null : await place();
    await page.waitForTimeout(o.at ? 500 : 4000);
    const b = o.at ? null : await place(),
      flown = a && b ? Math.hypot(...a.map((v, i) => v - b[i])) : 0,
      stat = await page.evaluate(() => JSON.stringify(B.E.stat)),
      file = path.join(o.out, `${name}${o.at ? '_' + o.at.replace(/[^\d.-]+/g, '_') + '_' + (o.hour || 15) : ''}.png`);
    await page.screenshot({ path: file, timeout: limit });
    if (!o.at && !(flown > 1)) fail('the tuk-tuk does not fly');
    console.log(`${name}: shown after ${shown} s${o.at ? '' : `, flew ${flown.toFixed(0)} m in 4 s`}, ${file}\n  ${stat}`);
  } catch (e) {
    fail(
      'gave up: ' +
        e.message +
        ' / ' +
        (await page.evaluate(() => document.querySelector('#loadText')?.textContent).catch(() => '')),
    );
  }
  for (const e of new Set(errors)) console.log(`  ${name} ${e}`);
  bad += errors.length;
  await page.context().close();
}
await browser.close();
await server?.close();
const lost = [...missing].filter((f) => !OPTIONAL.test(f));
if (missing.size) console.log(`not there: ${[...missing].join(' ')}`);
if (server) console.log(`${[...used].filter((f) => f.startsWith('/data/')).length} data files read`);
bad += lost.length;
console.log(bad ? 'NOT GOOD' : 'good' + (soft ? ' (drawn in software: speed says nothing)' : ''));
process.exit(bad ? 1 : 0);
