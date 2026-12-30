import { onLane, type Lane, type Net, type Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import type { Ground } from './homesShape.ts';

// The signs of Japanese streets: the red stop triangle, speed limits, no entry, one way, round mirrors at blind corners, and the
// blue boards before big junctions. What a board says is true: it points along the shortest way to each road out of the town.
// How the plates are painted is in roadSigns.ts.

type V = [number, number, number];
export const STOP = 0, SPEED = 1, NO_PARKING = 4, NO_ENTRY = 5, ONE_WAY = 6, CROSSING = 7;
export const PLACE: Record<string, [string, string]> = { Bay: ['湾岸線', 'Bayshore'], Ginza: ['銀座', 'Ginza'], Hakone: ['箱根', 'Hakone'], Hakodate: ['函館', 'Hakodate'], Himeji: ['姫路', 'Himeji'], Hiroshima: ['広島', 'Hiroshima'], Kanazawa: ['金沢', 'Kanazawa'], Kiso: ['木曽', 'Kiso'], Kitakyushu: ['北九州', 'Kitakyushu'], Kofu: ['甲府', 'Kofu'], Kyoto: ['京都', 'Kyoto'], Mukojima: ['向島', 'Mukojima'], Nagano: ['長野', 'Nagano'], Nikko: ['日光', 'Nikko'], Onomichi: ['尾道', 'Onomichi'], Osaka: ['大阪', 'Osaka'], Otaru: ['小樽', 'Otaru'], Sendai: ['仙台', 'Sendai'], Omagari: ['大曲', 'Omagari'], Aomori: ['青森', 'Aomori'], Shiba: ['芝', 'Shiba'], Shirakawa: ['白川郷', 'Shirakawa-go'], Takayama: ['高山', 'Takayama'], Shibuya: ['渋谷', 'Shibuya'], Shinjuku: ['新宿', 'Shinjuku'], Tokyo: ['東京', 'Tokyo'], Ueno: ['上野', 'Ueno'], Yamagata: ['山形', 'Yamagata'], Yanaka: ['谷中', 'Yanaka'], Yokohama: ['横浜', 'Yokohama'] };
export const NAMES = Object.keys(PLACE);
type Uv = [number, number, number, number];
const small = (i: number): Uv => [i / 8, 1 / 8, (i + 1) / 8, 0], arrows = (ways: number): Uv => { const i = ways - 1, x = (i % 4) / 4, y = 1 / 8 + (i >> 2) / 4; return [x, y + 0.25, x + 0.25, y]; }, named = (n: string): Uv | null => { const i = NAMES.indexOf(n); if (i < 0) return null; const x = (i % 8) / 8, y = 5 / 8 + Math.floor(i / 8) * 190 / 2048; return [x, y + 190 / 2048, x + 1 / 8, y]; };

export interface Town { net: Net; gates: string[]; /** metres to the edge of the road */ depth: (x: number, y: number) => number; /** no signs here */ closed: (x: number, y: number) => boolean; /** family houses and narrow lanes */ quiet: boolean; mirrors: boolean; /** lanes that end at a painted stop line without lights */ halts: number[]; oneWay: { from: Spot; to: Spot; a: number; b: number }[]; zebras: Spot[][] }
export function streetSigns(g: Ground, signs: Pile, t: Town): void {
  const { metal } = g, { lanes } = t.net, taken: Spot[] = [], POST = [0.5, 0.51, 0.52, 0.3], BACK = [0.3, 0.31, 0.32, 0.3], free = (x: number, y: number, r = 1.6): boolean => t.depth(x, y) < -0.3 && t.depth(x, y) > -6 && !t.closed(x, y) && taken.every((q) => Math.hypot(q[0] - x, q[1] - y) > r);
  let q = 0.37; const luck = (): number => (q = (q * 9301.7 + 0.2113) % 1);
  /** the pavement beside a lane: k -1 left, 1 right */
  const kerb = (l: Lane, s: number, k: number): { x: number; y: number; psi: number } | null => { const p = onLane(l, Math.max(0.1, Math.min(l.long - 0.1, s)), { x: 0, y: 0, psi: 0 }), c = Math.cos(p.psi) * k, n = Math.sin(p.psi) * k; for (let o = 1; o < 16; o += 0.25) { const x = p.x + c * o, y = p.y - n * o; if (t.depth(x, y) < -0.55) return { x, y, psi: p.psi }; } return null; };
  /** a plate that looks back at who comes along psi. sides: 4 a square, 3 a triangle on its tip, else round */
  const plate = (x: number, y: number, z: number, psi: number, r: number, uv1: Uv, sides: number, high = r): void => {
    const n: V = [-Math.sin(psi), -Math.cos(psi), 0], rx = Math.cos(psi), ry = -Math.sin(psi), at = (u: number, v: number, o: number): V => [x + rx * u + n[0] * o, y + ry * u + n[1] * o, z + v], U = (u: number): number => uv1[0] + (uv1[2] - uv1[0]) * (u / r + 1) / 2, W = (v: number): number => uv1[1] + (uv1[3] - uv1[1]) * (v / high + 1) / 2;
    const p: Spot[] = sides === 4 ? [[-r, -high], [r, -high], [r, high], [-r, high]] : sides === 3 ? [[-0.1 * r, -0.98 * r], [0.1 * r, -0.98 * r], [0.98 * r, 0.62 * r], [0.9 * r, 0.8 * r], [-0.9 * r, 0.8 * r], [-0.98 * r, 0.62 * r]] : Array.from({ length: 28 }, (_, i): Spot => [Math.sin(i / 28 * 2 * Math.PI) * r * -1, Math.cos(i / 28 * 2 * Math.PI) * r]);
    for (const [pile, o, m] of [[signs, 0.065, n], [metal, 0.045, [-n[0], -n[1], 0]]] as [Pile, number, V][]) { pile.at(x, y); const ids = p.map(([u, v]) => pile.corner(at(u, v, o), m, U(u), W(v), pile === metal ? BACK : [0, 0, 0, 0])); for (let i = 2; i < ids.length; i++) if (pile === signs) pile.tri(ids[0], ids[i - 1], ids[i]); else pile.tri(ids[0], ids[i], ids[i - 1]); }
  };
  const post = (x: number, y: number, high: number, r = 0.035, c = POST): void => { taken.push([x, y]); metal.pipe([x, y, 0], [x, y, high], r, 8, c); };
  for (const i of t.halts) {
    const l = lanes[i], p = kerb(l, l.long - 1.2, -1); if (p && free(p.x, p.y)) { post(p.x, p.y, 2.75); plate(p.x, p.y, 2.3, p.psi, 0.42, small(STOP), 3); }
    if (t.mirrors && luck() < 0.6) { // a round mirror across the junction shows who comes from the side
      const e = onLane(l, l.long - 0.1, { x: 0, y: 0, psi: 0 }); for (let o = 6; o < 22; o += 0.5) { const x = e.x + Math.sin(e.psi) * o, y = e.y + Math.cos(e.psi) * o; if (t.depth(x, y) > -0.5) continue; if (!free(x, y, 2.5)) break; const c = [0.75, 0.2, 0.02, -0.2]; post(x, y, 2.75, 0.045, c); for (const k of [-1, 1]) { const a = e.psi + k * 0.42, n: Spot = [-Math.sin(a), -Math.cos(a)], X = x + Math.cos(e.psi) * k * 0.42, Y = y - Math.sin(e.psi) * k * 0.42; metal.pipe([X, Y, 2.5], [X + n[0] * 0.07, Y + n[1] * 0.07, 2.5], 0.4, 24, c, 0.4); const ids: number[] = []; metal.at(X, Y); const mid = metal.corner([X + n[0] * 0.13, Y + n[1] * 0.13, 2.5], [n[0], n[1], 0], 0, 0, [0.02, 0.022, 0.026, 1]); for (let j = 0; j <= 24; j++) { const w = j / 24 * Math.PI * 2, u = Math.cos(w) * 0.37, v = Math.sin(w) * 0.37; ids.push(metal.corner([X - n[1] * u + n[0] * 0.08, Y + n[0] * u + n[1] * 0.08, 2.5 + v], [(n[0] - n[1] * u * 1.2) * 0.9, (n[1] + n[0] * u * 1.2) * 0.9, v * 1.1], 0, 0, [0.02, 0.022, 0.026, 1])); if (j) metal.tri(mid, ids[j - 1], ids[j]); } } break; }
    }
  }
  lanes.forEach((l) => {
    if (l.turn || l.long < 60 || l.left >= 0) return; if (luck() < (l.big ? 0.7 : 0.4)) { const p = kerb(l, 10 + luck() * 16, -1); if (p && free(p.x, p.y)) { post(p.x, p.y, 2.95); plate(p.x, p.y, 2.62, p.psi, 0.3, small(t.quiet && !l.big ? SPEED : l.big ? SPEED + 2 : SPEED + 1), 28); if (luck() < 0.6) plate(p.x, p.y, 1.98, p.psi, 0.3, small(NO_PARKING), 28); } }
  });
  for (const w of t.oneWay) { const ways: [Spot, number, number][] = [[w.from, w.a, ONE_WAY], [w.to, w.b + Math.PI, NO_ENTRY]]; for (const [s, a, kind] of ways) for (let o = 1.5; o < 9; o += 0.25) { const back = kind === ONE_WAY ? 1 : 1, x = s[0] + Math.sin(a) * 7 * back - Math.cos(a) * o, y = s[1] + Math.cos(a) * 7 * back + Math.sin(a) * o; if (t.depth(x, y) > -0.5) continue; if (!free(x, y)) break; post(x, y, 2.7); if (kind === ONE_WAY) plate(x, y, 2.35, a, 0.27, small(ONE_WAY), 4); else plate(x, y, 2.35, a, 0.3, small(NO_ENTRY), 28); break; } }
  for (const z of t.zebras) { const a = z[0], b = z[z.length - 1]; if (luck() < 0.45) continue; const psi = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2; for (const [s, h] of [[a, psi], [b, psi + Math.PI]] as [Spot, number][]) for (let o = 0; o < 5; o += 0.3) { const x = s[0] + (s === a ? -1 : 1) * (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * o - Math.sin(h) * 2.6, y = s[1] + (s === a ? -1 : 1) * (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * o - Math.cos(h) * 2.6; if (t.depth(x, y) > -0.5) continue; if (free(x, y)) { post(x, y, 2.75); plate(x, y, 2.4, h, 0.3, small(CROSSING), 4); } break; } }
  // boards before the lights of the big streets: metres from every lane to every way out
  const far = t.gates.map((_, k) => { const d = lanes.map((l): number => l.leaves === k ? 0 : 1e9); for (let again = true; again;) { again = false; lanes.forEach((l, i) => { for (const n of l.next) if (d[n] + lanes[n].long < d[i] - 0.01) { d[i] = d[n] + lanes[n].long; again = true; } }); } return d; });
  for (const l of lanes) {
    if (l.turn || !l.big || l.left >= 0 || l.light < 0 || l.long < 62) continue; const s = l.stop - 32, p = kerb(l, s, -1); if (!p || !free(p.x, p.y, 3)) continue;
    // every lane beside this one counts: a board speaks for the whole street
    const all: number[] = []; for (let m: Lane | undefined = l; m; m = m.right >= 0 ? lanes[m.right] : undefined) all.push(...m.next); let mask = 0; for (const n of all) mask |= lanes[n].way < 0 ? 1 : lanes[n].way > 0 ? 4 : 2; if (!mask) continue;
    const best = new Map<number, { name: string; d: number }>(); t.gates.forEach((name, k) => { let way = 9, d = 1e8; for (const n of all) if (far[k][n] < d) { d = far[k][n]; way = lanes[n].way; } if (way === 9) return; const b = best.get(way); if (!b || d < b.d) best.set(way, { name, d }); }); if (!best.size) continue;
    const mid = onLane(l, s, { x: 0, y: 0, psi: 0 }), c = Math.cos(mid.psi), n = Math.sin(mid.psi), X = mid.x + c * 0.9, Y = mid.y - n * 0.9, z = 6.55; post(p.x, p.y, 7.1, 0.11, [0.42, 0.43, 0.44, 0.3]); for (const h of [6.0, 7.0]) metal.pipe([p.x, p.y, h], [X, Y, h], 0.055, 8, POST);
    plate(X, Y, z, mid.psi, 1.55, arrows(mask), 4, 1.25); const name = (w: number, u: number, v: number): void => { const b = best.get(w), at = b && named(b.name); if (!at) return; const x = X + c * u - n * 0.02, y = Y - n * u - c * 0.02; plate(x, y, z + v, mid.psi, 0.66, at, 4, 0.38); }; name(0, 0, 0.83); name(-1, -0.8, -0.74); name(1, 0.8, -0.74);
  }
}
