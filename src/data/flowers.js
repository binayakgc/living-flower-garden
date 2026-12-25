/**
 * Flower collection — display information for each species.
 * Drawing code lives in src/flowers/renderers.js (keyed by the same `key`).
 */
export const FLOWERS = [
  { key: 'rose', tagline: 'A symbol of love and strength.', name: 'Rose', symbol: 'Love, self-worth & kindness', theme: 'Self-worth & kindness', accent: '#e8667f', button: '#d94f6c' },
  { key: 'sunflower', tagline: 'Always look towards the light.', name: 'Sunflower', symbol: 'Hope, optimism & warmth', theme: 'Hope & brighter days', accent: '#f2b632', button: '#e0a21c' },
  { key: 'tulip', tagline: 'New beginnings and fresh hopes.', name: 'Tulip', symbol: 'New beginnings & courage', theme: 'New beginnings & growth', accent: '#ef7ba0', button: '#e05f8c' },
  { key: 'daisy', tagline: 'Small joys make life beautiful.', name: 'Daisy', symbol: 'Gratitude & simple joys', theme: 'Gratitude & little moments', accent: '#9cc15a', button: '#6f9c35' },
  { key: 'lavender', tagline: 'Peace blooms within you.', name: 'Lavender', symbol: 'Peace, calm & self-care', theme: 'Peace & taking a break', accent: '#9b85d6', button: '#7d66c4' },
  { key: 'lily', tagline: 'You are enough.', name: 'Lily', symbol: 'Strength & inner beauty', theme: 'Strength & confidence', accent: '#e9b7c8', button: '#ffffff', buttonText: '#3a3a3a' },
  { key: 'cherry', tagline: 'Life is beautiful, even in moments.', name: 'Cherry Blossom', symbol: 'Treasured, fleeting moments', theme: 'Beautiful moments', accent: '#f4a3c0', button: '#ee6fa3' },
  { key: 'orchid', tagline: 'You are unique and special.', name: 'Orchid', symbol: 'Uniqueness & quiet confidence', theme: 'Individuality', accent: '#b45fd0', button: '#8f3fc0' },
  { key: 'cosmos', tagline: 'Find your balance, gently.', name: 'Cosmos', symbol: 'Balance, harmony & your own path', theme: 'Balance & harmony', accent: '#e77fb7', button: '#cf5c9c' },
  { key: 'bluebell', tagline: 'Hope rings softly, always.', name: 'Bluebell', symbol: 'Gentle hope & new chances', theme: 'Hope & new opportunities', accent: '#6f8fe0', button: '#5674cc' },
];

export const FLOWER_BY_KEY = Object.fromEntries(FLOWERS.map((f) => [f.key, f]));

/** Realistic photograph of each flower (public/images/flowers), used by the cards and the message panel. */
export const flowerImage = (key) => `${import.meta.env.BASE_URL}images/flowers/${key}.webp`;
export const gardenImage = (name) => `${import.meta.env.BASE_URL}images/garden-${name}.webp`;
