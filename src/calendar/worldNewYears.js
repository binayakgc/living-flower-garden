/**
 * New Years around the world. On the first day of a New Year celebrated in the
 * visitor's chosen country (or in their chosen second calendar), the garden
 * greets them in that tradition. The days come from the holiday data, so they
 * follow each country's official lunar and solar calendars.
 */
import { loadCountry, eventsOn } from './holidays.js';
import { altParts } from './altCalendars.js';

const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

// kind → how to greet. `fireworks: false` for quieter, religious New Years.
export const NEW_YEARS = {
  lunar: { title: 'Happy Lunar New Year', small: 'Welcome to the Lunar New Year', local: { CN: '新年快乐 · Xīnnián kuàilè', TW: '新年快樂', HK: '新年快樂 · 恭喜發財', MO: '新年快樂', SG: '新年快乐 · Gong Xi Fa Cai', MY: '新年快乐 · Gong Xi Fa Cai', VN: 'Chúc Mừng Năm Mới', KR: '새해 복 많이 받으세요', KP: '새해 복 많이 받으세요', '*': '新年快乐' }, year: (d) => `Year of the ${ANIMALS[(d.getFullYear() - 2020 + 1200) % 12]}` },
  nepali: { title: 'Happy Nepali New Year', small: 'नयाँ वर्ष · Naya Barsha', local: 'नयाँ वर्षको शुभकामना', year: (d) => `${altParts('nepali', d)?.year ?? ''} BS` },
  vikram: { title: 'Saal Mubarak', small: 'Vikram Samvat New Year', local: 'नूतन वर्षाभिनंदन', year: (d) => `${(altParts('nepali', d)?.year ?? d.getFullYear() + 57)} VS` },
  nowruz: { title: 'Nowruz Mubarak', small: 'Happy Persian New Year', local: 'نوروز مبارک', year: (d) => `${altParts('persian', d)?.year ?? ''} SH` },
  rosh: { title: 'Shana Tova', small: 'Rosh Hashanah · the Jewish New Year', local: 'שנה טובה ומתוקה', year: (d) => `${altParts('hebrew', d)?.year ?? ''}`, fireworks: false },
  islamic: { title: 'Happy Islamic New Year', small: 'The Hijri New Year', local: 'كل عام وأنتم بخير', year: (d) => `${altParts('islamic-umalqura', d)?.year ?? ''} AH`, fireworks: false },
  enkutatash: { title: 'Melkam Addis Amet', small: 'Enkutatash · the Ethiopian New Year', local: 'መልካም አዲስ ዓመት', year: (d) => `${altParts('ethiopic', d)?.year ?? ''} EC` },
  songkran: { title: 'Happy Songkran', small: 'The Thai New Year', local: 'สุขสันต์วันสงกรานต์' },
  sinhala: { title: 'Happy Sinhala and Tamil New Year', small: 'Aluth Avurudu · Puthandu', local: 'සුබ අලුත් අවුරුද්දක් වේවා · இனிய புத்தாண்டு' },
  tamil: { title: 'Happy Tamil New Year', small: 'Puthandu', local: 'இனிய புத்தாண்டு வாழ்த்துகள்' },
  bengali: { title: 'Shubho Noboborsho', small: 'Pohela Boishakh · the Bengali New Year', local: 'শুভ নববর্ষ' },
  losar: { title: 'Happy Losar', small: 'The Himalayan New Year', local: 'ལོ་གསར་བཀྲ་ཤིས་བདེ་ལེགས། · Losar Tashi Delek' },
  khmer: { title: 'Happy Khmer New Year', small: 'Choul Chnam Thmey', local: 'សួស្តីឆ្នាំថ្មី' },
  lao: { title: 'Sabaidee Pi Mai', small: 'The Lao New Year', local: 'ສະບາຍດີປີໃໝ່' },
  myanmar: { title: 'Happy Thingyan', small: 'The Myanmar New Year', local: 'မင်္ဂလာနှစ်သစ်ပါ' },
  amazigh: { title: 'Aseggas Ameggaz', small: 'Yennayer · the Amazigh New Year', local: 'ⴰⵙⴳⴳⴰⵙ ⴰⵎⴳⴳⴰⵣ' },
  parsi: { title: 'Navroz Mubarak', small: 'The Parsi New Year', local: 'નવરોઝ મુબારક' },
  orthodox: { title: 'Happy Orthodox New Year', small: 'The Old New Year', local: 'Срећна Нова година' },
};

