// A small Japan. Places lie where they really are; the dull hours of road between them are left out.
// A link is one drive from a way out of one town to a way into another, past some sights on the way.

/** height of the ground in towns */
export const GROUND = 0;
export const START = 'shibuya';
export interface Place {
  title: string; /** the region, for the map */ part: string; /** one line about it */ about: string;
  /** degrees east and north */ at: [number, number];
  /** where you start: metres east and north of its middle, and heading */ spot: [number, number, number];
  /** how full its streets are, from a quiet night to a busy one: 1 is one car to every 34 m of lane */ busy: [number, number];
}
export const PLACES: Record<string, Place> = {
  shibuya: { title: 'Shibuya', part: 'Tokyo', about: 'The crossing', at: [139.7005, 35.6595], spot: [-70, 2, 95], busy: [0.45, 0.72] },
  kabukicho: { title: 'Shinjuku', part: 'Tokyo', about: 'Kabukicho, signs up to the roofs', at: [139.702, 35.6945], spot: [90, -100, 0], busy: [0.34, 0.6] },
  ginza: { title: 'Ginza', part: 'Tokyo', about: 'Wide avenues, glass fronts', at: [139.765, 35.6717], spot: [-110, -130, 45], busy: [0.36, 0.6] },
  akihabara: { title: 'Akihabara', part: 'Tokyo', about: 'Electric Town, boards up to the roofs', at: [139.7713, 35.6995], spot: [-14, -196, 6], busy: [0.4, 0.68] },
  tokyotower: { title: 'Tokyo Tower', part: 'Tokyo', about: 'Shiba, under the red tower', at: [139.7454, 35.6586], spot: [-150, 150, 160], busy: [0.4, 0.8] },
  asakusa: { title: 'Asakusa', part: 'Tokyo', about: 'Thunder Gate, lanterns and the pagoda', at: [139.7962, 35.7128], spot: [100, -221.5, 278], busy: [0.35, 0.7] },
  denenchofu: { title: 'Den-en-chofu', part: 'Tokyo', about: 'Family houses along streets like a fan', at: [139.6655, 35.5975], spot: [-60, 60, 135], busy: [0.1, 0.32] },
  yanaka: { title: 'Yanaka', part: 'Tokyo', about: 'Quiet lanes, poles and wires', at: [139.7665, 35.7265], spot: [-150, 100, 0], busy: [0.12, 0.35] },
  minatomirai: { title: 'Yokohama', part: 'Yokohama', about: 'Harbour with the big wheel', at: [139.632, 35.4545], spot: [120, 210, 60], busy: [0.35, 0.8] },
  daikoku: { title: 'Daikoku', part: 'Yokohama', about: 'Car meet under the ramps', at: [139.68, 35.462], spot: [-36, -58, 135], busy: [0.12, 0.3] },
  fujiyoshida: { title: 'Fujiyoshida', part: 'Mount Fuji', about: 'Old shopping street, the mountain at its end', at: [138.802, 35.488], spot: [106, 384, 206], busy: [0.2, 0.5] },
  magome: { title: 'Magome', part: 'Kiso valley', about: 'Post town from the age of the samurai', at: [137.568, 35.5265], spot: [-118, -51, 40], busy: [0.06, 0.2] },
  gion: { title: 'Kyoto', part: 'Kansai', about: 'Gion, wooden houses and lanterns', at: [135.775, 35.0037], spot: [5, -60, 180], busy: [0.25, 0.6] },
  dotonbori: { title: 'Osaka', part: 'Kansai', about: 'Dotonbori, along the canal', at: [135.5013, 34.6687], spot: [-80, 180, 180], busy: [0.6, 1.05] },
  kawagoe: { title: 'Kawagoe', part: 'Saitama', about: 'Black warehouses and an old bell tower', at: [139.4828, 35.9237], spot: [-1, -200, 3], busy: [0.3, 0.7] },
  matsumoto: { title: 'Matsumoto', part: 'Japanese Alps', about: 'Black castle in its moat', at: [137.9695, 36.236], spot: [-216, 320, 95], busy: [0.15, 0.45] },
  himeji: { title: 'Himeji', part: 'Kansai', about: 'White castle on its hill', at: [134.6925, 34.8335], spot: [-47, -70, 15], busy: [0.25, 0.6] },
  onomichi: { title: 'Onomichi', part: 'Inland Sea', about: 'Small port under the hills', at: [133.2, 34.409], spot: [-120, -110, 45], busy: [0.12, 0.4] },
  nakasu: { title: 'Fukuoka', part: 'Kyushu', about: 'Nakasu, food stalls and neon on the river', at: [130.406, 33.5915], spot: [-215, 105, 62], busy: [0.35, 0.65] },
  ginzan: { title: 'Ginzan Onsen', part: 'Tohoku', about: 'Hot spring street in the snow, inns under gas lamps', at: [140.5305, 38.5705], spot: [-37, 27, 160], busy: [0.03, 0.1] },
  kakunodate: { title: 'Kakunodate', part: 'Tohoku', about: 'Samurai street under weeping cherries', at: [140.5615, 39.5985], spot: [-8, 270, 176], busy: [0.08, 0.22] },
  sapporo: { title: 'Sapporo', part: 'Hokkaido', about: 'Susukino in deep snow', at: [141.3535, 43.0555], spot: [130, 26, 260], busy: [0.3, 0.55] },
  kamakura: { title: 'Kamakura', part: 'Shonan coast', about: 'Sea road, green trams, the famous crossing', at: [139.4955, 35.3078], spot: [530, -134, 274], busy: [0.2, 0.5] },
  shirakawa: { title: 'Shirakawa-go', part: 'Hida mountains', about: 'Thatched farmhouses deep in snow', at: [136.9065, 36.2575], spot: [-10, 200, 190], busy: [0.05, 0.16] },
  kanazawa: { title: 'Kanazawa', part: 'Sea of Japan', about: 'Samurai quarter behind earth walls', at: [136.6505, 36.5632], spot: [-28, 40, 340], busy: [0.12, 0.38] },
};

