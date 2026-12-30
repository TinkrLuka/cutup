// The plain numbers of one mesh, as they come out of the web worker.

export interface Raw {
  /** which material it wears */
  stuff: string;
  /** when it is drawn */
  order: number;
  attrs: Record<string, { a: Float32Array; n: number }>;
  index: Uint32Array;
  /** middle and reach, to leave it out when it is behind you */
  ball: [number, number, number, number];
  /** glows and trees: how many */
  many?: number;
  /** all numbers of a corner next to each other, see knit; `attrs` then only tells what there is */
  one?: Float32Array;
}

/** In which order the numbers of a corner lie when they are knit together. */
export const strands = (attrs: Record<string, unknown>): string[] => Object.keys(attrs).sort();

/** Everything about a corner side by side in one list: the graphics chip then takes one list for a mesh instead of six, and the processor hands over one. */
export function knit(r: Raw): Float32Array {
  if (r.one) return r.one; const keys = strands(r.attrs), wide = keys.reduce((s, k) => s + r.attrs[k].n, 0), many = r.attrs.position.a.length / 3, out = new Float32Array(many * wide); let from = 0;
  for (const k of keys) { const { a, n } = r.attrs[k]; for (let i = 0, p = 0, q = from; i < many; i++, q += wide) for (let c = 0; c < n; c++) out[q + c] = a[p++]; from += n; }
  return out;
}
/** knit, and the loose lists thrown away */
export function knitted(r: Raw): Raw { if (r.many !== undefined || r.one) return r; const one = knit(r); return { ...r, one, attrs: Object.fromEntries(Object.entries(r.attrs).map(([k, { n }]) => [k, { a: new Float32Array(0), n }])) }; }

const around = (p: ArrayLike<number>): Raw['ball'] => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), far = Math.hypot(hi[0] - mid[0], hi[1] - mid[1], hi[2] - mid[2]);
  return [mid[0], mid[1], mid[2], far];
};

export function raw(stuff: string, order: number, index: number[], attrs: Record<string, [ArrayLike<number>, number]>): Raw {
  const out: Raw = { stuff, order, attrs: {}, index: new Uint32Array(index), ball: around(attrs.position[0]) };
  for (const k in attrs) out.attrs[k] = { a: new Float32Array(attrs[k][0]), n: attrs[k][1] };
  return out;
}

/** Cut a big mesh into pieces of at most `most` corners, in the order it was built: each is quick to hand over, and pieces out of sight are not drawn. */
export function split(r: Raw, most = 32000): Raw[] {
  if (r.many !== undefined || r.attrs.position.a.length / 3 <= most) return [r];
  const out: Raw[] = [], { index } = r;
  for (let from = 0; from < index.length;) {
    let lo = Infinity, hi = -1, to = from;
    for (; to < index.length; to += 3) {
      const a = Math.min(lo, index[to], index[to + 1], index[to + 2]), b = Math.max(hi, index[to], index[to + 1], index[to + 2]);
      if (b - a >= most && to > from) break;
      lo = a; hi = b;
    }
    const part: Raw = { stuff: r.stuff, order: r.order, attrs: {}, index: index.slice(from, to).map((i) => i - lo), ball: [0, 0, 0, 0] };
    for (const k in r.attrs) { const { a, n } = r.attrs[k]; part.attrs[k] = { a: a.slice(lo * n, (hi + 1) * n), n }; }
    part.ball = around(part.attrs.position.a); out.push(part); from = to;
  }
  return out;
}

/** Several meshes of the same material as one. */
export function join(all: Raw[]): Raw {
  const index: number[] = [], attrs: Record<string, [number[], number]> = {}; let from = 0;
  for (const r of all) {
    for (const i of r.index) index.push(i + from);
    for (const k in r.attrs) { const to = (attrs[k] ??= [[], r.attrs[k].n])[0]; for (const v of r.attrs[k].a) to.push(v); }
    from += r.attrs.position.a.length / 3;
  }
  return raw(all[0].stuff, all[0].order, index, attrs);
}
