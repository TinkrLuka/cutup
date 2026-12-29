import * as THREE from 'three/webgpu';
import { Fn, If, attribute, clamp, float, max, mix, mx_noise_float, mx_worley_noise_vec2, smoothstep, step, texture, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { SHEET, type Marks, type Stroke } from '../damage/marks.ts';

// Paints scratches, scuffs, chips and dirt into one picture on the graphics chip. New ones are added on top of the
// old, so a hundred scratches cost no more per picture than one. Colour is stored already multiplied by its strength.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const AT_ONCE = 40, PX = 1536;

export class MarkSheet {
  readonly target: THREE.RenderTarget;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mesh: THREE.Mesh;
  private data: THREE.InstancedBufferAttribute[];
  private old = new THREE.Color();

  constructor() {
    this.target = new THREE.RenderTarget(PX, Math.round((PX * SHEET.high) / SHEET.wide), { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.target.texture.anisotropy = 8;
    const g = new THREE.InstancedBufferGeometry(), flat = new THREE.PlaneGeometry(1, 1);
    g.index = flat.index;
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, flat.getAttribute(k));
    this.data = ['mPlace', 'mLook', 'mTone', 'mClip'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(AT_ONCE * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    g.instanceCount = 0;
    const place: N = attribute('mPlace', 'vec4'), look: N = attribute('mLook', 'vec4'), clip: N = varying(attribute('mClip', 'vec4')), tone: N = varying(attribute('mTone', 'vec4')), v: N = varying(look);
    const p: N = uv(), size: N = varying(vec2(place.w, look.x));
    const q: N = vec2(p.x.sub(0.5).mul(place.w), p.y.sub(0.5).mul(look.x)), cs: N = place.z.cos(), sn: N = place.z.sin();
    const at: N = vec2(place.x.add(q.x.mul(cs)).sub(q.y.mul(sn)), place.y.add(q.x.mul(sn)).add(q.y.mul(cs))), on: N = varying(at);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    m.vertexNode = vec4(at.x.div(SHEET.wide).mul(2).sub(1), at.y.div(SHEET.high).mul(2).sub(1), 0.5, 1);
    m.outputNode = Fn(() => {
      const along: N = p.x, side: N = p.y.sub(0.5).abs().mul(2), s: N = v.w, kind: N = v.y, m1: N = vec2(p.x.mul(size.x), p.y.mul(size.y)); // metres inside the stroke
      const ends: N = smoothstep(0, 0.18, along).mul(smoothstep(1, 0.6, along)), edge: N = smoothstep(1, 0.55, side), round: N = smoothstep(1, 0.35, p.sub(0.5).length().mul(2));
      const col: N = vec3(tone.xyz).toVar(), a: N = float(0).toVar();
      If(kind.lessThan(0.5), () => { // a bundle of thin lines that start and stop
        const wob: N = mx_noise_float(vec2(m1.x.mul(2.3), s)).mul(0.006), y: N = m1.y.add(wob);
        const l: N = mx_noise_float(vec3(m1.x.mul(1.7), y.mul(190), s)), deep: N = mx_noise_float(vec3(m1.x.mul(3), y.mul(95), s.add(9)));
        a.assign(smoothstep(0.12, 0.3, l.add(deep.mul(0.35)).add(ends.mul(0.22)).sub(0.08)).mul(ends).mul(edge));
        col.assign(mix(col, vec3(0.7, 0.7, 0.72), smoothstep(0.25, 0.5, deep)));
      }).ElseIf(kind.lessThan(1.5), () => { // rubbed-on colour: streaky, thin at the rim
        const n: N = mx_noise_float(vec3(m1.x.mul(4), m1.y.mul(70), s)).mul(0.6).add(mx_noise_float(vec3(m1.x.mul(9), m1.y.mul(22), s.add(3))).mul(0.6));
        a.assign(smoothstep(-0.12, 0.5, n.add(ends.mul(edge).mul(0.55)).sub(0.28)).mul(ends).mul(edge));
      }).ElseIf(kind.lessThan(2.5), () => { // paint burst off in flakes, bare metal in the middle of the bigger ones
        const c: N = mx_worley_noise_vec2(vec3(m1.mul(62), s)), n: N = mx_noise_float(vec3(m1.mul(vec2(19, 26)), s)).add(mx_noise_float(vec3(m1.mul(80), s)).mul(0.5)), hold: N = round.mul(0.5).add(n.mul(0.62)).sub(0.43).sub(c.x.mul(0.5));
        a.assign(smoothstep(0, 0.05, hold)); col.assign(mix(col, vec3(0.62, 0.62, 0.64), smoothstep(0.12, 0.2, hold)));
      }).Else(() => { a.assign(round.mul(mx_noise_float(vec3(m1.mul(5), s)).mul(0.5).add(mx_noise_float(vec3(m1.mul(26), s)).mul(0.35)).add(0.55)).clamp(0, 1)); });
      a.mulAssign(v.z.mul(step(clip.x, on.x)).mul(step(on.x, clip.y)).mul(step(clip.z, on.y)).mul(step(on.y, clip.w)));
      return vec4(col.mul(a), a);
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }

  /** Paint what is waiting. Costs nothing when there is nothing new. */
  flush(renderer: THREE.WebGPURenderer, marks: Marks): void {
    const n = Math.min(AT_ONCE, marks.strokes.length);
    if (!n && !marks.wipe) return;
    const list = marks.strokes.splice(0, n), d = this.data.map((a) => a.array as Float32Array);
    list.forEach((k: Stroke, i) => {
      const [x, y, x0, x1, y0, y1] = SHEET.side[k.side];
      d[0].set([x + k.a, y + k.b, k.angle, k.long], i * 4); d[1].set([k.wide, k.kind, k.alpha, k.seed], i * 4); d[2].set([k.r, k.g, k.b2, 0], i * 4); d[3].set([x0, x1, y0, y1], i * 4);
    });
    for (const a of this.data) a.needsUpdate = true;
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n;
    this.mesh.visible = n > 0;
    const into = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha(); renderer.getClearColor(this.old as never);
    renderer.setRenderTarget(this.target); renderer.autoClear = false;
    if (marks.wipe) { renderer.setClearColor(0x000000, 0); renderer.clear(); marks.wipe = false; }
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(into); renderer.autoClear = auto; renderer.setClearColor(this.old, alpha);
  }
}

/** Marks at this spot of the paint: colour already multiplied, and how much of the paint they hide. */
export const marksHere = (sheet: THREE.Texture): N => Fn(() => {
  const p: N = attribute('rest', 'vec3'), px: N = p.dFdx(), py: N = p.dFdy(), n: N = px.cross(py).abs();
  const w = SHEET.wide, h = SHEET.high, s = SHEET.side;
  // seen from the side it faces most, so nothing is stretched
  const spot = (q: N, move: boolean): N => {
    const o = (i: number): N => move ? vec2(s[i][0], s[i][1]) : vec2(0);
    const sides: N = p.x.lessThan(0).select(o(0), o(1)).add(q.zy), top: N = o(2).add(q.zx), ends: N = p.z.lessThan(0).select(o(3), o(4)).add(q.xy);
    return n.y.greaterThan(n.x.max(n.z)).select(top, n.x.greaterThan(n.z).select(sides, ends)).div(vec2(w, h)).mul(vec2(1, -1)).add(move ? vec2(0, 1) : vec2(0)); // rows of a painted picture count from the top
  };
  const c: N = (texture(sheet, spot(p, true)) as N).grad(spot(px, false), spot(py, false)).toVar();
  // sharply folded metal loses its lacquer along the folds and at the rims of the panel
  const hurt: N = attribute('hurt', 'float');
  If(hurt.greaterThan(0.06), () => {
    const rim: N = smoothstep(0.75, 0.2, attribute('_ao', 'float')), f: N = mx_noise_float(p.mul(15)).add(mx_noise_float(p.mul(47)).mul(0.6)).add(rim.mul(0.35)).add(hurt.min(0.7).mul(0.5)).sub(0.62);
    const bare: N = smoothstep(0, 0.06, f).mul(float(1).sub(c.w));
    // and stiff panels crack: thin dark lines that wander across the worst folds
    const crack: N = smoothstep(0.009, 0.002, mx_noise_float(p.mul(5.2)).add(mx_noise_float(p.mul(21)).mul(0.13)).abs()).mul(smoothstep(0.32, 0.55, hurt.add(mx_noise_float(p.mul(3)).mul(0.2))));
    c.assign(vec4(c.xyz.add(mix(vec3(0.33, 0.34, 0.35), vec3(0.6), smoothstep(0.1, 0.2, f)).mul(bare)), c.w.add(bare)));
    c.assign(vec4(c.xyz.mul(float(1).sub(crack)).add(vec3(0.004).mul(crack)), max(c.w, crack)));
  });
  return vec4(c.xyz, clamp(c.w, 0, 1));
})().toVar();
