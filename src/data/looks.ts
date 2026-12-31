import type { Look } from './types'

/* The first six are the sample friends. Any of them can be picked in Edit profile. */
export const looks: [Look, ...Look[]] = [
  { hair: 'waves', skin: '#c98d62', hairColour: '#3a2219', shirt: '#d9573f', backdrop: '#f7c873' },
  { hair: 'curls', skin: '#8a5636', hairColour: '#1c1411', shirt: '#f4ead6', backdrop: '#4f97f2', beard: true },
  { hair: 'bun', skin: '#b97a4e', hairColour: '#20151a', shirt: '#6b57c8', backdrop: '#9ad7c4' },
  { hair: 'beanie', skin: '#f1c6a5', hairColour: '#d08a1d', shirt: '#2f5d50', backdrop: '#b7d3f2' },
  { hair: 'bob', skin: '#f3cfb3', hairColour: '#a8492a', shirt: '#1f3b65', backdrop: '#f4b6a6', glasses: true },
  { hair: 'scarf', skin: '#d9a27a', hairColour: '#17806f', shirt: '#17806f', backdrop: '#f3dfb0' },
  { hair: 'crop', skin: '#e3b08a', hairColour: '#4a3526', shirt: '#2878e8', backdrop: '#cfe0f5' },
  { hair: 'crop', skin: '#6f432a', hairColour: '#17110f', shirt: '#f3b73e', backdrop: '#7fb8e8', glasses: true },
]
