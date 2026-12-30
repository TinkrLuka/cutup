import * as THREE from 'three/webgpu';
import { Discard, Fn, abs, attribute, cos, float, floor, fract, fwidth, mix, mod, positionLocal, sin, smoothstep, step, texture, uv, vec2, vec3 } from 'three/tsl';
import { hash1, hazed, inFront, night, type N } from './night.ts';
import { ADS, FISH, NEWS } from './shibuyaSheet.ts';
import { ads as photos, street } from './photos.ts';
import { shibuyaSigns } from './shibuyaSigns.ts';
import { RAIL, type ShibuyaStuff } from './shibuyaShape.ts';

// How Shibuya looks: three materials, shared by all visits. Its shapes are in shibuyaShape.ts, its layouts in sim/shibuyaPlan.ts.

/** Lit signs. data: brightness, seed. A u above 2 means a photographed advert. */
function signLook(sheet: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => { const k: N = attribute('data', 'vec4'), at: N = uv(), c: N = mix((texture(sheet, at) as N).rgb, mix((texture(photos, at.sub(vec2(2, 0))) as N).rgb, (texture(street, at.sub(vec2(4, 0))) as N).rgb, step(3.5, at.x)), step(1.5, at.x)); return hazed(c.mul(0.97).add(0.008).mul(k.x)); })() as N;
  return m;
}

/** Moving pictures. uv: metres from the lower left corner. data: seed, width, height, kind (0 adverts, 1 goldfish, 2 running news, 3 waves of colour). */
function screenLook(sheet: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), t: N = night.time;
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), q: N = p.div(k.yz).toVar(), seed: N = k.x, is = (n: number): N => step(abs(k.w.sub(n)), 0.5);
    // adverts: one after the other, the next one pushes in from the side
    const n = ADS.length, clock: N = t.div(6.5).add(seed.mul(31)), turn: N = floor(clock), go: N = smoothstep(0.88, 1, fract(clock)), cell = (i: N, at: N): N => {
      const j: N = mod(i.mul(5).add(floor(seed.mul(17))), n), s = ADS[0], zoom: N = at.sub(0.5).mul(sin(t.mul(0.5).add(j)).mul(0.03).add(0.95)).add(0.5).clamp(0.002, 0.998);
      return (texture(photos, vec2(float(s.u - 2).add(mod(j, 4).mul(0.25)).add(zoom.x.mul(s.w)), float(s.v).add(floor(j.div(4)).mul(0.125)).add(zoom.y.oneMinus().mul(s.h)))) as N).rgb;
    };
    const old: N = cell(turn, vec2(q.x.add(go), q.y)), next: N = cell(turn.add(1), vec2(q.x.add(go).sub(1), q.y)), ads: N = mix(old, next, step(1, q.x.add(go)));
    // goldfish in deep water
    let tank: N = mix(vec3(0.005, 0.05, 0.16), vec3(0.03, 0.38, 0.55), q.y).add(vec3(0.1, 0.3, 0.32).mul(sin(p.x.mul(1.1).add(sin(p.y.mul(0.9).add(t.mul(0.7))).mul(1.6)).add(t.mul(0.35))).mul(0.5).add(0.5).pow(6)).mul(q.y));
    for (let i = 0; i < 3; i++) {
      const long = [6.2, 4.2, 3.1][i], x: N = fract(t.mul([0.03, 0.041, 0.052][i]).add(i * 0.37).add(seed)).mul(k.y.add(long * 2)).sub(long), y: N = k.z.mul([0.45, 0.72, 0.24][i]).add(sin(t.mul(0.6).add(i * 2)).mul(0.4));
      const l: N = vec2(p.x.sub(x).div(long).add(0.5), p.y.sub(y).div(long * 0.48).add(0.5)), w: N = l.y.add(sin(l.x.mul(5).add(t.mul(4)).add(i)).mul(0.07).mul(l.x.oneMinus().max(0))), hit: N = step(0.01, l.x).mul(step(l.x, 0.99)).mul(step(0.01, w)).mul(step(w, 0.99));
      const f = FISH, c: N = texture(sheet, vec2(float(f.u).add(l.x.clamp(0.01, 0.99).mul(f.w)), float(f.v).add(w.clamp(0.01, 0.99).oneMinus().mul(f.h)))) as N;
      tank = mix(tank, c.rgb.mul(1.1), smoothstep(0.35, 0.65, c.a).mul(hit));
    }
    // running news
    const ne = NEWS, run: N = p.x.div(k.z.mul(ne.wide)).add(t.mul(0.045)), at: N = vec2(float(ne.u).add(fract(run).mul(ne.w)), float(ne.v).add(q.y.oneMinus().mul(ne.h))), gx: N = vec2(run.dFdx().mul(ne.w), q.y.dFdx().mul(-ne.h)), gy: N = vec2(run.dFdy().mul(ne.w), q.y.dFdy().mul(-ne.h));
    const news: N = (texture(sheet, at) as N).grad(gx, gy).rgb.mul(1.5);
    // slow waves
    const v: N = sin(p.x.mul(0.5).add(t.mul(0.8)).add(seed.mul(9))).add(sin(p.y.mul(0.62).sub(t.mul(0.6)))).add(sin(p.x.add(p.y).mul(0.34).add(t.mul(0.5)))), hue: N = v.mul(0.16).add(seed).add(t.mul(0.03));
    const wave: N = sin(vec3(hue, hue.add(0.33), hue.add(0.67)).mul(6.283)).mul(0.5).add(0.5).pow(1.6).mul(smoothstep(-0.2, 0.9, sin(v.mul(5))).mul(0.8).add(0.2));
    const c: N = ads.mul(is(0)).add(tank.mul(is(1))).add(news.mul(is(2))).add(wave.mul(is(3)));
    // rows of light dots, seen only from very near
    const px: N = fwidth(p.x).max(fwidth(p.y)), led: N = mix(float(1), smoothstep(0.5, 0.2, vec2(fract(p.x.div(0.05)).sub(0.5), fract(p.y.div(0.05)).sub(0.5)).length()).mul(1.7), smoothstep(0.012, 0.004, px));
    return hazed(c.mul(led).mul(1.25));
  })() as N;
  return m;
}

