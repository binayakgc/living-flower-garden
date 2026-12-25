/**
 * Playlist logic (pure — unit tested).
 *
 * Tracks are never repeated until every candidate has been played. When the
 * playlist is exhausted it restarts if "repeat" is on, otherwise playback
 * stops. With "time of day" on, tracks recommended for the current period are
 * preferred until they've all been heard.
 */
export function chooseNext(tracks, { currentId = null, played = [], shuffle = true, repeat = true, period = null, timeBased = true, random = Math.random } = {}) {
  if (!tracks.length) return { track: null, played };
  let heard = played.filter((id) => tracks.some((t) => t.id === id));
  let candidates = tracks.filter((t) => !heard.includes(t.id));
  if (!candidates.length) {
    if (!repeat) return { track: null, played: heard };
    heard = currentId ? [currentId] : [];
    candidates = tracks.filter((t) => t.id !== currentId);
    if (!candidates.length) candidates = tracks.slice();
  }
  const preferred = timeBased && period ? candidates.filter((t) => t.periods?.includes(period)) : [];
  const pool = preferred.length ? preferred : candidates;
  let track;
  if (shuffle) {
    track = pool[Math.floor(random() * pool.length)];
  } else {
    // in order, continuing after the current track
    const start = currentId ? tracks.findIndex((t) => t.id === currentId) : -1;
    for (let i = 1; i <= tracks.length; i++) {
      const t = tracks[(start + i + tracks.length) % tracks.length];
      if (pool.includes(t)) { track = t; break; }
    }
  }
  return { track, played: [...heard, track.id] };
}
