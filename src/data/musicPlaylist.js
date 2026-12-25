/**
 * Garden Radio playlist.
 *
 * All built-in tracks are ORIGINAL generative compositions, synthesised live
 * by src/audio/compose.js — no recordings, no third-party music, so no
 * licensing concerns. `periods` decides which time of day a track is
 * recommended for.
 *
 * To add a recorded track you own or that is licensed for this use, put the
 * file in public/audio/ and add an entry like:
 *   { id: 'my-song', title: 'My Song', category: 'Soft piano', type: 'file',
 *     src: './audio/my-song.mp3', periods: ['evening'], licence: 'CC0 — Your Name' }
 */
export const CATEGORIES = ['Soft piano', 'Garden lo-fi', 'Gentle acoustic', 'Dreamy instrumental', 'Relaxing ambient', 'Nature ambience'];

export const PLAYLIST = [
  {
    id: 'morning-dew', title: 'Morning Dew', category: 'Soft piano', periods: ['morning'], duration: 200, type: 'generative',
    preset: { bpm: 72, key: 62, scale: 'major', progression: [0, 4, 5, 3], chords: 'piano', melody: 'musicbox', melodyChance: 0.5, density: 0.5, reverb: 0.55, nature: { birds: 0.25 } },
  },
  {
    id: 'first-light', title: 'First Light', category: 'Gentle acoustic', periods: ['morning'], duration: 190, type: 'generative',
    preset: { gain: 1.9, bpm: 84, key: 57, scale: 'major', progression: [0, 5, 3, 4], chords: 'pluck', melody: 'flute', melodyChance: 0.55, density: 0.55, reverb: 0.4, nature: { birds: 0.3, wind: 0.5 } },
  },
  {
    id: 'dawn-chorus', title: 'Dawn Chorus', category: 'Nature ambience', periods: ['morning', 'afternoon'], duration: 220, type: 'generative',
    preset: { gain: 1.9, bpm: 60, key: 60, progression: [0], melodicBars: 0, reverb: 0.3, nature: { birds: 0.8, stream: 1, wind: 0.5 } },
  },
  {
    id: 'sunlit-path', title: 'Sunlit Path', category: 'Garden lo-fi', periods: ['afternoon'], duration: 190, type: 'generative',
    preset: { bpm: 78, key: 57, scale: 'major', sevenths: true, progression: [3, 2, 1, 0], chords: 'rhodes', melody: 'flute', melodyChance: 0.35, bass: true, drums: 'lofi', swing: 0.3, density: 0.5, reverb: 0.3 },
  },
  {
    id: 'bumblebee-afternoon', title: 'Bumblebee Afternoon', category: 'Garden lo-fi', periods: ['afternoon'], duration: 180, type: 'generative',
    preset: { bpm: 84, key: 60, scale: 'mixolydian', sevenths: true, progression: [0, 6, 3, 4], chords: 'rhodes', arp: 'pluck', arpOctave: 1, bass: true, drums: 'lofi', swing: 0.25, density: 0.4, reverb: 0.3 },
  },
  {
    id: 'picnic-meadow', title: 'Picnic in the Meadow', category: 'Gentle acoustic', periods: ['afternoon', 'morning'], duration: 180, type: 'generative',
    preset: { gain: 1.8, bpm: 96, key: 55, scale: 'major', progression: [0, 4, 5, 3], chords: 'pluck', melody: 'flute', melodyChance: 0.6, drums: 'brush', density: 0.55, reverb: 0.35, nature: { birds: 0.15 } },
  },
  {
    id: 'petal-drift', title: 'Petal Drift', category: 'Dreamy instrumental', periods: ['afternoon', 'evening'], duration: 210, type: 'generative',
    preset: { bpm: 66, key: 65, scale: 'lydian', progression: [0, 1, 0, 4], chords: 'pad', arp: 'musicbox', arpOctave: 1, density: 0.5, reverb: 0.7 },
  },
  {
    id: 'golden-hour', title: 'Golden Hour', category: 'Soft piano', periods: ['evening'], duration: 210, type: 'generative',
    preset: { bpm: 68, key: 58, scale: 'major', sevenths: true, progression: [0, 5, 3, 4], chords: 'piano', melody: 'piano', melodyChance: 0.45, density: 0.45, reverb: 0.55, nature: { wind: 0.3 } },
  },
  {
    id: 'lanterns', title: 'Lanterns in the Garden', category: 'Gentle acoustic', periods: ['evening'], duration: 190, type: 'generative',
    preset: { gain: 1.8, bpm: 76, key: 62, scale: 'mixolydian', progression: [0, 6, 3, 0], chords: 'pluck', arp: 'musicbox', arpOctave: 1, density: 0.35, reverb: 0.5, nature: { crickets: 0.15 } },
  },
  {
    id: 'rosewood-waltz', title: 'Rosewood Waltz', category: 'Soft piano', periods: ['evening', 'morning'], duration: 190, type: 'generative',
    preset: { bpm: 96, meter: 3, key: 60, scale: 'major', progression: [0, 3, 4, 0, 5, 1, 4, 0], chords: 'piano', melody: 'piano', melodyChance: 0.6, density: 0.5, reverb: 0.5 },
  },
  {
    id: 'moonlit-greenhouse', title: 'Moonlit Greenhouse', category: 'Relaxing ambient', periods: ['night'], duration: 240, type: 'generative',
    preset: { bpm: 54, key: 57, scale: 'minor', progression: [0, 5, 3, 6], chords: 'pad', arp: 'musicbox', arpOctave: 1, density: 0.25, reverb: 0.8, nature: { crickets: 0.4 } },
  },
  {
    id: 'firefly-lullaby', title: 'Firefly Lullaby', category: 'Soft piano', periods: ['night', 'evening'], duration: 210, type: 'generative',
    preset: { bpm: 60, key: 60, scale: 'major', progression: [0, 3, 0, 4], chords: 'piano', arp: 'musicbox', arpOctave: 1, density: 0.3, reverb: 0.65, nature: { crickets: 0.3 } },
  },
  {
    id: 'starlight-meadow', title: 'Starlight Meadow', category: 'Relaxing ambient', periods: ['night'], duration: 240, type: 'generative',
    preset: { bpm: 50, key: 62, scale: 'lydian', progression: [0, 1, 4, 0], chords: 'pad', melody: 'flute', melodyChance: 0.3, density: 0.4, reverb: 0.8, nature: { crickets: 0.6, wind: 0.4 } },
  },
  {
    id: 'breathing-garden', title: 'Breathing Garden', category: 'Dreamy instrumental', periods: ['afternoon', 'night', 'morning'], duration: 220, type: 'generative',
    preset: { bpm: 56, key: 55, scale: 'major', progression: [0, 3, 5, 4], chords: 'pad', melody: 'musicbox', melodyChance: 0.35, density: 0.35, reverb: 0.7, nature: { stream: 0.7, birds: 0.15 } },
  },
];

export const TRACK_BY_ID = Object.fromEntries(PLAYLIST.map((t) => [t.id, t]));
