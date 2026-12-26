// Puts the city's own words into the page (index.html is written for Bangkok; tools/html.mjs does the same beforehand, for the first
// moment and for search engines).
import { CITY } from './city.js';
import { DUSK } from './place.js';
const all = (q, f) => document.querySelectorAll(q).forEach(f);
document.title = CITY.title || CITY.name;
document.querySelector('meta[name=description]').content =
  CITY.about || `${CITY.name} as a 3D model that you fly through in the browser.`;
all('[data-city]', (e) => (e.textContent = CITY[e.dataset.city] || ''));
document.getElementById('c').setAttribute('aria-label', `3D view of ${CITY.name}`);
document.getElementById('q').setAttribute('aria-label', `Find a place in ${CITY.name}`);
document.getElementById('whereTh').lang = CITY.lang || '';
document.getElementById('time').value = DUSK;
// paragraphs about hand-made parts, and those for a city without them
all('[data-extras]', (e) => (e.hidden = e.dataset.extras !== (CITY.extras || 'none')));
// the picture behind the loading bar
if (!CITY.cover) all('#load img, #load video', (e) => e.remove());
else all('#load img', (e) => e.getAttribute('src') !== CITY.cover && (e.src = CITY.cover));
document.getElementById('sources').prepend(
  ...(CITY.credits || []).map((t) => {
    const l = document.createElement('li');
    l.textContent = t;
    return l;
  }),
);
if (CITY.support) {
  const a = document.createElement('a');
  a.id = 'coffee';
  a.href = CITY.support;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = 'Buy me a coffee';
  document.getElementById('credits').prepend(a);
}
