import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A lit sign for the roof, like a taxi's, but red, with horns and a grin. Metres, standing on y = 0, wide along x.
const WIDE = 0.68, HIGH = 0.23, DEEP = 0.17, FOOT = 0.035;

/** The lit front: slanted eyes and a jagged grin, burning through red plastic. */
function face(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 768; c.height = 256; const g = c.getContext('2d')!;
  const back = g.createRadialGradient(384, 130, 20, 384, 130, 420); back.addColorStop(0, '#ff2a12'); back.addColorStop(0.55, '#d50b06'); back.addColorStop(1, '#6e0203');
  g.fillStyle = back; g.fillRect(0, 0, 768, 256);
  const shape = (pts: [number, number][]): void => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); };
  g.lineJoin = 'round'; g.strokeStyle = '#1a0000'; g.lineWidth = 12; g.fillStyle = '#ffd68a';
  for (const s of [-1, 1]) {
    const at = (x: number, y: number): [number, number] => [384 + s * x, y];
    shape([at(70, 118), at(215, 38), at(238, 84), at(160, 126)]);
    g.save(); g.fillStyle = '#1a0000'; g.beginPath(); g.ellipse(384 + s * 158, 92, 10, 26, 0, 0, 7); g.fill(); g.restore();
  }
  const top: [number, number][] = [], low: [number, number][] = [], n = 12;
  for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = 384 + t * 235, y = 158 + (1 - t * t) * 34; top.push([x, y + (i % 2 && i < n ? 22 : 0)]); low.push([x, 158 + (1 - t * t) * 78 - (i % 2 === 0 && i > 0 && i < n ? 16 : 0)]); }
  shape([...top, ...low.reverse()]);
  g.strokeStyle = '#2b0000'; g.lineWidth = 16; g.strokeRect(8, 8, 752, 240);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Both lit sides, and the narrow ends in plain red. */
function panels(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], w = WIDE / 2, l = DEEP / 2, y0 = FOOT, y1 = FOOT + HIGH, slim = 0.72;
  const quad = (p: number[][], t: number[][]): void => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); uv.push(...t[k]); } };
  const all = [[0, 0], [1, 0], [1, 1], [0, 1]], red = all.map(() => [0.5, 0.45]);
  quad([[-w, y0, l], [w, y0, l], [w, y1, l * slim], [-w, y1, l * slim]], all);
  quad([[w, y0, -l], [-w, y0, -l], [-w, y1, -l * slim], [w, y1, -l * slim]], all);
  quad([[w, y0, l], [w, y0, -l], [w, y1, -l * slim], [w, y1, l * slim]], red);
  quad([[-w, y0, -l], [-w, y0, l], [-w, y1, l * slim], [-w, y1, -l * slim]], red);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Black frame, feet and two curved horns, shaded by hand: the sign's own light catches their roots. */
function frame(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: (x: number, y: number, z: number, up: number) => number[]): void => {
    const p = g.index ? g.toNonIndexed() : g; p.deleteAttribute('uv'); const at = p.getAttribute('position'), n = p.getAttribute('normal'), c: number[] = [];
    for (let i = 0; i < at.count; i++) c.push(...colour(at.getX(i), at.getY(i), at.getZ(i), n.getY(i)));
    p.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); p.deleteAttribute('normal'); parts.push(p);
  };
  const black = (_x: number, _y: number, _z: number, up: number): number[] => { const v = 0.012 + 0.02 * Math.max(0, up); return [v * 1.5, v, v]; };
  add(new THREE.BoxGeometry(WIDE + 0.03, FOOT, DEEP + 0.05).translate(0, FOOT / 2, 0), black);
  add(new THREE.BoxGeometry(WIDE + 0.025, 0.02, DEEP * 0.72 + 0.03).translate(0, FOOT + HIGH + 0.008, 0), black);
  for (const s of [-1, 1]) for (const z of [-1, 1]) add(new THREE.BoxGeometry(0.016, HIGH, 0.016).translate(s * WIDE / 2, FOOT + HIGH / 2, z * DEEP * 0.43), black);
  const y = FOOT + HIGH + 0.01;
  for (const s of [-1, 1]) {
    // out to the side first, then up and in to a point
    const path = new THREE.CatmullRomCurve3([[0.2, 0], [0.285, 0.05], [0.33, 0.125], [0.315, 0.2], [0.265, 0.255]].map(([x, h]) => new THREE.Vector3(s * x, y + h, 0)));
    const g = new THREE.TubeGeometry(path, 14, 1, 10), p = g.getAttribute('position'), nr = g.getAttribute('normal'), mid = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 11) / 14, r = 0.052 * (1 - t) ** 0.8 + 0.002; path.getPointAt(t, mid); p.setXYZ(i, mid.x + nr.getX(i) * r, mid.y + nr.getY(i) * r, mid.z + nr.getZ(i) * r); }
    add(g, (_x, h, z, up) => { const t = (h - y) / 0.255, v = 0.1 + 0.16 * Math.max(0, up) + 0.5 * Math.max(0, 0.45 - t) + (Math.abs(z) > 0.02 ? 0.05 : 0); return [v, v * 0.05, v * 0.035]; });
  }
  return mergeGeometries(parts)!;
}

export interface Signs { lit: THREE.InstancedMesh; frame: THREE.InstancedMesh }
export function devilSigns(most: number): Signs {
  const make = (g: THREE.BufferGeometry, m: THREE.Material): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(g, m, most); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < most; i++) mesh.setColorAt(i, new THREE.Color(1, 1, 1)); mesh.frustumCulled = false; mesh.count = 0; return mesh;
  };
  return { lit: make(panels(), new THREE.MeshBasicMaterial({ map: face() })), frame: make(frame(), new THREE.MeshBasicMaterial({ vertexColors: true })) };
}
