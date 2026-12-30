import * as THREE from 'three/webgpu';
import { DamageModel } from '../damage/damage.ts';
import type { Marks } from '../damage/marks.ts';
import type { CarGlass } from './rx7Glass.ts';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const smooth = (v: number, a: number, b: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Turn a side view (forward, up) into a solid of the given half width. */
function solid(shape: THREE.Shape, half: number, bevel: number, edge: number, bend: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: (half - bevel) * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 14, steps: 1,
  });
  g.translate(0, 0, -(half - bevel));
  g.rotateY(Math.PI / 2); // side view x (forward) becomes -z
  g.deleteAttribute('uv');
  // Cut big flat sides into small pieces first, so bending them shades smoothly.
  const fine = new TessellateModifier(edge, 7).modify(g);
  const p = fine.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); }
  const out = toCreasedNormals(fine, 0.6);
  out.computeBoundingSphere();
  return out;
}

export interface CarModel {
  root: THREE.Group;
  body: THREE.Group;
  /** hidden in the hood camera */
  cabin: { visible: boolean };
  wheels: THREE.Group[];
  spinners: THREE.Group[];
  /** pictures that first show in a crash: sent to the graphics chip while loading */
  later?: THREE.Texture[];
  /** draw every small piece by itself, for warming up */
  apart?: (on: boolean) => void;
  /** hang down when the car is in the air */
  struts?: THREE.Group[];
  /** wheel i turns this many radians per 60th of a second: spokes blur when fast */
  turnWheel?: (i: number, perFrame: number) => void;
  brakeLamp: THREE.MeshStandardMaterial;
  /** how bright the brake lamp is, off and on */
  brakeGlow: [number, number];
  damage: DamageModel;
  /** scratches on the paint, and the painter that adds the new ones */
  marks?: Marks; sheet?: THREE.RenderTarget; paintMarks?: (renderer: THREE.WebGPURenderer) => void;
  /** a rim near this touch gets scraped */
  scuff?: (h: { x: number; z: number; dx: number; dz: number }, much: number) => void;
  /** dark patch on the road under the car, hidden while it flies */
  contact?: THREE.Object3D;
  /** how its own windows break, and the cubes they leave */
  glass?: CarGlass;
  /** reflected sky brightness, 1 = normal */
  sky?: (k: number) => void;
}

const WHEEL_R = 0.345;

