import * as THREE from 'three/webgpu';
import { float, log2, mix, renderGroup, screenUV, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import type { N } from './night.ts';

const HOLD = 0.15;

/** how far damp and nearly dry stone smear a light up and down, as a share of the picture height */
export const DAMP = 0.115, DRY = 0.22;
/** no lamp counts for more than this: a tiny lamp that is half hidden for one picture must not flash */
const BRIGHTEST = 70;

/** The scene seen in the wet road: drawn upside down from below the road, at half size, with softer and softer copies. */
export class Mirror {
  readonly target = new THREE.RenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4, storeMultisampledColorBuffer: false, storeMultisampledDepthBuffer: false });
  private cam = new THREE.PerspectiveCamera();
  private plane = new THREE.Plane(); private clip = new THREE.Vector4(); private q = new THREE.Vector4();
  private eye = new THREE.Vector3(); private look = new THREE.Vector3(); private m = new THREE.Matrix4(); private v = new THREE.Vector3(); private size = new THREE.Vector2();
  readonly high = uniform(400).setGroup(renderGroup);
  /** from a place in the world to its spot in that picture */
  readonly view = uniform(new THREE.Matrix4()).setGroup(renderGroup);
  private wide = uniform(700).setGroup(renderGroup);
  /** the same picture smeared sideways, then up and down as damp stone does, then as nearly dry stone does */
  private smears = [0, 1, 2].map(() => new THREE.RenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }));
  private quads: THREE.QuadMesh[] = [];

  constructor() {
    const smear = (from: THREE.Texture, level: number, taps: number, spread: number, step: N, most = BRIGHTEST): THREE.QuadMesh => {
      const m = new THREE.NodeMaterial(), at: N = uv();
      let sum: N = vec3(0), all = 0;
      for (let i = -taps; i <= taps; i++) { const w = Math.exp(-((i / spread) ** 2) / 2); all += w; sum = sum.add((texture(from, at.add(step.mul(i))) as N).level(float(level)).rgb.min(most).mul(w)); }
      m.fragmentNode = vec4(sum.div(all), 1); m.depthTest = m.depthWrite = false;
      return new THREE.QuadMesh(m);
    };
    const tall = 0.563, [a, b] = this.smears; // share of `rough` that is one standard deviation
    this.quads = [
      smear(this.target.texture, 3, 4, 2, vec2(this.high.mul(DAMP * tall * 0.25 / 2).div(this.wide), 0)),
      smear(a.texture, 0, 11, 5, vec2(0, DAMP * tall / 5)),
      smear(b.texture, 0, 6, 2.6, vec2(0, Math.sqrt(DRY ** 2 - DAMP ** 2) * tall / 2.6)),
    ];
  }

  draw(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, on: THREE.Vector3, up: THREE.Vector3, hide: THREE.Object3D[], scale: number): void {
    renderer.getDrawingBufferSize(this.size);
    const w = Math.max(64, Math.round(this.size.x * scale)), h = Math.max(64, Math.round(this.size.y * scale));
    if (this.target.width !== w || this.target.height !== h) { this.target.setSize(w, h); this.high.value = h; this.wide.value = w; for (const t of this.smears) t.setSize(Math.ceil(w / 8), Math.ceil(h / 8)); }
    const c = this.cam;
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.m.extractRotation(camera.matrixWorld);
    this.look.set(0, 0, -1).applyMatrix4(this.m).add(this.eye);
    const flip = (p: THREE.Vector3): THREE.Vector3 => p.addScaledVector(up, -2 * this.v.copy(p).sub(on).dot(up));
    c.up.set(0, 1, 0).applyMatrix4(this.m).reflect(up);
    c.position.copy(flip(this.eye)); c.lookAt(flip(this.look));
    c.coordinateSystem = camera.coordinateSystem;
    c.near = camera.near; c.far = camera.far;
    c.updateMatrixWorld();
    const p = c.projectionMatrix.copy(camera.projectionMatrix), e = p.elements;
    e[8] *= -1; e[12] *= -1;
    // cut away everything below the road surface
    this.plane.setFromNormalAndCoplanarPoint(up, on).applyMatrix4(c.matrixWorldInverse);
    const { clip, q } = this;
    clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(1 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? clip.z : clip.z + 1; e[14] = clip.w;
    this.view.value.multiplyMatrices(p, c.matrixWorldInverse);
    const was = hide.map((o) => o.visible);
    hide.forEach((o) => { o.visible = false; });
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(scene, c);
    this.quads.forEach((quad, i) => { renderer.setRenderTarget(this.smears[i]); quad.render(renderer); });
    renderer.setRenderTarget(target);
    hide.forEach((o, i) => { o.visible = was[i]; });
  }

  /**
   * What the surface shows. `rough` is how far a mirrored light smears up and down, as a share of the picture
   * height; sideways it smears about a quarter of that, as on real wet asphalt. `shift` bends the picture.
   */
  seen(rough: N, shift: N): N {
    const at: N = vec2(float(1).sub(screenUV.x), screenUV.y).add(shift);
    // Standing water: a few dots of the sharp picture. Damp stone: the smeared copies. Reading a very coarse copy of the
    // sharp picture instead made every lamp streak flash, brighter or darker by where the lamp fell in a coarse dot.
    const near: N = rough.min(0.04), step: N = near.div(1.6), level: N = log2(near.mul(this.high).mul(0.42).max(1));
    let sum: N = vec3(0), all: N = float(0);
    for (let i = -2; i <= 2; i++) {
      const w = Math.exp(-(i * i) / 1.6);
      // Dots far brighter than what is around them count for less, so they smear instead of sparkling.
      const c: N = (texture(this.target.texture, at.add(vec2(0, step.mul(i)))) as N).level(level).rgb;
      const k: N = float(w).div(c.r.max(c.g).max(c.b).mul(HOLD).add(1));
      sum = sum.add(c.mul(k)); all = all.add(k);
    }
    const damp: N = (texture(this.smears[1].texture, at) as N).level(float(0)).rgb, dry: N = (texture(this.smears[2].texture, at) as N).level(float(0)).rgb;
    return mix(sum.div(all), mix(damp, dry, smoothstep(DAMP, DRY, rough)), smoothstep(0.018, 0.08, rough));
  }
}