/** Two trains that cross on the railway, moved by the clock. data: metres to the side, track (-1 or 1), what (0 body, 1 roof), heading of the road. */
function trainLook(): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial(), k: N = attribute('data', 'vec4'), PATH = 330;
  const gone: N = mod(night.time.mul(15).add(k.y.mul(70)).add(PATH), PATH).sub(PATH / 2).mul(k.y);
  m.positionNode = positionLocal.add(vec3(cos(k.w), 0, sin(k.w)).mul(gone));
  const where: N = k.x.add(gone).toVarying();
  m.colorNode = Fn(() => {
    Discard(abs(where).greaterThan(RAIL.reach));
    const p: N = uv(), x: N = mod(p.x, 19.6), y: N = p.y, wx: N = fwidth(p.x).max(0.002), door: N = abs(mod(x, 4.9).sub(2.45)), pane: N = smoothstep(wx.negate(), wx, abs(mod(x.add(2.45), 4.9).sub(2.45)).negate().add(1.45)).mul(step(1.05, y)).mul(step(y, 2.05)).mul(step(0.5, x)).mul(step(x, 19)), glass: N = smoothstep(wx, wx.negate(), door.sub(0.42)).mul(step(0.9, y)).mul(step(y, 2.05));
    const steel: N = mix(vec3(0.2, 0.205, 0.21), vec3(0.05, 0.42, 0.16), step(0.55, y).mul(step(y, 0.85)).add(step(2.3, y).mul(step(y, 2.42)))).mul(0.55), lit: N = vec3(1, 0.93, 0.8).mul(hash1(floor(p.x.div(2.45))).mul(0.25).add(1.15));
    return hazed(mix(mix(steel, lit, pane.max(glass)), vec3(0.03), k.z).mul(step(0.2, x).mul(0.8).add(0.2)));
  })() as N;
  return m;
}

/** Made once; the two sheets are drawn once with them. */
export const shibuyaMaterials = (): Record<ShibuyaStuff, THREE.Material> => { const { signs, screens } = shibuyaSigns(); return { 'shibuya-sign': inFront(signLook(signs)), 'shibuya-screen': inFront(screenLook(screens)), 'shibuya-train': trainLook() }; };
