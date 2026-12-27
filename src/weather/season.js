/**
 * The season where the visitor is: meteorological seasons, flipped for the
 * southern hemisphere. Near the equator seasons are wet and dry rather than
 * the four temperate ones, so no season is shown there.
 */
const NORTH = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const FLIP = { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' };

export const SEASON_INFO = {
  spring: { label: 'Spring', icon: '🌸', tint: [1, 1, 1] },
  summer: { label: 'Summer', icon: '🌻', tint: [1.03, 1.0, 0.96] },
  autumn: { label: 'Autumn', icon: '🍂', tint: [1.05, 0.98, 0.9] },
  winter: { label: 'Winter', icon: '❄️', tint: [0.95, 0.98, 1.05] },
};

export function seasonFor(date, lat) {
  if (lat == null || Math.abs(lat) < 15) return null;
  const s = NORTH[date.getMonth()];
  return lat < 0 ? FLIP[s] : s;
}
