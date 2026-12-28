import * as THREE from 'three/webgpu';
import { Sound } from './audio/sound.ts';
import { Hud } from './hud.ts';
import { Input } from './input.ts';
import { Panel } from './panel.ts';
import { buildCar } from './render/carMesh.ts';
import { lightScene } from './render/look.ts';
import { Quality } from './render/quality.ts';
import { Rig } from './render/rig.ts';
import { RoadMesh } from './render/roadMesh.ts';
import { Skids } from './render/skids.ts';
import { TrafficMesh } from './render/trafficMesh.ts';
import { Settings } from './settings.ts';
import { Car, STEP, type Pose } from './sim/car.ts';
import { SPECS, type PresetId } from './sim/params.ts';
import { Road } from './sim/road.ts';
import { Traffic } from './sim/traffic.ts';

const query = new URLSearchParams(location.search);
const MPH = 2.236936;

async function boot(): Promise<void> {
  const settings = new Settings();
  let preset: PresetId = 'grip';

  // ---- simulation
  const road = new Road(Number(query.get('seed')) || 7);
  const car = new Car(SPECS[preset], settings.tunes[preset]);
  const traffic = new Traffic();
  traffic.density = settings.density;
  car.place(road, 60, 0, 0);

  // ---- drawing
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: query.has('webgl'), powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  const quality = new Quality(renderer);
  if (query.has('scale')) { quality.auto = false; quality.scale = Number(query.get('scale')); renderer.setPixelRatio(quality.scale); }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.12, 2600);
  const sun = lightScene(scene);
  const roadMesh = new RoadMesh(road);
  const model = buildCar();
  const trafficMesh = new TrafficMesh();
  const skids = new Skids();
  scene.add(roadMesh.group, model.root, trafficMesh.group, skids.mesh);
  const rig = new Rig();

  const resize = (): void => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  // ---- controls, sound, screen text
  const input = new Input();
  const sound = new Sound();
  const hud = new Hud();
  const applyTune = (): void => { car.setSpec(SPECS[preset], settings.tunes[preset]); traffic.density = settings.density; showState(); };
  const panel = new Panel(settings, preset, applyTune);

  const reset = (): void => {
    car.place(road, car.pose.s, 0, car.pose.s < 80 ? 0 : 20);
    traffic.clearNear(car.pose.s);
    skids.clear();
    rig.snap();
  };
  const changeDensity = (by: number): void => {
    settings.density = Math.round(Math.min(1, Math.max(0.1, settings.density + by)) * 20) / 20;
    traffic.density = settings.density;
    settings.save();
    panel.refresh();
    hud.toast(`Traffic ${Math.round(settings.density * 100)}%${traffic.enabled ? '' : ' (press T to turn on)'}`);
  };
  const showState = (): void => {
    hud.setLive('car', SPECS[preset].name);
    hud.setLive('camera', rig.mode === 'chase' ? 'Chase' : 'Hood');
    hud.setLive('traffic', traffic.enabled ? `On, ${Math.round(settings.density * 100)}%` : 'Off');
    hud.setLive('sound', sound.muted ? 'Off' : 'On');
  };
  const act = (code: string): void => {
    switch (code) {
      case 'KeyC': rig.mode = rig.mode === 'chase' ? 'hood' : 'chase'; rig.snap(); hud.toast(rig.mode === 'chase' ? 'Chase camera' : 'Hood camera'); break;
      case 'KeyR': reset(); break;
      case 'KeyT': traffic.setEnabled(!traffic.enabled, car); hud.toast(traffic.enabled ? 'Traffic on' : 'Traffic off'); break;
      case 'KeyQ': preset = preset === 'grip' ? 'drift' : 'grip'; applyTune(); panel.show(preset); hud.toast(`${SPECS[preset].name} car`); break;
      case 'KeyP': panel.toggle(); break;
      case 'KeyM': sound.muted = !sound.muted; hud.toast(sound.muted ? 'Sound off' : 'Sound on'); break;
      case 'KeyH': hud.toggleHelp(); break;
      case 'BracketLeft': changeDensity(-0.1); break;
      case 'BracketRight': changeDensity(0.1); break;
    }
    showState();
  };
  input.onAction = act;
  input.onFirst = () => { void sound.start(); };

  // ---- one frame
  const view: Pose = { x: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, steer: 0, s: 0, d: 0, spin: new Float64Array(4) };
  let ox = car.pose.x, oz = car.pose.z; // render origin, in 64-bit world metres
  let originShifts = 0;
  let clock = 0, owed = 0, last = 0;
  const times = new Float32Array(180); // last 3 seconds or so of frame times
  let at = 0, sincePerf = 0;
  const probe = query.has('test') ? { on: false, n: 0, dt: new Float32Array(20000), cpu: new Float32Array(20000), gpu: new Float32Array(20000), g: 0 } : null;
  if (probe) quality.onSample = (ms) => { if (probe.on && probe.g < 20000) probe.gpu[probe.g++] = ms; };

  const events = (now: number): void => {
    for (let i = 0; i < traffic.passCount; i++) {
      const p = traffic.passes[i];
      const close = Math.max(0, 1 - p.gap / 5);
      const power = Math.min(1, p.closing / 45);
      sound.play('whoosh', (p.near ? 0.45 + 0.55 * power : 0.4 * power) * (0.3 + 0.7 * close), p.side);
      if (p.near) {
        rig.nudge(p.side, (0.45 + 0.55 * power) * (1.15 - 0.5 * p.gap));
        input.feel(0.5 * power + 0.2, 0.15, now, true);
      }
    }
    for (let i = 0; i < traffic.honkCount; i++) {
      const h = traffic.honks[i];
      sound.play('horn', h.loud, h.side, h.tone, h.length);
    }
    if (car.hit > 0) {
      const a = Math.min(1, car.hit / 16);
      sound.play('hit', 0.25 + 0.75 * a);
      rig.hit(0.25 + a, car.hitSide);
      input.feel(a, 0.35 + a, now, true);
    }
  };

  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const draw = (dt: number): void => {
    const t = owed / STEP;
    const a = car.prev, b = car.pose;
    view.x = mix(a.x, b.x, t); view.z = mix(a.z, b.z, t); view.yaw = mix(a.yaw, b.yaw, t);
    view.pitch = mix(a.pitch, b.pitch, t); view.roll = mix(a.roll, b.roll, t); view.heave = mix(a.heave, b.heave, t);
    view.steer = mix(a.steer, b.steer, t); view.s = mix(a.s, b.s, t); view.d = mix(a.d, b.d, t);
    for (let i = 0; i < 4; i++) view.spin[i] = mix(a.spin[i], b.spin[i], t);

    // Keep numbers sent to the graphics card small, however far the run goes.
    if (Math.abs(view.x - ox) > 700 || Math.abs(view.z - oz) > 700) {
      skids.shift(view.x - ox, view.z - oz);
      ox = view.x; oz = view.z;
      originShifts++;
    }
    const x = view.x - ox, z = view.z - oz;
    roadMesh.update(view.s, ox, oz);
    roadMesh.followGround(x, z);
    trafficMesh.update(traffic, road, t, ox, oz, clock);
    skids.flush();

    model.root.position.set(x, 0, z);
    model.root.rotation.y = -view.yaw;
    model.body.position.y = view.heave;
    model.body.rotation.x = view.pitch;
    model.body.rotation.z = view.roll;
    model.cabin.visible = rig.mode === 'chase';
    for (let i = 0; i < 4; i++) {
      model.wheels[i].rotation.y = i < 2 ? -view.steer : 0;
      model.spinners[i].rotation.x = -(view.spin[i] % (Math.PI * 2));
    }
    model.brakeLamp.emissiveIntensity = car.brake > 0.05 && car.gear > 0 ? 2.6 : 0.25;

    rig.update(camera, view, car, settings.camera, x, z, dt);

    // Sun follows the car in whole shadow pixels, so shadow edges do not crawl.
    const texel = 68 / 2048;
    const wx = Math.round((view.x + Math.sin(view.yaw) * 12) / texel) * texel - ox;
    const wz = Math.round((view.z - Math.cos(view.yaw) * 12) / texel) * texel - oz;
    sun.target.position.set(wx, 0, wz);
    sun.position.set(wx + 34, 62, wz + 26);
    renderer.render(scene, camera);
  };

  const frame = (now: number): void => {
    const began = performance.now();
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    times[at = (at + 1) % times.length] = raw * 1000;
    quality.begin(raw);

    input.poll();
    owed += dt;
    clock += dt;
    let ran = false;
    while (owed >= STEP) {
      owed -= STEP;
      ran = true;
      road.ensure(car.pose.s + 2400);
      car.step(input.controls, road);
      traffic.step(road, car);
      skids.record(car, ox, oz);
      events(now);
    }
    if (ran) input.consumed();

    sound.update(car, preset, settings.camera.volume, dt);
    const slip = Math.max(car.wheelSlip[2], car.wheelSlip[3]);
    input.feel(Math.min(0.5, Math.max(0, slip - 1.1) * 0.25) + car.scrape * 0.4, car.scrape * 0.3, now);
    hud.update(car.speed * MPH, car.gear, car.rpm / car.spec.redline, car.rpm > car.spec.redline * 0.94, dt);
    sincePerf += dt;
    if (sincePerf > 0.25) {
      sincePerf = 0;
      let sum = 0, worst = 0;
      for (let i = 0; i < times.length; i++) { sum += times[i]; if (times[i] > worst) worst = times[i]; }
      hud.performance((1000 * times.length) / Math.max(1, sum), worst);
    }
    draw(dt);
    quality.end(began);
    if (probe?.on && probe.n < 20000) { probe.dt[probe.n] = raw * 1000; probe.cpu[probe.n++] = performance.now() - began; }
  };

  // ---- warm up: build every road piece and draw every kind of object once, before driving
  roadMesh.update(car.pose.s, ox, oz, 99);
  traffic.setEnabled(true, car);
  await renderer.compileAsync(scene, camera);
  for (const mode of ['chase', 'hood'] as const) { rig.mode = mode; rig.snap(); draw(1 / 60); await new Promise(requestAnimationFrame); }
  rig.mode = 'chase';
  rig.snap();
  traffic.setEnabled(true, car); // the road starts with traffic; T turns it off
  showState();
  times.fill(16.7);

  document.addEventListener('visibilitychange', () => {
    last = 0;
    input.clear();
    sound.setPaused(document.hidden);
  });
  renderer.setAnimationLoop(frame);

  if (probe) {
    Object.assign(window, { cutup: { car, traffic, road, rig, quality, probe, settings, sound, act, renderer, camera, origin: () => ({ ox, oz, originShifts }), backend: (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2' } });
  }
}

boot().catch((e) => {
  console.error(e);
  const p = document.createElement('p');
  p.textContent = 'This browser could not start the 3D view. Try desktop Chrome.';
  p.style.cssText = 'position:fixed;inset:45% 0 auto;text-align:center;font-size:18px';
  document.body.append(p);
});
