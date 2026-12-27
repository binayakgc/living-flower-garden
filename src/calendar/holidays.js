/**
 * Public holidays and observances for about 200 countries and their states,
 * read from small files the site serves itself (public/holidays, built by
 * scripts/build-holidays.py from the open-source `holidays` package). Only the
 * country being looked at is downloaded; nothing about the visitor is sent.
 */
const BASE = `${import.meta.env.BASE_URL || '/'}holidays/`;
const cache = new Map();

function getJSON(name) {
  if (!cache.has(name)) {
    cache.set(name, fetch(`${BASE}${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`holidays ${name}: ${r.status}`);
      return r.json();
    }).catch((e) => { cache.delete(name); throw e; }));
  }
  return cache.get(name);
}

export const loadIndex = () => getJSON('index');

/** A country's holidays, indexed by date: { years, cat, sub, byDate: { 'YYYY-MM-DD': [row…] } } */
export async function loadCountry(code) {
  const data = await getJSON(code);
  if (!data.byDate) {
    data.byDate = {};
    for (const [date, name, local, ci, where] of data.h) {
      (data.byDate[date] ||= []).push({ date, name, local, cat: data.cat[ci], where });
    }
  }
  return data;
}

// States worth guessing from the time zone, so Australians see their own Labour Day and King's Birthday.
const ZONE_SUBDIV = {
  'Australia/Sydney': 'NSW', 'Australia/NSW': 'NSW', 'Australia/Broken_Hill': 'NSW', 'Australia/Melbourne': 'VIC',
  'Australia/Brisbane': 'QLD', 'Australia/Lindeman': 'QLD', 'Australia/Adelaide': 'SA', 'Australia/Perth': 'WA',
  'Australia/Hobart': 'TAS', 'Australia/Darwin': 'NT', 'Australia/Canberra': 'ACT', 'Australia/ACT': 'ACT',
  'America/Toronto': 'ON', 'America/Vancouver': 'BC', 'America/Edmonton': 'AB', 'America/Winnipeg': 'MB',
  'America/Halifax': 'NS', 'America/St_Johns': 'NL', 'America/Regina': 'SK', 'America/Moncton': 'NB',
};

/** A sensible first guess of the visitor's country and state, from their device settings only. */
export function guessCountry(index, timeZone, language) {
  const countries = new Set(index?.countries || []);
  const fromZone = index?.tz?.[timeZone];
  if (fromZone && countries.has(fromZone)) return fromZone;
  try {
    const region = new Intl.Locale(language).maximize().region;
    if (countries.has(region)) return region;
  } catch { /* unknown language tag */ }
  return countries.has('US') ? 'US' : [...countries][0] || null;
}

export function guessSubdiv(country, timeZone, data) {
  const s = ZONE_SUBDIV[timeZone];
  return s && data?.sub?.[s] ? s : '';
}

/** Does a holiday apply in the chosen state? With no state chosen, every holiday in the country shows. */
export const appliesIn = (h, sub) => !sub || h.where === '*' || h.where.includes(sub);

export function eventsOn(data, sub, date) {
  return (data?.byDate?.[date] || []).filter((h) => appliesIn(h, sub));
}

export function eventsInMonth(data, sub, year, month) {
  if (!data) return [];
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  return Object.keys(data.byDate).filter((d) => d.startsWith(prefix)).sort()
    .flatMap((d) => eventsOn(data, sub, d));
}

const CAT_LABEL = {
  public: 'Public holiday', bank: 'Bank holiday', half_day: 'Half-day holiday', government: 'Government holiday',
  optional: 'Optional holiday', optional_women: 'Optional holiday (women)', armed_forces: 'Armed forces holiday',
  school: 'School holiday', workday: 'Working day', unofficial: 'Observance', catholic: 'Catholic holiday',
  christian: 'Christian holiday', hindu: 'Hindu holiday', islamic: 'Islamic holiday', chinese: 'Chinese holiday',
  roman_catholic: 'Catholic holiday', de_facto: 'Observance', mandatory: 'Public holiday', heritage: 'Heritage day',
};
export const categoryLabel = (c) => CAT_LABEL[c] || c.replace(/_/g, ' ').replace(/^\w/, (x) => x.toUpperCase());

/** Country names in the visitor's own language, e.g. "Australia", "Nepal". */
export function countryName(code, language) {
  try {
    return new Intl.DisplayNames([language, 'en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}
