// Where every sign and picture of Shibuya lies in its two sheets. Numbers only; shibuyaSigns.ts draws them.

export interface Cell { u: number; v: number; w: number; h: number; /** width through height */ wide: number; /** the same in dots */ at: [number, number, number, number] }
export const SIGNS = [4096, 4576], SCREENS = [2048, 384];
const cell = ([W, H]: number[], x: number, y: number, w: number, h: number): Cell => ({ u: (x + 1.5) / W, v: (y + 1.5) / H, w: (w - 3) / W, h: (h - 3) / H, wide: w / h, at: [x, y, w, h] });
const many = (n: number, f: (i: number) => [number, number, number, number], sheet = SIGNS): Cell[] => Array.from({ length: n }, (_, i) => cell(sheet, ...f(i)));

/** hanging signs */
export const TALL = many(25, (i) => [i * 160, 0, 160, 768]);
export const BOARDS = many(16, (i) => [(i % 8) * 512, 768 + (i >> 3) * 256, 512, 256]);
/** names above the shop windows */
export const NAMES = many(12, (i) => [(i % 4) * 1024, 1280 + (i >> 2) * 128, 1024, 128]);
export const MORE = many(8, (i) => [(i % 4) * 1024, 2048 + (i >> 2) * 128, 1024, 128]);
export const NEW = many(16, (i) => [(i % 4) * 1024, 3072 + (i >> 2) * 128, 1024, 128]);
/** boards of the electric town, two to one */
export const ELECTRIC = many(16, (i) => [(i % 8) * 512, 3584 + (i >> 3) * 256, 512, 256]);
/** boards on the roofs of the food stalls of Fukuoka, three to one */
export const STALLS = many(8, (i) => [i * 512, 4096, 512, 170]);
/** every shop: its name, and which of the rooms behind the glass is its own (rooms.webp) */
export const SHOPS: { name: Cell; room: number }[] = [...NAMES.map((name, i) => ({ name, room: [3, 2, 5, 0, 7, 11, 4, 8, 15, 10, 13, 14][i] })), ...MORE.map((name, i) => ({ name, room: [1, 9, 6, 12, 14, 13, 5, 3][i] })), ...NEW.map((name, i) => ({ name, room: [3, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 1, 4][i] }))];
export const SMALL = many(14, (i) => [i * 256, 1664, 256, 256]);
export const GATE = cell(SIGNS, 0, 1920, 1536, 128), CLOSED = cell(SIGNS, 1536, 1920, 512, 128);
export const NEWS = cell(SCREENS, 0, 8, 2048, 96), FISH = cell(SCREENS, 0, 120, 512, 248);
/** Photographed adverts lie in a picture of their own (ads.webp). Two added to u says so to the material. */
const PHOTOS = [4096, 4096], photo = (c: Cell): Cell => ({ ...c, u: c.u + 2 });
export const ADS = many(16, (i) => [(i % 4) * 1024, (i >> 2) * 512, 1024, 512], PHOTOS).map(photo);
export const POSTERS = many(16, (i) => [(i % 8) * 512, 2048 + (i >> 3) * 1024, 512, 1024], PHOTOS).map(photo);
/** Two drinks machines, in the picture with the paper windows (street.webp). Four added to u. */
export const VENDING = many(2, (i) => [1024 + i * 512, 0, 512, 1024], [2048, 1024]).map((c): Cell => ({ ...c, u: c.u + 4 }));
/** names on gates and landmarks, 4 to 1 */
export const PLACES = many(6, (i) => i < 2 ? [3584, 1664 + i * 128, 512, 128] : [2048 + (i - 2) * 512, 1920, 512, 128]);
/** name board of the station by the sea */
export const STATION = cell(SIGNS, 2440, 2924, 512, 128);
/** the giant lanterns of Asakusa, and the name plates of its gates: lying and standing */
export const LANTERNS = many(2, (i) => [i * 1024, 2304, 1024, 768]), PLAQUE = cell(SIGNS, 2048, 2304, 768, 272), UPRIGHT = cell(SIGNS, 2816, 2304, 272, 512);
/** name plate of the bronze gate below the mountain */
export const MOUNTAIN_PLATE = cell(SIGNS, 3296, 2808, 168, 264);
/** old streets: split curtains, two to one; tall cloth banners and lit paper signs, one to nearly four */
export const CURTAINS = many(4, (i) => [3088 + (i % 2) * 504, 2304 + (i >> 1) * 252, 504, 252]), BANNERS = many(3, (i) => [2048 + i * 128, 2576, 128, 496]), LAMPSIGNS = many(5, (i) => i < 3 ? [2432 + i * 128, 2576, 128, 340] : [3088 + (i - 3) * 100, 2808, 100, 264]);
/** banners before the shops of today: noodles, beer, lunch, coffee, bargains, vegetables, open, sale */
export const FLAGS = many(8, (i) => [3472 + i * 76, 2808, 72, 264]);
/** coin car parks: the sign on the post, and the board with the prices */
export const COIN_SIGN = cell(SIGNS, 0, 4270, 260, 300), COIN_BOARD = cell(SIGNS, 264, 4270, 600, 300);
