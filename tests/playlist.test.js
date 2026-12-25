import { describe, it, expect } from 'vitest';
import { chooseNext } from '../src/utils/playlist.js';
import { PLAYLIST } from '../src/data/musicPlaylist.js';

describe('Garden Radio playlist', () => {
  it('has 10–15 tracks covering all six categories and four periods', () => {
    expect(PLAYLIST.length).toBeGreaterThanOrEqual(10);
    expect(PLAYLIST.length).toBeLessThanOrEqual(15);
    expect(new Set(PLAYLIST.map((t) => t.category)).size).toBe(6);
    for (const p of ['morning', 'afternoon', 'evening', 'night']) expect(PLAYLIST.some((t) => t.periods.includes(p)), p).toBe(true);
  });
  it('plays every track once before repeating (shuffle)', () => {
    let played = [], cur = null;
    const order = [];
    for (let i = 0; i < PLAYLIST.length; i++) {
      const r = chooseNext(PLAYLIST, { currentId: cur, played, shuffle: true, repeat: true, period: 'night' });
      order.push(r.track.id);
      played = r.played;
      cur = r.track.id;
    }
    expect(new Set(order).size).toBe(PLAYLIST.length);
    const again = chooseNext(PLAYLIST, { currentId: cur, played, shuffle: true, repeat: true });
    expect(again.track.id).not.toBe(cur);
  });
  it('prefers tracks suited to the time of day', () => {
    const r = chooseNext(PLAYLIST, { shuffle: true, period: 'evening', timeBased: true, random: () => 0.5 });
    expect(r.track.periods).toContain('evening');
  });
  it('stops at the end when repeat is off', () => {
    const all = PLAYLIST.map((t) => t.id);
    expect(chooseNext(PLAYLIST, { played: all, repeat: false }).track).toBeNull();
  });
  it('plays in order when shuffle is off', () => {
    const r = chooseNext(PLAYLIST, { currentId: PLAYLIST[0].id, played: [PLAYLIST[0].id], shuffle: false, timeBased: false });
    expect(r.track.id).toBe(PLAYLIST[1].id);
  });
});
