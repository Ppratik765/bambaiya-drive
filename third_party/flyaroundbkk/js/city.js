// The city this page shows. Everything the engine knows about a place that is not in data/ stands here: plain values only, for the page and
// its workers read this file alike. `python3 pipeline/init.py` writes one for a new city; only the first part is needed, the rest may be
// left out and is then made up from data/places.json or simply missing.
//
// Places are metres from `origin`: [east, north]. In three.js x is east, y is up and z is minus north.
/* prettier-ignore */
export const CITY = {
  id: 'bangkok',
  name: 'Bangkok',
  title: 'Bangkok in 3D',
  utm: 47, // zone of the map projection
  south: false, // south of the equator
  origin: [665500, 1520000], // UTM metres, east and north, of the point 0, 0
  grid: { x: -25500, y: -30000, nx: 14, ny: 12 }, // west and south edge, and how many data files of 5 km there are across and up

  // The opening view: `at` in metres, or `lat` and `lon`. That is all it needs: the tuk-tuk then flies a loop round the place (radius: 450,
  // height: 70 unless given) at nightfall, and who asks for less motion sees it from `d` metres away, `yaw` and `pit` in radians.
  start: {
    lat: 13.74, lon: 100.4995, d: 2600, yaw: 0.35, pit: 0.34, // what a bare ?still shows
    spot: 'siam', // which of the spots below that is; else give name, local and fact here
    hour: 18.7,
    weather: 'rain', // clear, haze, rain or storm
    still: { at: [640, 120], height: 46, distance: 620, turn: 78, tilt: 9 }, // that calmer view; turn and tilt in degrees
    // the way it flies by itself, [east, north, height above the street]: the first `lead` points once, the others round and round
    lead: 7,
    flight: [
      [522, 106, 40], [474, 122, 39], [424, 142, 38], [322, 146, 41], [218, 150, 42], [132, 159, 43], [46, 152, 48],
      [-46, 140, 55], [-140, 172, 63], [-222, 200, 74], [-262, 246, 82], [-232, 292, 89], [-168, 284, 88], [-104, 248, 76],
      [-34, 204, 69], [95, 160, 44], [215, 153, 46], [350, 214, 58], [505, 262, 66], [650, 268, 67], [770, 238, 66],
      [880, 218, 64], [968, 192, 56], [1022, 140, 46], [1030, 62, 35], [1010, -10, 26], [1004, -84, 14], [1002, -142, 8.6],
      [996.9, -200, 7.9], [989.2, -252, 7.7], [982.1, -300, 7.7], [975, -350, 8.6], [957, -404, 14], [920, -448, 25],
      [858, -480, 38], [752, -500, 54], [640, -462, 64], [548, -372, 68], [478, -262, 64], [404, -152, 58], [330, -62, 54],
      [250, 10, 51], [150, 50, 50], [50, 96, 51],
    ],
  },
  extras: 'bangkok', // hand-made parts, a folder in js/extras/, or null
  siam: true, // data/hero.json and hero-ground.json: the district modelled house by house
  temples: true, // data/temples.json: where the ordinary temples stand

  // ---- what the page says ----
  local: 'กรุงเทพมหานคร', // the city's name in its own script, and the language of that
  lang: 'th',
  timeZone: 'Asia/Bangkok', // for the Now button; without it the time follows from the UTM zone
  about: 'A realistic 3D model of all of Bangkok that you fly through in the browser. About three million real building footprints with surveyed heights, real roads, canals, trains and river, hand-modelled places such as Wat Arun, the Grand Palace, neon Chinatown and Lumphini Park, and the Siam to Ploenchit district modelled building by building.',
  cover: 'load.jpg', // picture behind the loading bar
  // support: 'https://…', // a link for thanks in the corner
  credit: '© OpenStreetMap contributors, Overture, Maxar, Copernicus, Google', // the line in the corner
  credits: [
    'Buildings, roads, water, places: Overture Maps Foundation, © OpenStreetMap contributors (ODbL), with Google and Microsoft footprints',
    'Building heights: Google Open Buildings 2.5D Temporal (CC BY 4.0)',
    'Sharp imagery: Maxar Open Data Program, 2025 (CC BY-NC 4.0, non-commercial use only)',
    'City-wide colour: contains modified Copernicus Sentinel-2 data, 2026',
    'Tree heights: Meta and World Resources Institute canopy height map',
  ],

  // ---- how it differs from other cities ----
  drive: 'left', // side of the road
  tuktuks: true, // on the streets too, and buses with their windows open
  motorbikes: 1, // how many thread through the queues; 0.12 unless given
  taxiShare: 1, // three in five cars are taxis; a quarter of that unless given
  // their paint: pink, green under yellow, blue, orange, green, red and blue; yellow unless given
  taxis: [
    [[0.72, 0.045, 0.24], 0], [[0.72, 0.045, 0.24], 0], [[0.72, 0.045, 0.24], 0],
    [[0.015, 0.2, 0.05], 1], [[0.015, 0.2, 0.05], 1], [[0.015, 0.2, 0.05], 1],
    [[0.02, 0.1, 0.45], 0], [[0.7, 0.16, 0.01], 0], [[0.02, 0.24, 0.07], 0], [[0.6, 0.38, 0.01], 0], [[0.02, 0.06, 0.34], 5],
  ],
  climate: { latitude: 13.75, declination: -12, noon: 12.55 }, // the sun: declination of the season, clock time at which it is highest
  // where the two ground pictures lie, the whole region and the sharper middle: west edge and north edge (as in the scene, so minus
  // north), width and depth in metres
  ground: [
    [-22930, -25280, 68510, 54670],
    [-13998, -18000, 34000, 34000],
  ],
  avenues: [-5800, 7988], // north-west corner of the 12 km square whose avenues light the houses beside them; round the opening view unless given
  middle: [1300, -400], // where the town lights the clouds most
  oldTown: [-2700, 200, 2900], // a circle, east, north, radius: here nearly every mid-sized house is a row of shophouses
  // a street of neon signs, busiest after dark: Yaowarat Road, from the Odeon circle to the canal
  neon: [
    [-1960, -701], [-2023, -619], [-2077, -580], [-2122, -550], [-2185, -514], [-2237, -483], [-2297, -450], [-2366, -423],
    [-2402, -404], [-2433, -380], [-2467, -352], [-2535, -293], [-2565, -258],
  ],
  // where the crowds are after dark: along this line and in the lanes around it; the neon street unless given
  crowds: [[-2564, -257], [-2534, -292], [-2467, -351], [-2401, -403], [-2323, -437], [-2184, -513], [-2076, -579]],
  // the large parks, as circles: their paths are lit after dark by low lamps among the trees
  parks: [
    [1210, -1535, 380], // Lumphini
    [3160, -1620, 430], // Benjakitti
    [3957, -1517, 110], // Benchasiri
    [1101, 1960, 100], // Santiphap
    [2528, 7091, 750], // Chatuchak, Queen Sirikit, Rot Fai
    [-3020, 440, 90], // Rommaninat
    [-3927, 313, 90], // Saranrom
    [14459, -6105, 650], // Rama IX
  ],
  bare: [[9860, 1264, 120], [806, 2260, 34]], // no trees in these circles: a pitch and a roundabout
  water: [0.106, 0.087, 0.048], // colour of wide water, linear: silt; as seen from space unless given
  lakes: [[1190, -1550, 450, 430]], // still green water: middle, half width, half height
  ponds: [[1475, 6750, 110, 160]], // and clear water
  // open ground where pigeons gather: east, north, height, radius
  pigeons: [
    [470, 190, 38, 34], [700, -430, 40, 62], [1160, -1060, 42, 55], [90, -40, 34, 26], [1032, 70, 46, 24],
    [-2230, -420, 34, 30], [-4420, -60, 60, 48], [-3960, 460, 46, 60], [-3080, 1300, 50, 40], [-1230, -690, 40, 36],
  ],
  runway: { at: [8250, 17500], heading: 60 }, // airliners come in over the city to this point, flying this way (degrees from east towards north)
  // ferry stops on the river, and what is afloat: [kind, how many, metres a second, how far from the middle, from and to in metres along it]
  piers: [
    [-1907, -2861], [-1836, -2334], [-2064, -1980], [-1898, -1643], [-2757, -700], [-3417, -558], [-4381, 164], [-4447, -68],
    [-4577, 838], [-4766, 1166], [-3981, 2078], [-3802, 2698], [-3322, 2999], [-3062, -4370], [-4091, -211],
  ],
  boats: [
    ['long', 14, 9.5, 0.6],
    ['long', 56, 9.5, 0.62, 11500, 25500],
    ['express', 18, 6.6, 0.47, 11500, 25500],
    ['dinner', 16, 2.6, 0.32, 12800, 23500],
    ['ferry', 12, 2.4, 0, 11500, 25500],
    ['tug', 10],
  ],

  // ---- the landmarks the page knows by name, how each looks best, and one fact ----
  // id, name, local name, east, north, look-at height, distance, turn, tilt, best hour, fact, height of the label, weather if not clear
  spots: [
    ['wat-arun', 'Wat Arun', 'วัดอรุณ', -4519, -122, 34, 340, -120, 9, 17.4, 'The Temple of Dawn, clad in broken Chinese porcelain.', 76],
    ['grand-palace', 'Grand Palace', 'พระบรมมหาราชวัง', -4135, 735, 14, 215, 152, 17, 15.8, 'A walled city of halls and courtyards begun in 1782, with Wat Phra Kaew inside.', 44],
    ['wat-pho', 'Wat Pho', 'วัดโพธิ์', -4120, 180, 14, 260, 24, 26, 16.2, 'Home of the 46-metre Reclining Buddha.', 42],
    ['golden-mount', 'Golden Mount', 'ภูเขาทอง', -2602, 1013, 34, 260, 150, 14, 7.6, 'A gilded chedi on a man-made hill.', 80, 'haze'],
    ['yaowarat', 'Chinatown', 'เยาวราช', -2380, -460, 8, 420, 35, 24, 19.6, 'Yaowarat Road, best after dark.', 30, 'rain'],
    ['rama-viii', 'Rama VIII Bridge', 'สะพานพระราม 8', -3680, 2700, 34, 460, 80, 10, 18.15, 'One pylon, 160 metres high, carries the whole deck.', 168],
    ['mahanakhon', 'MahaNakhon', 'มหานคร', -255, -2331, 170, 600, -68, 6, 17.3, '314 metres, with a pixelated ribbon cut out of the glass.', 318],
    ['baiyoke', 'Baiyoke Tower II', 'ตึกใบหยก 2', 1041, 1112, 140, 640, -35, 12, 18.35, '304 metres. The tallest building in Thailand until 2016.', 334],
    ['siam', 'Siam', 'สยาม', 300, 150, 26, 540, -62, 13, 18.7, 'Where the two Skytrain lines cross.', 40, 'rain'],
    ['asok', 'Asok', 'อโศก', 3255, -862, 58, 392, -31, 12, 19.2, 'Sukhumvit meets Ratchadaphisek under the Skytrain.', 60, 'rain'],
    ['lumphini', 'Lumphini Park', 'สวนลุมพินี', 1200, -1730, 10, 1100, 160, 20, 17.2, 'Bangkok’s first public park, ringed by towers.', 30],
    ['iconsiam', 'ICONSIAM', 'ไอคอนสยาม', -2160, -1950, 130, 760, 118, 7, 18.35, 'Riverside mall beside the 318-metre Magnolias tower.', 324],
    ['victory', 'Victory Monument', 'อนุสาวรีย์ชัยสมรภูมิ', 806, 2260, 16, 300, 15, 22, 18.6, 'An obelisk of five bayonets in the middle of a great roundabout.', 54],
    ['ananta', 'Ananta Samakhom', 'พระที่นั่งอนันตสมาคม', -1923, 2990, 20, 260, 200, 16, 8.2, 'A marble throne hall in Italian Renaissance style.', 58],
    ['chatuchak', 'Chatuchak Market', 'ตลาดนัดจตุจักร', 2102, 6132, 6, 560, 10, 32, 10.5, 'A weekend market of thousands of stalls.', 20],
    ['aphiwat', 'Krung Thep Aphiwat', 'สถานีกลางกรุงเทพอภิวัฒน์', 1160, 6570, 16, 950, 120, 20, 9, 'The city’s central railway station.', 46],
    ['elephant', 'Elephant Building', 'ตึกช้าง', 4004, 8968, 51, 300, -43, 7, 16.5, 'Three towers joined into an elephant.', 112],
    ['bhumibol', 'Bhumibol Bridge', 'สะพานภูมิพล', 940, -8820, 62, 1000, -150, 10, 17.2, 'Twin cable-stayed bridges over two bends of the river.', 182],
    ['rajamangala', 'Rajamangala Stadium', 'ราชมังคลากีฬาสถาน', 9876, 1264, 16, 360, 60, 18, 18.4, 'The national football stadium, on the evening of a match.', 57],
  ],
  tour: ['wat-arun', 'grand-palace', 'golden-mount', 'rama-viii', 'ananta', 'victory', 'baiyoke', 'siam', 'mahanakhon', 'iconsiam', 'bhumibol'],
  // the same as in `spots`, for places that search and links know but that get no button and no label
  more: [
    ['shrewsbury', 'Shrewsbury International School Bangkok', 'โรงเรียนนานาชาติโชรส์เบอรี กรุงเทพ', -2354, -3854, 8, 330, -56, 33, 10, 'The riverside campus: the white buildings of 2003 and the Innovation Centre of 2021.', 40],
  ],
  // what the header says in flight: name, local name, east, north, how near one has to come
  passing: [
    ['Pathumwan junction', 'แยกปทุมวัน', 0, 185, 90],
    ['Siam Square', 'สยามสแควร์', 210, 20, 130],
    ['MBK Center', 'เอ็มบีเคเซ็นเตอร์', -95, -20, 110],
    ['Siam Paragon', 'สยามพารากอน', 460, 255, 120],
    ['CentralWorld', 'เซ็นทรัลเวิลด์', 880, 235, 130],
    ['Ratchaprasong', 'ราชประสงค์', 1010, 25, 90],
    ['Ratchadamri Road', 'ถนนราชดำริ', 995, -270, 110],
    ['Royal Bangkok Sports Club', 'ราชกรีฑาสโมสร', 720, -520, 210],
    ['Chit Lom', 'ชิดลม', 1340, -30, 130],
    ['Ploenchit', 'เพลินจิต', 1800, -110, 170],
    ['Lang Suan', 'หลังสวน', 1400, -420, 170],
    ['Pratunam', 'ประตูน้ำ', 1060, 700, 170],
    ['Saen Saep canal', 'คลองแสนแสบ', 620, 520, 90],
  ],
};
