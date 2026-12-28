import * as THREE from 'three/webgpu';
import { float, log2, screenUV, texture, uniform, vec2, vec3 } from 'three/tsl';
import type { N } from './night.ts';

const HOLD = 0.15;

/** The scene seen in the wet road: drawn upside down from below the road, at half size, with softer and softer copies. */
export class Mirror {
  readonly target = new THREE.RenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4 });
  private cam = new THREE.PerspectiveCamera();
  private plane = new THREE.Plane(); private clip = new THREE.Vector4(); private q = new THREE.Vector4();
  private eye = new THREE.Vector3(); private look = new THREE.Vector3(); private m = new THREE.Matrix4(); private v = new THREE.Vector3(); private size = new THREE.Vector2();
  readonly high = uniform(400);

  draw(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, on: THREE.Vector3, up: THREE.Vector3, hide: THREE.Object3D[], scale: number): void {
    renderer.getDrawingBufferSize(this.size);
    const w = Math.max(64, Math.round(this.size.x * scale)), h = Math.max(64, Math.round(this.size.y * scale));
    if (this.target.width !== w || this.target.height !== h) { this.target.setSize(w, h); this.high.value = h; }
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
    const was = hide.map((o) => o.visible);
    hide.forEach((o) => { o.visible = false; });
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(scene, c);
    renderer.setRenderTarget(target);
    hide.forEach((o, i) => { o.visible = was[i]; });
  }

  /**
   * What the surface shows. `rough` is how far a mirrored light smears up and down, as a share of the picture
   * height; sideways it smears about a quarter of that, as on real wet asphalt. `shift` bends the picture.
   */
  seen(rough: N, shift: N): N {
    const uv: N = vec2(float(1).sub(screenUV.x), screenUV.y).add(shift);
    const step: N = rough.div(3.2), level: N = log2(rough.mul(this.high).mul(0.42).max(1));
    let sum: N = vec3(0), all: N = float(0);
    for (let i = -4; i <= 4; i++) {
      const w = Math.exp(-(i * i) / 6.5);
      // A lamp smaller than one dot of this picture comes and goes from frame to frame. Dots far brighter
      // than what is around them count for less, so they smear into the streak instead of sparkling.
      const c: N = (texture(this.target.texture, uv.add(vec2(0, step.mul(i)))) as N).level(level).rgb;
      const k: N = float(w).div(c.r.max(c.g).max(c.b).mul(HOLD).add(1));
      sum = sum.add(c.mul(k)); all = all.add(k);
    }
    return sum.div(all);
  }
}
