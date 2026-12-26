// index.html with a city's own words in it, for the moment before the page's code runs and for search engines. js/page.js does the rest.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const root = path.resolve(import.meta.dirname, '..');
const text = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The CITY of a file like js/city.js, read afresh */
export const cityOf = async (file) => (await import(pathToFileURL(path.resolve(file)) + '?' + Date.now())).CITY;
export function dress(html, city) {
  const about = city.about || `${city.name} as a 3D model that you fly through in the browser.`;
  html = html
    .replace(/<title>.*?<\/title>/, () => `<title>${text(city.title || city.name)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + text(about))
    .replace(/(<(\w+)[^>]* data-city="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (_, a, tag, key, b) => a + text(city[key]) + b)
    .replaceAll('3D view of Bangkok', () => `3D view of ${text(city.name)}`)
    .replaceAll('Find a place in Bangkok', () => `Find a place in ${text(city.name)}`);
  if (!city.cover) html = html.replace(/<link rel="preload" as="image"[^>]*>\n?/, '').replace(/<img src="load\.jpg"[^>]*>/, '');
  else html = html.replaceAll('"load.jpg"', () => `"${text(city.cover)}"`);
  return html;
}
