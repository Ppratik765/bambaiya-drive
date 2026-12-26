# Fly around Bangkok, or your own city

All of Bangkok in 3D, in the browser, from the seat of a flying tuk-tuk: 3.1 million real buildings, the Skytrain, the river, the temples,
Chinatown in the rain. And the tools to do the same for another city.

**[Fly now: flyaroundbkk.vercel.app](https://flyaroundbkk.vercel.app)**

Like it? [Buy me a coffee](https://buymeacoffee.com/praneelk) ☕

![A flying tuk-tuk over the Skytrain at Siam in the rain](docs/bangkok.jpg)

## Run it

You need [Node](https://nodejs.org) 20.11 or newer.

```bash
git clone --depth 1 https://github.com/pk-code-pk/flyaroundbkk
```

```bash
cd flyaroundbkk
```

```bash
npm start
```

Then open http://localhost:8000. There is nothing to install and nothing to build: plain JavaScript and [three.js](https://threejs.org).

## Your own city

![Miami at dusk, made with three commands](docs/miami.jpg)

This is Miami, 36,000 buildings, straight out of the pipeline: under two minutes, nothing touched up by hand. You need Python 3.12 or newer, and
no account or key.

```bash
pip install -r pipeline/requirements.txt
```

```bash
python pipeline/init.py "Miami" --lat 25.77 --lon -80.19 --size 10
```

```bash
python pipeline/build.py --replace
```

```bash
npm start
```

`--replace` makes way for the new city in `data/`; Bangkok's files come back with `git checkout data js/city.js`. More in
[pipeline/README.md](pipeline/README.md).

**With Claude Code:** open this folder and ask for it: "Make this for Rotterdam". The skill in `.claude/skills/fly-around-city` knows the
steps, checks the result with its own eyes, and can go on to model the landmarks.

![Rotterdam with the Erasmus Bridge, made with the skill](docs/rotterdam.jpg)

Rotterdam came out of exactly that sentence in a quarter of an hour, Erasmus Bridge included. Its hand-made part is in `js/extras/rotterdam`, a
good place to see how little it takes.

**Choose a flat city.** The ground has no hills yet: San Francisco or Rio will look wrong.

## What comes from where

The pipeline gives every city its real buildings, heights, roads, water and trees. The engine adds facades, traffic, people, boats, weather and
light. What makes Bangkok look like Bangkok up close (the district from Siam to Ploenchit, Wat Arun, Chinatown, the stations) was modelled by
hand on top; see `js/extras/bangkok`. Another city starts without such parts and can get its own.

| folder | |
| --- | --- |
| `js/` | the engine; `js/city.js` says which city it is |
| `js/extras/` | the hand-made parts, a folder for each city |
| `pipeline/` | from open map data to `data/` |
| `data/` | the city, Bangkok here |
| `tools/` | server, packer and checks |

## Put it online

```bash
npm install
```

```bash
npm run build
```

`dist/` is then a complete website for any static host. A visit to Bangkok loads some 60 MB, so mind the traffic allowance of a free plan if it
gets around.

Two checks are worth it before you share a link:

```bash
npm run check
```

```bash
npm run check:windows
```

The first opens the page in Chromium as a desktop and as a phone and takes a picture. The second puts every shader through the compiler
Windows uses. That one is not optional if you have changed a shader: browsers on Windows can spend a minute on code that a Mac takes at once,
and then the graphics card is reset under your visitors.

## Licence

The code is MIT. **The data is not:** Bangkok's ground pictures are made from Maxar's Open Data and may not be used commercially, and the map data
is © OpenStreetMap contributors under the ODbL. [DATA.md](DATA.md) lists it file by file. Keep the credits on the page.

Shop names and adverts in the city are invented; well-known buildings carry their own names in plain lettering.
