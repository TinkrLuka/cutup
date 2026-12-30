import * as THREE from 'three/webgpu';
import { color, float, mix, positionLocal, smoothstep } from 'three/tsl';

/** Dark room around the car on the highway map, where the road itself is too plain. Hidden while driving. */
export function studio(): THREE.Group {
  const room = new THREE.Group(), R = 34;
  const wall = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  // a soft light band behind the car, black above
  const h = positionLocal.y.div(R);
  wall.colorNode = mix(color(0x34383f), color(0x08090a), smoothstep(0.0, 0.32, h)) as unknown as THREE.Node<'color'>;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2 + 0.05), wall);
  dome.renderOrder = -10;
  const ground = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0, fog: false });
  const far = smoothstep(2.5, 26, positionLocal.xy.length());
  // polished concrete: a little lighter around the car, meets the wall in the same grey
  ground.colorNode = mix(color(0x2a2c30), color(0x0b0c0d), far) as unknown as THREE.Node<'color'>;
  ground.roughnessNode = mix(float(0.42), float(0.9), far);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 48), ground);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  room.add(dome, floor); room.visible = false;
  return room;
}
