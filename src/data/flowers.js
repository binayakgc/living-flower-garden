/**
 * Flower collection — display information for each species.
 * Drawing code lives in src/flowers/renderers.js (keyed by the same `key`).
 */
export const FLOWERS = [
  { key: 'rose', name: 'Rose', symbol: 'Love, self-worth & kindness', theme: 'Self-worth & kindness', accent: '#e8667f', button: '#d94f6c' },
  { key: 'sunflower', name: 'Sunflower', symbol: 'Hope, optimism & warmth', theme: 'Hope & brighter days', accent: '#f2b632', button: '#e0a21c' },
  { key: 'tulip', name: 'Tulip', symbol: 'New beginnings & courage', theme: 'New beginnings & growth', accent: '#ef7ba0', button: '#e05f8c' },
  { key: 'daisy', name: 'Daisy', symbol: 'Gratitude & simple joys', theme: 'Gratitude & little moments', accent: '#9cc15a', button: '#6f9c35' },
  { key: 'lavender', name: 'Lavender', symbol: 'Peace, calm & self-care', theme: 'Peace & taking a break', accent: '#9b85d6', button: '#7d66c4' },
  { key: 'lily', name: 'Lily', symbol: 'Strength & inner beauty', theme: 'Strength & confidence', accent: '#e9b7c8', button: '#c97f9a' },
  { key: 'cherry', name: 'Cherry Blossom', symbol: 'Treasured, fleeting moments', theme: 'Beautiful moments', accent: '#f4a3c0', button: '#e47aa2' },
  { key: 'orchid', name: 'Orchid', symbol: 'Uniqueness & quiet confidence', theme: 'Individuality', accent: '#c15fc4', button: '#a245ae' },
  { key: 'cosmos', name: 'Cosmos', symbol: 'Balance, harmony & your own path', theme: 'Balance & harmony', accent: '#e77fb7', button: '#cf5c9c' },
  { key: 'bluebell', name: 'Bluebell', symbol: 'Gentle hope & new chances', theme: 'Hope & new opportunities', accent: '#6f8fe0', button: '#5674cc' },
];

export const FLOWER_BY_KEY = Object.fromEntries(FLOWERS.map((f) => [f.key, f]));
