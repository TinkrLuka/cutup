import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, dot, exp, float, floor, fract, max, min, mix, mod, positionWorld, normalWorldGeometry, smoothstep, step, vec2, vec3, fwidth, reflect } from 'three/tsl';
import { TUBE, carLight, cover, grime, hash1, hazed, inTunnel, lampLight, lampRow, map4, night, roadNormal, roadPlace, single, type N } from './night.ts';

// The yellow tunnel: a square concrete tube under the city, lit by two endless rows of sodium lamps.

/** Enamelled wall panels: rows of plates with dirty joints, soot from the exhausts, and long smeared lamp reflections. */
export function panels(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), up: N = at.z, ws: N = max(fwidth(at.x), 0.001), wu: N = max(fwidth(up), 0.001);
    const plate: N = vec2(floor(at.x.div(1.7)), floor(up.div(0.92))), id: N = hash1(plate.x.mul(3.7).add(plate.y.mul(17.3)).add(at.y.sign().mul(5)));
    const plates: N = single(1.7).toVar(); // at speed two plates pass in four pictures: they melt, the lines along the road stay
    const seam: N = max(cover(abs(mod(at.x, 1.7).sub(0.85)).sub(0.85).abs(), 0.009, ws).mul(plates), cover(abs(mod(up, 0.92).sub(0.46)).sub(0.46).abs(), 0.008, wu));
    const w: N = map4(grime.wear, vec2(at.x.div(7), up.div(4))).toVar(), run: N = map4(grime.concrete, vec2(at.x.div(4), up.negate().div(5))).toVar();
    const calm: N = single(4).mul(0.8).add(0.2), stripe: N = mix(float(0.5), run.y, calm), cloud: N = w.y.sub(0.5).mul(single(7).mul(0.7).add(0.3)); // streaks of soot also melt at speed
    const soot: N = smoothstep(2.6, 0.5, up.add(cloud.mul(1.2))).mul(0.62).add(smoothstep(0.35, 0.9, stripe).mul(0.4)).clamp(0, 0.86);
    let c: N = vec3(0.6, 0.585, 0.53).mul(mix(float(0.92), id.mul(0.13).add(0.87).mul(step(id, 0.03).mul(-0.45).add(1)), plates));
    c = mix(c, vec3(0.05, 0.045, 0.038), soot).mul(float(1).sub(seam.mul(0.72)));
    const light: N = lampLight(at, n).add(carLight(at, n).xyz);
    // the lamp row mirrored in the plates, broken up by the soot
    const eye: N = positionWorld.sub(cameraPosition).normalize(), r: N = reflect(eye, normalWorldGeometry), high: N = float(TUBE.high).sub(up).div(r.y.max(0.02)), side: N = max(abs(r.x), abs(r.z)).mul(high);
    const row: N = exp(side.sub(9).abs().mul(-0.24)).mul(step(0, r.y)).mul(inTunnel(at.x)), edge: N = float(1).sub(abs(dot(eye, normalWorldGeometry))).pow(4).mul(0.8).add(0.05);
    return hazed(c.mul(light).add(night.tube.mul(row).mul(edge).mul(1.1).mul(float(1).sub(soot))));
  })() as N;
  return m;
}
void min; void fract;

/** One long strip along both walls that shows the single sodium lamps. data: r g b, strength. */
export function tubes(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), k: N = attribute('data', 'vec4'), on: N = lampRow(at.x, TUBE.gap, TUBE.long, fwidth(at.x));
    return hazed(mix(vec3(0.05, 0.04, 0.025), night.tube.mul(k.w).mul(night.mirrored.mul(9).add(1)), on));
  })() as N;
  return m;
}
