// What the signs say. Every firm is invented: a lucky name in two characters with its Teochew sound in Thai, and a trade.
export const FIRM = [
  ['福隆', ''], ['泰昌', ''], ['永豐', ''], ['和順', ''], ['金源', ''], ['德興', ''], ['順發', ''], ['廣源', ''],
  ['利生', ''], ['大同', ''], ['萬利', ''], ['新合', ''], ['榮華', ''], ['寶光', ''], ['長春', ''], ['瑞祥', ''],
  ['天祥', ''], ['盛記', ''], ['茂源', ''], ['明珠', ''],
]; // prettier-ignore
// Chinese, Thai, Thai set as single letters for upright signs, English, pictures that go with it (glyphs.js)
export const TRADE = {
  gold: ['金行', '', '', 'GOLD', ['ingot']],
  gem: ['珠寶', ' ', '', 'JEWELLERY', ['gem']],
  feast: ['大酒樓', '', '', 'RESTAURANT', ['crab', 'fish', 'duck']],
  sea: ['海鮮', '', '', 'SEAFOOD', ['prawn', 'crab', 'fish']],
  nest: ['燕窩', '', '', 'BIRD NEST', ['bowl']],
  soup: ['粿汁', '', '', 'SOUP', ['bowl']],
  herb: ['藥行', '', '', 'HERBS'],
  tea: ['茶莊', '', '', 'TEA HOUSE', ['pot']],
  noodle: ['粥麵', '', '', 'NOODLES', ['bowl']],
  roast: ['燒臘', '', '', 'ROAST DUCK', ['duck']],
  inn: ['大旅社', '', '', 'HOTEL'],
  sweet: ['甜品', '', '', 'DESSERT', ['bowl']],
  cloth: ['布莊', '', '', 'SILK'],
  dry: ['南北貨', '', '', 'MARKET'],
  song: ['歌廳', '', '', 'KARAOKE'],
  rub: ['按摩', '', '', 'MASSAGE'],
  pawn: ['當', '', '', '24 HR'],
};
export const LUCK = ['福', '祿', '壽', '囍', '金', '財', '龍', '發'];
export const ALL = JSON.stringify(FIRM) + JSON.stringify(TRADE) + LUCK.join('');
