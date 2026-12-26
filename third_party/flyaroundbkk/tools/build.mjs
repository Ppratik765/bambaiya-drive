// Packs the page into a few small files, ready for any web server:  node tools/build.mjs [--out dist] [--data DIR] [--city FILE] [--link]
//   --link   points to the data instead of copying it (for trying out)
// Only the hand-made parts of the city that is built go in (js/extras/).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import * as esbuild from 'esbuild';
import { root, cityOf, dress } from './html.mjs';
const { values: o } = parseArgs({
  options: {
    out: { type: 'string', default: path.join(root, 'dist') },
    data: { type: 'string', default: path.join(root, 'data') },
    city: { type: 'string', default: path.join(root, 'js/city.js') },
    link: { type: 'boolean', default: false },
  },
});
const out = path.resolve(o.out),
  data = path.resolve(o.data),
  cityFile = path.resolve(o.city),
  js = path.join(root, 'js'),
  city = await cityOf(cityFile),
  extras = city.extras || 'none';
if (!/^[\w-]+$/.test(extras) || !fs.existsSync(path.join(js, 'extras', extras, 'page.js')))
  throw new Error(`no js/extras/${extras}`);
if (out === root || root.startsWith(out + path.sep) || data.startsWith(out + path.sep))
  throw new Error('--out would overwrite the source');
if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(path.join(out, 'js/main.js')))
  throw new Error(`${out} is not empty and does not look like an earlier build`);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'lib'), { recursive: true });
// this city's description, and its folder of extras by name so that no other is packed
const theCity = {
  name: 'city',
  setup(b) {
    b.onResolve({ filter: /\/city\.js$/ }, (a) =>
      path.resolve(a.resolveDir, a.path) === path.join(js, 'city.js') ? { path: cityFile } : null,
    );
    b.onLoad({ filter: /[\\/]js[\\/]extras[\\/](ground|page)\.js$/ }, (a) => ({
      contents: fs.readFileSync(a.path, 'utf8').replace("${CITY.extras || 'none'}", extras),
      loader: 'js',
    }));
  },
};
const pack = (files, more) =>
  esbuild.build({
    entryPoints: files.map((f) => path.join(js, f)),
    outdir: path.join(out, 'js'),
    bundle: true,
    format: 'esm',
    minify: true,
    target: 'es2022',
    charset: 'utf8',
    logLevel: 'warning',
    plugins: [theCity],
    ...more,
  });
await pack(['main.js'], { external: ['three'] });
await pack(['worker.js', 'static.js', 'grow.js']);
fs.writeFileSync(path.join(out, 'index.html'), dress(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), city));
fs.copyFileSync(path.join(root, 'style.css'), path.join(out, 'style.css'));
fs.copyFileSync(path.join(root, 'lib/three.module.min.js'), path.join(out, 'lib/three.module.min.js'));
if (city.cover) {
  const near = path.join(path.dirname(cityFile), city.cover); // next to the city's own file, or in the repository
  fs.copyFileSync(fs.existsSync(near) ? near : path.join(root, city.cover), path.join(out, city.cover));
}
if (o.link) fs.symlinkSync(data, path.join(out, 'data'), 'junction');
else {
  fs.cpSync(data, path.join(out, 'data'), { recursive: true, dereference: true });
  const leaves = path.join(out, 'data/trees2.webp'); // the same in every city
  if (!fs.existsSync(leaves)) fs.copyFileSync(path.join(root, 'data/trees2.webp'), leaves);
}
for (const f of fs.readdirSync(path.join(out, 'js')))
  console.log(String(fs.statSync(path.join(out, 'js', f)).size).padStart(9), 'js/' + f);
console.log(`${city.name}: ${out}`);