/** One plain, unbranded gray car, used for both presets. */
export function buildCar(): CarModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const paint = new THREE.MeshStandardMaterial({ color: 0x8a8e93, roughness: 0.36, metalness: 0.35, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.62 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0d1013, roughness: 0.1, metalness: 0.5 });

  const axleF = 1.4, axleR = -1.42, arch = 0.415;
  const lower = new THREE.Shape();
  lower.moveTo(-2.18, 0.3);
  lower.lineTo(axleR - arch, 0.24);
  lower.absarc(axleR, WHEEL_R, arch, Math.PI * 1.08, -Math.PI * 0.08, true);
  lower.lineTo(axleF - arch, 0.2);
  lower.absarc(axleF, WHEEL_R, arch, Math.PI * 1.08, -Math.PI * 0.08, true);
  lower.lineTo(2.2, 0.22);
  lower.quadraticCurveTo(2.34, 0.3, 2.32, 0.52);
  lower.quadraticCurveTo(2.28, 0.72, 2.04, 0.77);
  lower.quadraticCurveTo(1.5, 0.87, 0.92, 0.94);
  lower.lineTo(-1.7, 1.0);
  lower.quadraticCurveTo(-2.2, 1.0, -2.27, 0.86);
  lower.quadraticCurveTo(-2.33, 0.55, -2.18, 0.3);
  const shell = new THREE.Mesh(solid(lower, 0.95, 0.075, 0.2, (p) => {
    const f = -p.z;
    p.x *= 1 - 0.13 * smooth(f, 1.75, 2.4) - 0.08 * smooth(-f, 1.75, 2.4); // ends narrower than the middle
    p.x *= 1 - 0.055 * smooth(p.y, 0.62, 1.0); // shoulders lean in
    p.x *= 1 - 0.03 * smooth(0.42, 0.2, p.y);
  }), paint);

  const house = new THREE.Shape();
  house.moveTo(1.02, 0.9);
  house.quadraticCurveTo(0.5, 1.26, 0.12, 1.37);
  house.quadraticCurveTo(-0.5, 1.45, -1.3, 1.39);
  house.quadraticCurveTo(-1.72, 1.35, -1.86, 1.27);
  house.lineTo(-2.14, 0.96);
  house.lineTo(1.02, 0.9);
  const lean = (p: THREE.Vector3): void => { p.x *= 1 - 0.23 * smooth(p.y, 0.92, 1.5); };
  const cabin = new THREE.Group();
  const windows = new THREE.Mesh(solid(house, 0.85, 0.05, 0.28, lean), glass);
  const roofShape = new THREE.Shape();
  roofShape.moveTo(0.2, 1.355);
  roofShape.quadraticCurveTo(-0.5, 1.475, -1.3, 1.41);
  roofShape.quadraticCurveTo(-1.76, 1.37, -1.95, 1.27);
  roofShape.lineTo(-1.86, 1.25);
  roofShape.quadraticCurveTo(-1.7, 1.31, -1.3, 1.35);
  roofShape.quadraticCurveTo(-0.5, 1.41, 0.16, 1.32);
  roofShape.closePath();
  const roof = new THREE.Mesh(solid(roofShape, 0.845, 0.012, 0.34, lean), paint);
  cabin.add(windows, roof);
  // rear pillars break up the glass so it reads as a wagon
  for (const side of [-1, 1]) {
    for (const [f, w, tilt] of [[-0.36, 0.09, 0.05], [-1.3, 0.13, 0.35]]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, w), paint);
      pillar.position.set(side * 0.785, 1.14, -f);
      pillar.rotation.set(-tilt, 0, side * 0.3);
      cabin.add(pillar);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.1), paint);
    mirror.position.set(side * 0.99, 1.0, -0.72);
    mirror.name = 'mirror';
    cabin.add(mirror);
  }
  shell.name = 'body';
  windows.name = 'glass';
  // seats and dash, seen once the glass is gone
  for (const [w, h, l, x, y, z] of [[0.46, 0.62, 0.16, -0.38, 0.98, 0.1], [0.46, 0.62, 0.16, 0.38, 0.98, 0.1], [1.25, 0.5, 0.16, 0, 0.95, 1.0], [1.4, 0.16, 0.3, 0, 0.93, -0.62]]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), dark);
    seat.position.set(x, y, z);
    body.add(seat);
  }
  body.add(shell, cabin);

  // inner floor hides daylight through the wheel arches
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.5, 4.1), dark);
  floor.position.set(0, 0.5, 0);
  body.add(floor);
  const lampFront = new THREE.MeshStandardMaterial({ color: 0xe8ecef, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3 });
  const brakeLamp = new THREE.MeshStandardMaterial({ color: 0x5a0c0a, emissive: 0xff1a10, emissiveIntensity: 0.25, roughness: 0.4 });
  for (const side of [-1, 1]) {
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.16), lampFront);
    front.position.set(side * 0.58, 0.665, -2.2);
    front.rotation.y = side * -0.2;
    const rear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), brakeLamp);
    rear.position.set(side * 0.54, 0.8, 2.255);
    body.add(front, rear);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.08), dark);
  mouth.position.set(0, 0.42, -2.3);
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.08), dark);
  under.position.set(0, 0.4, 2.24);
  body.add(mouth, under);

  // wheels
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9da1a6, roughness: 0.35, metalness: 0.6 });
  const tire = new THREE.LatheGeometry([
    [0.235, -0.12], [0.325, -0.125], [WHEEL_R, -0.095], [WHEEL_R, 0.095], [0.325, 0.125], [0.235, 0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateZ(Math.PI / 2);
  const barrel = new THREE.CylinderGeometry(0.24, 0.24, 0.2, 32, 1, true).rotateZ(Math.PI / 2);
  const back = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 28).rotateZ(Math.PI / 2);
  const lip = new THREE.TorusGeometry(0.236, 0.012, 8, 36).rotateY(Math.PI / 2);
  const spoke = new THREE.BoxGeometry(0.03, 0.23, 0.05).translate(0, 0.118, 0);
  const inner = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.7, side: THREE.DoubleSide });
  const wheels: THREE.Group[] = [];
  const spinners: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const side = i & 1 ? 1 : -1;
    const wheel = new THREE.Group();
    const spinner = new THREE.Group();
    spinner.add(new THREE.Mesh(tire, rubber), new THREE.Mesh(barrel, inner), new THREE.Mesh(back, inner));
    const ring = new THREE.Mesh(lip, metal);
    ring.position.x = side * 0.115;
    spinner.add(ring);
    for (let k = 0; k < 5; k++) {
      const s = new THREE.Mesh(spoke, metal);
      s.position.x = side * 0.1;
      s.rotation.x = (k / 5) * Math.PI * 2;
      spinner.add(s);
    }
    wheel.add(spinner);
    wheel.position.set(side * 0.795, WHEEL_R, i < 2 ? -axleF : -axleR);
    root.add(wheel);
    wheels.push(wheel);
    spinners.push(spinner);
  }
  root.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  const damage = new DamageModel(root, { wheels, maxEdge: 0 });
  return { root, body, cabin, wheels, spinners, brakeLamp, brakeGlow: [0.25, 2.6], damage };
}

