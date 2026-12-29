// A small Japan. Places lie where they really are; the dull hours of road between them are left out.
// A link is one drive from a way out of one town to a way into another, past some sights on the way.

/** height of the ground in towns */
export const GROUND = 0;
export const START = 'shibuya';
export interface Stop { theme: string; name: string; /** degrees east and north */ at: [number, number] }
export interface Link { a: string; /** which way out of a */ ga: string; b: string; gb: string; via: Stop[] }

const stop = (theme: string, name: string, east: number, north: number): Stop => ({ theme, name, at: [east, north] });
export const LINKS: Link[] = [
  { a: 'shibuya', ga: 'Ginza', b: 'shibuya', gb: 'Bay', via: [stop('office canyon', 'Akasaka', 139.737, 35.672), stop('rainbow bridge', 'Rainbow Bridge', 139.7636, 35.6365)] },
  { a: 'shibuya', ga: 'Yokohama', b: 'shibuya', gb: 'Shinjuku', via: [stop('old town', 'Setagaya', 139.65, 35.645), stop('white tunnel', 'Yamate Tunnel', 139.685, 35.69)] },
];