const SKIP = /second|third|fourth|fifth|eve\b|eve's|day before|preceding|day after|observed|holiday|joint|alternative|compensatory|rest day|29 of|international|afternoon/i;

/** Which New Year a holiday name is, or null. */
export function newYearKind(name) {
  if (!name || SKIP.test(name)) return null;
  const n = name.toLowerCase();
  if (/lunar new year|chinese new year|spring festival|korean new year|tết/.test(n)) return 'lunar';
  if (n.includes('nepali new year')) return 'nepali';
  if (n.includes('vikram samvat')) return 'vikram';
  if (/nowruz|norouz|navruz|nauryz|novruz/.test(n)) return 'nowruz';
  if (n.includes('rosh hashan')) return 'rosh';
  if (/islamic new year|hijri new year/.test(n)) return 'islamic';
  if (/ethiopian new year|enkutatash/.test(n)) return 'enkutatash';
  if (n.includes('songkran')) return 'songkran';
  if (n.includes('sinhala and tamil')) return 'sinhala';
  if (n.includes('tamil new year')) return 'tamil';
  if (n.includes('boishakh') || n.includes('bengali new year')) return 'bengali';
  if (/losar|lhosar|lhochhar/.test(n)) return 'losar';
  if (n.includes('khmer new year')) return 'khmer';
  if (n.includes('lao new year')) return 'lao';
  if (n.includes('myanmar new year') || n.includes('thingyan')) return 'myanmar';
  if (n.includes('amazigh')) return 'amazigh';
  if (n.includes('parsi new year')) return 'parsi';
  if (n.includes('orthodox new year')) return 'orthodox';
  return null;
}

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The greeting for a kind of New Year on a date, ready for the wish card. */
export function greeting(kind, date, country, holidayName) {
  const g = NEW_YEARS[kind];
  if (!g) return null;
  const local = typeof g.local === 'string' ? g.local : g.local?.[country] || g.local?.['*'] || '';
  return { kind, title: g.title, small: g.small, local, year: g.year ? g.year(date) : '', name: holidayName || g.small, fireworks: g.fireworks !== false };
}

// Countries whose official data sets the day for each second calendar's New Year.
const CALENDAR_HOME = { nepali: ['NP', 'nepali'], chinese: ['CN', 'lunar'], persian: ['IR', 'nowruz'], hebrew: ['IL', 'rosh'], ethiopic: ['ET', 'enkutatash'], 'islamic-umalqura': ['SA', 'islamic'] };

const KIND_HOME = { lunar: 'CN', nepali: 'NP', vikram: 'IN', nowruz: 'IR', rosh: 'IL', islamic: 'SA', enkutatash: 'ET', songkran: 'TH', sinhala: 'LK', tamil: 'IN', bengali: 'BD', losar: 'BT', khmer: 'KH', lao: 'LA', myanmar: 'MM', amazigh: 'DZ', parsi: 'IN', orthodox: 'PS' };

/** For previews: the greeting as it will be on the next time this New Year comes round. */
export async function nextNewYear(kind, from = new Date(), country) {
  const home = KIND_HOME[kind];
  try {
    const data = await loadCountry(home);
    const today = isoOf(from);
    const date = Object.keys(data.byDate).sort().find((d) => d >= today && data.byDate[d].some((h) => newYearKind(h.name) === kind));
    if (date) return greeting(kind, new Date(`${date}T12:00:00`), country || home);
  } catch { /* fall back to today's numbers */ }
  return greeting(kind, from, country || home);
}

/** Is today the first day of a New Year for this visitor? Resolves to a greeting or null. */
export async function todaysNewYear({ country, sub, alt }, date = new Date()) {
  const today = isoOf(date);
  if (date.getMonth() === 0 && date.getDate() === 1) return null; // the 1 January show has this day
  const check = async (code, subdiv, only) => {
    try {
      const data = await loadCountry(code);
      for (const h of eventsOn(data, subdiv, today)) {
        const kind = newYearKind(h.name);
        if (kind && (!only || kind === only)) return greeting(kind, date, code, h.name);
      }
    } catch { /* no data: no greeting */ }
    return null;
  };
  if (country) {
    const g = await check(country, sub);
    if (g) return g;
  }
  const home = CALENDAR_HOME[alt];
  if (home && home[0] !== country) return check(home[0], '', home[1]);
  return null;
}