export interface Stop { theme: string; name: string; /** degrees east and north */ at: [number, number] }
export interface Link { a: string; /** which way out of a */ ga: string; b: string; gb: string; via: Stop[]; /** how full the road is */ busy: [number, number] }
const stop = (theme: string, name: string, east: number, north: number): Stop => ({ theme, name, at: [east, north] });
const CITY: [number, number] = [0.6, 1], LAND: [number, number] = [0.3, 0.7];
export const WILD: [number, number] = [0.12, 0.4];
export const LINKS: Link[] = [
  // Tokyo
  { a: 'shibuya', ga: 'Shinjuku', b: 'kabukicho', gb: 'Shibuya', busy: CITY, via: [stop('white tunnel', 'Yamate Tunnel', 139.685, 35.677)] },
  { a: 'shibuya', ga: 'Ginza', b: 'ginza', gb: 'Shibuya', busy: CITY, via: [stop('office canyon', 'Akasaka', 139.737, 35.672)] },
  { a: 'shibuya', ga: 'Bay', b: 'tokyotower', gb: 'Shibuya', busy: CITY, via: [stop('loop', 'Ichinohashi Junction', 139.737, 35.6545)] },
  { a: 'ginza', ga: 'Shiba', b: 'tokyotower', gb: 'Ginza', busy: CITY, via: [stop('office canyon', 'Shimbashi', 139.757, 35.666)] },
  { a: 'ginza', ga: 'Yanaka', b: 'akihabara', gb: 'Ginza', busy: CITY, via: [stop('office canyon', 'Kanda', 139.77, 35.69)] },
  { a: 'akihabara', ga: 'Ueno', b: 'yanaka', gb: 'Ginza', busy: CITY, via: [stop('old town', 'Ueno', 139.777, 35.712)] },
  { a: 'akihabara', ga: 'Asakusa', b: 'asakusa', gb: 'Ueno', busy: CITY, via: [stop('office canyon', 'Kuramae', 139.79, 35.703)] },
  { a: 'akihabara', ga: 'Shinjuku', b: 'kabukicho', gb: 'Yanaka', busy: CITY, via: [stop('white tunnel', 'Iidabashi', 139.745, 35.702)] },
  { a: 'kabukicho', ga: 'Yanaka', b: 'yanaka', gb: 'Shinjuku', busy: CITY, via: [stop('old town', 'Waseda', 139.722, 35.709)] },
  { a: 'yanaka', ga: 'Nikko', b: 'kabukicho', gb: 'Nikko', busy: WILD, via: [stop('pass', 'Irohazaka, Nikko', 139.52, 36.735), stop('yellow tunnel', 'Asukayama Tunnel', 139.735, 35.752)] },
  { a: 'ginza', ga: 'Yanaka', b: 'asakusa', gb: 'Ginza', busy: CITY, via: [stop('office canyon', 'Nihonbashi', 139.775, 35.684)] },
  { a: 'asakusa', ga: 'Ueno', b: 'yanaka', gb: 'Ginza', busy: CITY, via: [stop('old town', 'Iriya', 139.784, 35.721)] },
  { a: 'asakusa', ga: 'Mukojima', b: 'minatomirai', gb: 'Bay', busy: LAND, via: [stop('loop', 'Hakozaki Junction', 139.787, 35.68), stop('bay road', 'Tatsumi', 139.81, 35.645)] },
  // north
  { a: 'yanaka', ga: 'Nikko', b: 'ginzan', gb: 'Sendai', busy: WILD, via: [stop('office canyon', 'Sendai', 140.87, 38.2), stop('yellow tunnel', 'Sekiyama Tunnel', 140.63, 38.37)] },
  { a: 'ginzan', ga: 'Yamagata', b: 'kakunodate', gb: 'Omagari', busy: WILD, via: [stop('white tunnel', 'Okachi Tunnel', 140.42, 38.95), stop('pass', 'Yokote', 140.55, 39.31)] },
  { a: 'kakunodate', ga: 'Aomori', b: 'sapporo', gb: 'Hakodate', busy: WILD, via: [stop('pass', 'Hakkoda', 140.88, 40.65), stop('white tunnel', 'Seikan Tunnel', 140.33, 41.2)] },
  { a: 'kabukicho', ga: 'Nikko', b: 'sapporo', gb: 'Otaru', busy: WILD, via: [stop('yellow tunnel', 'Kanetsu Tunnel', 138.93, 36.84), stop('pass', 'Niseko', 140.7, 42.85)] },
  // the bay
  { a: 'ginza', ga: 'Bay', b: 'minatomirai', gb: 'Bay', busy: LAND, via: [stop('rainbow bridge', 'Rainbow Bridge', 139.7636, 35.6365), stop('bay road', 'Honmoku', 139.67, 35.43)] },
  { a: 'ginza', ga: 'Bay', b: 'daikoku', gb: 'Tokyo', busy: LAND, via: [stop('rainbow bridge', 'Rainbow Bridge', 139.7636, 35.6365)] },
  { a: 'tokyotower', ga: 'Bay', b: 'daikoku', gb: 'Tokyo', busy: LAND, via: [stop('yellow tunnel', 'Haneda Tunnel', 139.765, 35.56)] },
  { a: 'daikoku', ga: 'Yokohama', b: 'minatomirai', gb: 'Bay', busy: LAND, via: [stop('bay road', 'Bay Bridge', 139.664, 35.453)] },
  { a: 'tokyotower', ga: 'Bay', b: 'minatomirai', gb: 'Tokyo', busy: LAND, via: [stop('yellow tunnel', 'Haneda Tunnel', 139.765, 35.56)] },
  { a: 'shibuya', ga: 'Yokohama', b: 'minatomirai', gb: 'Hakone', busy: LAND, via: [stop('old town', 'Setagaya', 139.65, 35.645)] },
  { a: 'shibuya', ga: 'Yokohama', b: 'denenchofu', gb: 'Shibuya', busy: LAND, via: [stop('old town', 'Meguro', 139.69, 35.63)] },
  { a: 'denenchofu', ga: 'Yokohama', b: 'minatomirai', gb: 'Hakone', busy: LAND, via: [stop('white tunnel', 'Hodogaya Tunnel', 139.6, 35.5)] },
  // the sea at Kamakura
  { a: 'kamakura', ga: 'Yokohama', b: 'minatomirai', gb: 'Hakone', busy: LAND, via: [stop('bay road', 'Zushi', 139.58, 35.3)] },
  { a: 'kamakura', ga: 'Tokyo', b: 'shibuya', gb: 'Yokohama', busy: LAND, via: [stop('yellow tunnel', 'Asahina Tunnel', 139.58, 35.33)] },
  { a: 'kamakura', ga: 'Hakone', b: 'fujiyoshida', gb: 'Hakone', busy: LAND, via: [stop('pass', 'Hakone', 139.02, 35.23)] },
  // the mountain
  { a: 'kabukicho', ga: 'Nagano', b: 'fujiyoshida', gb: 'Tokyo', busy: LAND, via: [stop('yellow tunnel', 'Kobotoke Tunnel', 139.21, 35.63), stop('pass', 'Otsuki', 138.94, 35.6)] },
  { a: 'fujiyoshida', ga: 'Kofu', b: 'magome', gb: 'Tokyo', busy: WILD, via: [stop('white tunnel', 'Misaka Tunnel', 138.77, 35.56)] },
  { a: 'fujiyoshida', ga: 'Hakone', b: 'minatomirai', gb: 'Kyoto', busy: WILD, via: [stop('pass', 'Lake Ashi', 139.0, 35.2)] },
  { a: 'fujiyoshida', ga: 'Kofu', b: 'matsumoto', gb: 'Kiso', busy: WILD, via: [stop('pass', 'Lake Suwa', 138.09, 36.03)] },
  { a: 'magome', ga: 'Tokyo', b: 'matsumoto', gb: 'Kiso', busy: WILD, via: [stop('white tunnel', 'Torii Tunnel', 137.79, 35.95)] },
  { a: 'matsumoto', ga: 'Nagano', b: 'kanazawa', gb: 'Tokyo', busy: WILD, via: [stop('pass', 'Hakuba', 137.86, 36.7)] },
  { a: 'matsumoto', ga: 'Nagano', b: 'kabukicho', gb: 'Nagano', busy: LAND, via: [stop('yellow tunnel', 'Usui Tunnel', 138.65, 36.35)] },
  { a: 'kawagoe', ga: 'Tokyo', b: 'kabukicho', gb: 'Nagano', busy: LAND, via: [stop('loop', 'Nerima', 139.62, 35.76)] },
  { a: 'kawagoe', ga: 'Nagano', b: 'matsumoto', gb: 'Nagano', busy: WILD, via: [stop('white tunnel', 'Wada Tunnel', 138.15, 36.2)] },
  // the snow country behind the mountains
  { a: 'magome', ga: 'Kyoto', b: 'shirakawa', gb: 'Takayama', busy: WILD, via: [stop('pass', 'Takayama', 137.25, 36.13), stop('white tunnel', 'Hida Tunnel', 137.0, 36.2)] },
  { a: 'shirakawa', ga: 'Kanazawa', b: 'kanazawa', gb: 'Shirakawa', busy: WILD, via: [stop('white tunnel', 'Gokayama Tunnel', 136.87, 36.42)] },
  { a: 'kanazawa', ga: 'Kyoto', b: 'gion', gb: 'Nagano', busy: WILD, via: [stop('pass', 'Hokuriku road', 136.2, 35.75)] },
  { a: 'kabukicho', ga: 'Nagano', b: 'kanazawa', gb: 'Tokyo', busy: WILD, via: [stop('yellow tunnel', 'Usui Tunnel', 138.65, 36.35), stop('pass', 'Nagano', 138.18, 36.65)] },
  // west
  { a: 'kabukicho', ga: 'Nagano', b: 'magome', gb: 'Tokyo', busy: WILD, via: [stop('white tunnel', 'Sasago Tunnel', 138.79, 35.61), stop('pass', 'Kiso valley', 137.7, 35.7)] },
  { a: 'minatomirai', ga: 'Kyoto', b: 'gion', gb: 'Yokohama', busy: LAND, via: [stop('pass', 'Hakone', 139.02, 35.23), stop('old town', 'Nagoya', 136.9, 35.17)] },
  { a: 'magome', ga: 'Kyoto', b: 'gion', gb: 'Nagano', busy: WILD, via: [stop('yellow tunnel', 'Enasan Tunnel', 137.6, 35.44)] },
  { a: 'gion', ga: 'Osaka', b: 'dotonbori', gb: 'Kyoto', busy: LAND, via: [stop('loop', 'Umeda', 135.497, 34.705)] },
  { a: 'dotonbori', ga: 'Himeji', b: 'himeji', gb: 'Osaka', busy: LAND, via: [stop('bay road', 'Kobe harbour', 135.21, 34.68)] },
  { a: 'gion', ga: 'Osaka', b: 'himeji', gb: 'Kyoto', busy: WILD, via: [stop('pass', 'Tamba hills', 135.2, 35.02)] },
  { a: 'himeji', ga: 'Onomichi', b: 'onomichi', gb: 'Himeji', busy: WILD, via: [stop('white tunnel', 'Bizen Tunnel', 134.18, 34.75)] },
  { a: 'dotonbori', ga: 'Onomichi', b: 'onomichi', gb: 'Himeji', busy: WILD, via: [stop('rainbow bridge', 'Seto Bridge', 133.81, 34.4)] },
  { a: 'onomichi', ga: 'Hiroshima', b: 'nakasu', gb: 'Hiroshima', busy: LAND, via: [stop('bay road', 'Hiroshima', 132.4, 34.3), stop('rainbow bridge', 'Kanmon Bridge', 130.96, 33.96)] },
  { a: 'himeji', ga: 'Onomichi', b: 'nakasu', gb: 'Kitakyushu', busy: WILD, via: [stop('pass', 'Chugoku mountains', 132.9, 34.85), stop('yellow tunnel', 'Kanmon Tunnel', 130.93, 34.02)] },
];
