import { TOWN, type Country } from '../sim/country.ts';
import { LINKS, PLACES, type Link } from '../sim/japan.ts';
import coast from './coast.json' with { type: 'json' };

// The map: Japan as it is, with every place and road of the game where it really lies, Tokyo once more in large, and the streets
// around you. Coastline: Natural Earth, public domain.

type P = [number, number];
const W = 1200, H = 700, K = 0.815; // K: how much narrower a degree east is than one north, at this latitude
interface View { x: number; y: number; w: number; h: number; lon: number; lat: number; per: number }
const LAND: View = { x: 0, y: 0, w: W, h: H, lon: 129.6, lat: 37.5, per: 138 }, CITY: View = { x: 842, y: 330, w: 334, h: 346, lon: 139.5, lat: 35.79, per: 1010 }, NORTH: View = { x: 430, y: 16, w: 252, h: 236, lon: 137.2, lat: 45.75, per: 29.5 };
const FAR = ['sapporo', 'ginzan', 'kakunodate'], viewOf = (n: string): View => TOKYO.includes(n) ? CITY : FAR.includes(n) ? NORTH : LAND;
const put = (v: View, [lon, lat]: P): P => [v.x + (lon - v.lon) * K * v.per, v.y + (v.lat - lat) * v.per];
const txt = (n: number): string => n.toFixed(1), TOKYO = ['shibuya', 'kabukicho', 'ginza', 'akihabara', 'tokyotower', 'yanaka', 'asakusa', 'denenchofu', 'minatomirai', 'daikoku'];
const line = (p: P[]): string => { // a road that bends softly through its points
  let d = `M${txt(p[0][0])} ${txt(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; d += `C${txt(b[0] + (c[0] - a[0]) / 6)} ${txt(b[1] + (c[1] - a[1]) / 6)} ${txt(c[0] - (e[0] - b[0]) / 6)} ${txt(c[1] - (e[1] - b[1]) / 6)} ${txt(c[0])} ${txt(c[1])}`; } return d;
};
const points = (l: Link): P[] => [PLACES[l.a].at, ...l.via.map((v) => v.at), PLACES[l.b].at];
const landIn = (v: View): string => (coast as P[][]).map((r) => `M${r.map((q) => put(v, q).map(txt).join(' ')).join('L')}Z`).join('');
/** names that would lie on a road or on each other go to another side */
const SIDE: Record<string, [number, number, string]> = { akihabara: [11, 3, 'start'], asakusa: [11, 4, 'start'], daikoku: [11, 6, 'start'], kamakura: [2, 20, 'middle'], denenchofu: [-11, 8, 'end'], fujiyoshida: [12, 6, 'start'], gion: [12, -10, 'start'], dotonbori: [10, 20, 'start'], himeji: [-11, -4, 'end'], onomichi: [0, 24, 'middle'], nakasu: [14, 7, 'start'], ginzan: [12, 4, 'start'], kakunodate: [12, 4, 'start'], sapporo: [12, 4, 'start'], shirakawa: [6, -13, 'start'], kanazawa: [12, -9, 'start'], magome: [-12, 6, 'end'], matsumoto: [12, 2, 'start'], kawagoe: [-11, 0, 'end'], shibuya: [-10, 14, 'end'], kabukicho: [-10, 0, 'end'], ginza: [11, 5, 'start'], tokyotower: [10, 16, 'start'], yanaka: [11, -4, 'start'], minatomirai: [-11, 6, 'end'] };

const HUSH = new Set(['Nerima', 'Wada Tunnel', 'Lake Suwa', 'Torii Tunnel', 'Hakuba', 'Sekiyama Tunnel', 'Okachi Tunnel', 'Yokote', 'Gokayama Tunnel', 'Usui Tunnel', 'Hokuriku road', 'Niseko', 'Kobotoke Tunnel', 'Otsuki', 'Lake Ashi', 'Misaka Tunnel', 'Setagaya', 'Ueno', 'Tatsumi', 'Nihonbashi', 'Iriya', 'Meguro', 'Hakozaki Junction', 'Hodogaya Tunnel', 'Akasaka', 'Shimbashi', 'Ichinohashi Junction', 'Umeda', 'Waseda', 'Honmoku', 'Bay Bridge', 'Zushi', 'Asahina Tunnel', 'Kanda', 'Kuramae', 'Iidabashi']), LEFT = new Set(['Kobe harbour', 'Hiroshima', 'Kanmon Tunnel', 'Irohazaka, Nikko', 'Sasago Tunnel', 'Hakone', 'Setagaya', 'Yamate Tunnel', 'Hodogaya Tunnel']);
export class Chart {
  pick: string; private road: Country; private me: () => { s: number; d: number; yaw: number };
  private names = Object.keys(PLACES);
  constructor(road: Country, me: () => { s: number; d: number; yaw: number }) { this.road = road; this.me = me; this.pick = road.town?.name ?? 'shibuya'; }

  open(): void { this.pick = this.road.town?.name ?? this.road.trip?.to ?? this.pick; }
  /** the next place in this direction of the screen */
  move(dx: number, dy: number): void {
    const at = (n: string): P => put(viewOf(n), PLACES[n].at), o = at(this.pick); let best = this.pick, far = 1e9;
    for (const n of this.names) { if (n === this.pick) continue; const q = at(n), x = q[0] - o[0], y = q[1] - o[1], on = x * dx + y * dy, off = Math.abs(x * dy - y * dx); if (on < 4) continue; const d = on + off * 2.2; if (d < far) { far = d; best = n; } }
    this.pick = best;
  }
  start(): void { localStorage.setItem('cutup.place', this.pick); location.search = ''; }

  private dot(n: string, v: View): string {
    const [x, y] = put(v, PLACES[n].at), [dx, dy, side] = SIDE[n] ?? [12, 5, 'start'], on = n === this.pick;
    return `<g class="place${on ? ' on' : ''}" data-place="${n}" role="button" aria-label="${PLACES[n].title}"><circle cx="${txt(x)}" cy="${txt(y)}" r="18" class="hit"/><circle cx="${txt(x)}" cy="${txt(y)}" r="${on ? 7 : 5}"/><text x="${txt(x + dx)}" y="${txt(y + dy)}" text-anchor="${side}">${PLACES[n].title}</text></g>`;
  }
  /** where you are, in degrees */
  private spot(): P {
    const { town, trip } = this.road; if (this.road.inTown && town) return PLACES[town.name].at;
    if (!trip) return PLACES[town?.name ?? 'shibuya'].at; const p = points(trip.link); if (trip.back) p.reverse(); const t = Math.min(p.length - 1.001, Math.max(0, trip.i - 0.35)), i = Math.floor(t), u = t - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u];
  }
  private streets(): string {
    const t = this.road.inTown ? this.road.town : null; if (!t) return '';
    const [x0, y0, x1, y1] = t.map.box, S = 300 / Math.max(x1 - x0, y1 - y0), w = (x1 - x0) * S, h = (y1 - y0) * S, X = (x: number, y: number): string => `${txt((x - x0) * S)} ${txt((y1 - y) * S)}`, me = this.me(), my = me.s - TOWN, mx = me.d;
    const roads = t.map.streets.map((s) => `<path d="M${s.p.map((p) => X(p[0], p[1])).join('L')}" stroke-width="${txt(Math.max(1.6, s.w * 2 * S))}"/>`).join('');
    const out = t.gates.map((g) => { const px = (g.x - x0) * S, py = (y1 - g.y) * S, to = LINKS.filter((l) => (l.a === t.name && l.ga === g.name) || (l.b === t.name && l.gb === g.name)).map((l) => PLACES[l.a === t.name ? l.b : l.a].title); return `<g class="gate"><circle cx="${txt(px)}" cy="${txt(py)}" r="4.5"/><text x="${txt(Math.max(4, Math.min(w - 4, px)))}" y="${txt(py < h / 2 ? py - 9 : py + 17)}" text-anchor="${px < w * 0.3 ? 'start' : px > w * 0.7 ? 'end' : 'middle'}">${[...new Set(to)].join(' or ')}</text></g>`; }).join('');
    return `<figure><figcaption><b>${PLACES[t.name].title}</b><span>The streets around you, and where each way out leads</span></figcaption><svg viewBox="-6 -22 ${txt(w + 12)} ${txt(h + 44)}" aria-hidden="true"><g class="streets">${roads}</g>${out}<path class="me" transform="translate(${X(mx, my)}) rotate(${txt(me.yaw * 180 / Math.PI)})" d="M0-9L6 7L0 3.5L-6 7Z"/></svg></figure>`;
  }

  page(): string {
    const sel = PLACES[this.pick], here = this.road.inTown && this.road.town?.name === this.pick, in2 = (q: P): boolean => q[0] > 139.52 && q[0] < 139.85 && q[1] > 35.44 && q[1] < 35.78;
    const country = LINKS.filter((l) => !points(l).every(in2)).map((l) => `<path d="${line(points(l).map((q) => put(LAND, q)))}"/>`).join(''), city = LINKS.filter((l) => TOKYO.includes(l.a) || TOKYO.includes(l.b)).map((l) => `<path d="${line(points(l).map((q) => put(CITY, q)))}"/>`).join('');
    const up = (q: P): boolean => q[1] > 37.9, north = LINKS.filter((l) => FAR.includes(l.a) || FAR.includes(l.b)).map((l) => `<path d="${line(points(l).map((q) => put(NORTH, q)))}"/>`).join('');
    const sights = new Map<string, P>(); for (const l of LINKS) for (const v of l.via) sights.set(v.name, v.at); const tick = (v: View, only: (q: P) => boolean): string => [...sights].filter(([, q]) => only(q)).map(([n, q]) => { const [x, y] = put(v, q), left = LEFT.has(n); if (HUSH.has(n)) return `<g class="sight"><circle cx="${txt(x)}" cy="${txt(y)}" r="2.6"/></g>`; return `<g class="sight"><circle cx="${txt(x)}" cy="${txt(y)}" r="2.6"/><text x="${txt(x + (left ? -7 : 7))}" y="${txt(y + (n === 'Kobe harbour' ? 15 : 4))}" text-anchor="${left ? 'end' : 'start'}">${n}</text></g>`; }).join('');
    const me = this.spot(), pin = (v: View): string => { const [x, y] = put(v, me); return `<circle class="you" cx="${txt(x)}" cy="${txt(y)}" r="12"/>`; }, [tx, ty] = put(LAND, [139.72, 35.64]);
    return `<svg class="japan" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="cut"><rect x="${CITY.x}" y="${CITY.y}" width="${CITY.w}" height="${CITY.h}"/></clipPath><clipPath id="cut2"><rect x="${NORTH.x}" y="${NORTH.y}" width="${NORTH.w}" height="${NORTH.h}"/></clipPath></defs>
<path class="land" d="${landIn(LAND)}"/><g class="roads">${country}</g>${tick(LAND, (q) => !in2(q) && !up(q))}${this.names.filter((n) => viewOf(n) === LAND).map((n) => this.dot(n, LAND)).join('')}
<rect class="frame" x="${txt(tx - 19)}" y="${txt(ty - 26)}" width="38" height="56"/><path class="lead" d="M${txt(tx - 19)} ${txt(ty + 30)}L${CITY.x} ${CITY.y}M${txt(tx + 19)} ${txt(ty + 30)}L${CITY.x + CITY.w} ${CITY.y}"/><text class="big" x="${txt(tx - 26)}" y="${txt(ty - 6)}" text-anchor="end">Tokyo</text>
<g clip-path="url(#cut)"><rect class="sea" x="${CITY.x}" y="${CITY.y}" width="${CITY.w}" height="${CITY.h}"/><path class="land" d="${landIn(CITY)}"/><g class="roads">${city}</g>${tick(CITY, in2)}${this.names.filter((n) => TOKYO.includes(n)).map((n) => this.dot(n, CITY)).join('')}${in2(me) ? pin(CITY) : ''}</g><rect class="frame" x="${CITY.x}" y="${CITY.y}" width="${CITY.w}" height="${CITY.h}"/>${in2(me) || up(me) ? '' : pin(LAND)}
<g clip-path="url(#cut2)"><rect class="sea" x="${NORTH.x}" y="${NORTH.y}" width="${NORTH.w}" height="${NORTH.h}"/><path class="land" d="${landIn(NORTH)}"/><g class="roads">${north}</g>${tick(NORTH, up)}${FAR.map((n) => this.dot(n, NORTH)).join('')}${up(me) ? pin(NORTH) : ''}</g><rect class="frame" x="${NORTH.x}" y="${NORTH.y}" width="${NORTH.w}" height="${NORTH.h}"/><text class="big" x="${NORTH.x + 14}" y="${NORTH.y + 28}">The north</text></svg>
<aside><h1>Map</h1>${this.streets()}<div class="chosen"><h2>${sel.title}</h2><p>${sel.about}. ${sel.part}</p><button data-start="1" data-on>${here ? 'Start again here' : 'Start here'}<kbd>Enter</kbd></button></div></aside><button class="close" data-close="1">Back to the road <kbd>Esc</kbd></button><small class="credit">Streets © OpenStreetMap contributors. Coast: Natural Earth</small>`;
  }
}
