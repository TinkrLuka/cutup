// Sizes that both the shapes and the shaders need. No three.js here: the web worker that works out new road reads this too.

export const LAMP = { gap: 34, high: 9.2, reach: 4.9 };
export const TUBE = { high: 5.0, out: 5.65, gap: 3.4, long: 2.1, color: [1, 0.5, 0.12] };
/** gap between the little lamps on the right wall */
export const DOT = 4.25;
/** towers of the bridge above the road; the light line on its walls: metres out from the road edge, height */
export const HIGH = 46, LINE = [0.075, 0.86];

/** The sheet with every sign and advert: where each one is on it. */
export const SIZE = 2048, SHEET_HIGH = 4096;
export interface Sign { x: number; y: number; w: number; h: number }
/** Green signs over the road: one for every town, in this order, with its name in Japanese; after them one for the next exit. */
export const WHERE: [string, string][] = [['shibuya', '渋谷'], ['kabukicho', '新宿'], ['ginza', '銀座'], ['akihabara', '秋葉原'], ['tokyotower', '芝公園'], ['asakusa', '浅草'], ['denenchofu', '田園調布'], ['yanaka', '谷中'], ['minatomirai', '横浜'], ['daikoku', '大黒'], ['fujiyoshida', '富士吉田'], ['magome', '馬籠'], ['matsumoto', '松本'], ['kawagoe', '川越'], ['gion', '京都'], ['dotonbori', '大阪'], ['himeji', '姫路'], ['onomichi', '尾道'], ['nakasu', '福岡'], ['sapporo', '札幌'], ['ginzan', '銀山温泉'], ['kakunodate', '角館'], ['kamakura', '鎌倉'], ['shirakawa', '白川郷'], ['kanazawa', '金沢']];
export interface Sheet { wide: Sign[]; tall: Sign[]; green: Sign[] }
/** corners of a sign in the sheet */
export const spot = (s: Sign): [number, number, number, number] => [(s.x + 1) / SIZE, (s.y + 1) / SHEET_HIGH, (s.w - 2) / SIZE, (s.h - 2) / SHEET_HIGH];
/** Signs in made-up spots, for working out sizes without drawing them. */
export const paperSheet = (): Sheet => { const l = (n: number, w: number, h: number): Sign[] => Array.from({ length: n }, (_, i) => ({ x: i * w, y: 0, w, h })); return { wide: l(8, 512, 256), tall: l(16, 128, 512), green: l(WHERE.length + 1, 682, 341) }; };

/** Flood light masts on a quay: every so many metres, the first one, how high. */
export const MAST = { gap: 48, first: 24, high: 25 };
