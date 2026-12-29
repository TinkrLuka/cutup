// What the car can wear. Only data; src/render/rx7Paint.ts puts it on the model.

export type LookKind = 'paint' | 'finish' | 'wheels' | 'calipers' | 'tint';
export interface Look { id: string; kind: LookKind; name: string; price: number; /** sRGB, for the swatch and the car */ color?: string; }

export const LOOK_KINDS: { id: LookKind; name: string }[] = [
  { id: 'paint', name: 'Paint' }, { id: 'finish', name: 'Finish' }, { id: 'wheels', name: 'Wheel colour' }, { id: 'calipers', name: 'Brake colour' }, { id: 'tint', name: 'Window tint' },
];

export const LOOKS: Look[] = [
  { id: 'orange', kind: 'paint', name: 'Sunset orange', price: 0, color: '#e8590c' },
  { id: 'red', kind: 'paint', name: 'Deep red', price: 300, color: '#a80f14' },
  { id: 'yellow', kind: 'paint', name: 'Racing yellow', price: 300, color: '#f2b50a' },
  { id: 'white', kind: 'paint', name: 'Chalk white', price: 300, color: '#e6e7e4' },
  { id: 'silver', kind: 'paint', name: 'Silver stone', price: 300, color: '#93989d' },
  { id: 'black', kind: 'paint', name: 'Midnight black', price: 400, color: '#0d0e10' },
  { id: 'blue', kind: 'paint', name: 'Harbor blue', price: 400, color: '#1440a8' },
  { id: 'teal', kind: 'paint', name: 'Deep teal', price: 400, color: '#0b6a6a' },
  { id: 'green', kind: 'paint', name: 'Forest green', price: 400, color: '#17502c' },
  { id: 'purple', kind: 'paint', name: 'Night purple', price: 600, color: '#3d1a6b' },
  { id: 'pink', kind: 'paint', name: 'Hot pink', price: 600, color: '#d4317c' },
  { id: 'mint', kind: 'paint', name: 'Pale mint', price: 600, color: '#8fcfb4' },

  { id: 'gloss', kind: 'finish', name: 'Gloss', price: 0 },
  { id: 'satin', kind: 'finish', name: 'Satin', price: 800 },
  { id: 'matte', kind: 'finish', name: 'Matte', price: 1200 },
  { id: 'wet', kind: 'finish', name: 'Deep show gloss', price: 1500 },

  { id: 'chrome', kind: 'wheels', name: 'Chrome', price: 0, color: '#e9ebee' },
  { id: 'wblack', kind: 'wheels', name: 'Black', price: 250, color: '#141517' },
  { id: 'wgrey', kind: 'wheels', name: 'Gunmetal', price: 250, color: '#4a4d52' },
  { id: 'wwhite', kind: 'wheels', name: 'White', price: 250, color: '#e4e5e3' },
  { id: 'wbronze', kind: 'wheels', name: 'Bronze', price: 350, color: '#80562c' },
  { id: 'wgold', kind: 'wheels', name: 'Gold', price: 500, color: '#c4922c' },
  { id: 'wred', kind: 'wheels', name: 'Red', price: 350, color: '#a01317' },

  { id: 'cstock', kind: 'calipers', name: 'Factory silver', price: 0, color: '#c9c8c4' },
  { id: 'cred', kind: 'calipers', name: 'Red', price: 150, color: '#b3161a' },
  { id: 'cyellow', kind: 'calipers', name: 'Yellow', price: 150, color: '#e9b413' },
  { id: 'cblue', kind: 'calipers', name: 'Blue', price: 150, color: '#1a4fb8' },
  { id: 'cblack', kind: 'calipers', name: 'Black', price: 150, color: '#131416' },

  { id: 'clear', kind: 'tint', name: 'Factory glass', price: 0 },
  { id: 'light', kind: 'tint', name: 'Light smoke', price: 200 },
  { id: 'dark', kind: 'tint', name: 'Dark smoke', price: 300 },
  { id: 'limo', kind: 'tint', name: 'Blackout', price: 450 },
];

export type Wearing = Record<LookKind, string>;
export const FACTORY: Readonly<Wearing> = { paint: 'orange', finish: 'gloss', wheels: 'chrome', calipers: 'cstock', tint: 'clear' };
export const lookById = new Map(LOOKS.map((l) => [l.id, l]));
