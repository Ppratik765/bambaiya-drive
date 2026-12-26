// What the signs say. Every firm is invented: a lucky name in two characters with its Teochew sound in Thai, and a trade.
export const FIRM = [
  ['福隆', 'ฟุกหลง'], ['泰昌', 'ไท้เชียง'], ['永豐', 'ย่งฮง'], ['和順', 'ฮั่วซุ่น'], ['金源', 'กิมง้วน'], ['德興', 'เต็กเฮง'], ['順發', 'ซุ่นฮวด'], ['廣源', 'กวงง้วน'],
  ['利生', 'ลี่เซ็ง'], ['大同', 'ไต้ท้ง'], ['萬利', 'บ้วนลี่'], ['新合', 'ซิงฮะ'], ['榮華', 'เอี่ยงฮั้ว'], ['寶光', 'ป๋อกวง'], ['長春', 'เชียงชุน'], ['瑞祥', 'สุ่ยเชียง'],
  ['天祥', 'เทียนเชียง'], ['盛記', 'เซ่งกี่'], ['茂源', 'หม่อง้วน'], ['明珠', 'เม่งจู'],
]; // prettier-ignore
// Chinese, Thai, Thai set as single letters for upright signs, English, pictures that go with it (glyphs.js)
export const TRADE = {
  gold: ['金行', 'ห้างทอง', 'ห้างทอง', 'GOLD', ['ingot']],
  gem: ['珠寶', 'เพชร ทอง', 'เพชร', 'JEWELLERY', ['gem']],
  feast: ['大酒樓', 'ภัตตาคาร', 'ภัตตาคาร', 'RESTAURANT', ['crab', 'fish', 'duck']],
  sea: ['海鮮', 'ซีฟู้ด', 'กุ้งเผา', 'SEAFOOD', ['prawn', 'crab', 'fish']],
  nest: ['燕窩', 'รังนกแท้', 'รังนก', 'BIRD NEST', ['bowl']],
  soup: ['粿汁', 'ก๋วยจั๊บ', 'ก๋วยจั๊บ', 'SOUP', ['bowl']],
  herb: ['藥行', 'ร้านยาจีน', 'ยาจีน', 'HERBS'],
  tea: ['茶莊', 'ใบชา', 'ใบชา', 'TEA HOUSE', ['pot']],
  noodle: ['粥麵', 'บะหมี่เกี๊ยว', 'บะหมี่', 'NOODLES', ['bowl']],
  roast: ['燒臘', 'เป็ดย่าง', 'เป็ดย่าง', 'ROAST DUCK', ['duck']],
  inn: ['大旅社', 'โรงแรม', 'โรงแรม', 'HOTEL'],
  sweet: ['甜品', 'ขนมหวาน', 'ขนมหวาน', 'DESSERT', ['bowl']],
  cloth: ['布莊', 'ร้านผ้า', 'ผ้าไหม', 'SILK'],
  dry: ['南北貨', 'ของแห้ง', 'ของฝาก', 'MARKET'],
  song: ['歌廳', 'คาราโอเกะ', 'คาราโอเกะ', 'KARAOKE'],
  rub: ['按摩', 'นวดแผนไทย', 'นวดเท้า', 'MASSAGE'],
  pawn: ['當', 'โรงรับจำนำ', 'จำนำ', '24 HR'],
};
export const LUCK = ['福', '祿', '壽', '囍', '金', '財', '龍', '發'];
export const ALL = JSON.stringify(FIRM) + JSON.stringify(TRADE) + LUCK.join('');
