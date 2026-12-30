import { paint } from './render/rx7Paint.ts';
import { Flame } from './render/flame.ts';
import * as THREE from 'three/webgpu';
import { Sound } from './audio/sound.ts';
import { BUDGET, PHONE } from './device.ts';
import { Touch } from './touch.ts';
import { Hud } from './hud.ts';
import { Input } from './input.ts';
import { Panel } from './panel.ts';
import { Bank } from './garage/bank.ts';
import { Earner } from './garage/earn.ts';
import { Garage } from './garage/garage.ts';
import { studio } from './garage/studio.ts';
import { wardrobe } from './render/rx7Paint.ts';
import { buildCar, type CarModel } from './render/carMesh.ts';
import { lightScene } from './render/look.ts';
import { Quality } from './render/quality.ts';
import { Rig } from './render/rig.ts';
import { fetchSoon, loadRx7 } from './render/rx7.ts';
import { RoadMesh } from './render/roadMesh.ts';
import { Skids } from './render/skids.ts';
import { TrafficMesh } from './render/trafficMesh.ts';
import { Settings } from './settings.ts';
import { CONCRETE } from './damage/marks.ts';
import { hills } from './render/hills.ts';
import { setCrackedGlass } from './damage/damage.ts';
import { Beacon } from './render/beacon.ts';
import { COP } from './render/copCar.ts';
import type { Wearing } from './garage/looks.ts';
import { RAIN_WORDS, Shower } from './render/shower.ts';
import { Effects, crackedGlassMaterial } from './render/effects.ts';
import { GONE, JAMMED, STEP, type Pose } from './sim/car.ts';
import { K, K_START } from './sim/knobs.ts';
import { daylight, live, street } from './render/rx7Coat.ts';
import { SPECS, type PresetId } from './sim/params.ts';
import { Road, useLanes } from './sim/road.ts';
import { Route } from './sim/route.ts';
import { Endless } from './sim/endless.ts';
import { Chart } from './map/chart.ts';
import { PLACES } from './sim/japan.ts';
import { Country, TOWN } from './sim/country.ts';
import { Tokyo } from './world/tokyo.ts';
import { night } from './world/night.ts';
import { Sim } from './sim/sim.ts';

const query = new URLSearchParams(location.search);
const MPH = 2.236936;

/** What is happening while the first picture is not there yet. */
const load = document.getElementById('load') as HTMLElement;
const loadText = document.getElementById('load-text') as HTMLElement;
const progress = (text: string, part: number): void => { loadText.textContent = text; load.style.setProperty('--part', part.toFixed(2)); };
const breathe = (): Promise<void> => new Promise((r) => setTimeout(r, 0)); // lets the text appear

/** Waits for something, but never for good: a covered window draws no pictures and a busy sound system may not answer, and loading must go on. */
const atMost = (ms: number, what: Promise<unknown> | undefined): Promise<unknown> => Promise.race([what, new Promise((r) => setTimeout(r, ms))]);
const picture = (): Promise<unknown> => atMost(120, new Promise(requestAnimationFrame));

async function boot(): Promise<void> {
  document.body.classList.toggle('phone', PHONE);
  document.body.classList.toggle('framed', self !== top); // the page around it puts a button in the bottom right corner
  progress('Starting the crash physics', 0.03);
  await breathe();
  const settings = new Settings(query.has('tune'));
  // which of your cars you sit in
  type CarId = 'rx7' | 'cop';
  const CAR_WORDS: Record<CarId, string> = { rx7: 'RX-7', cop: 'Police RX-7' };
  let driving: CarId = (query.get('car') ?? localStorage.getItem('cutup.car')) === 'cop' ? 'cop' : 'rx7';
  let preset: PresetId = driving === 'cop' ? 'cop' : 'grip';
  fetchSoon(driving === 'cop' ? COP : null);

  // ---- simulation
  const map = query.get('map') ?? localStorage.getItem('cutup.map') ?? (PHONE || query.has('test') ? 'highway' : 'tokyo'), seed0 = Number(query.get('seed')) || (query.has('test') ? 3 : 1 + Math.floor(Math.random() * 1e9)), land = map === 'tokyo' && !query.has('part') ? new Country(seed0, query.get('town') ?? localStorage.getItem('cutup.place') ?? undefined) : null, route = land ?? (map === 'tokyo' ? new Endless(Number(query.get('seed')) || (query.has('test') ? 3 : 1 + Math.floor(Math.random() * 1e9)), query.get('part') ?? undefined) : map === 'loop' ? new Route() : null);
  if (route) useLanes(3, 3.4, 1.1);
  const road = route ?? new Road(Number(query.get('seed')) || 7);
  const sim = await Sim.create(road, SPECS[preset], settings.tunes[preset]);
  const { car, traffic, crash } = sim;
  sim.damage = settings.damage; sim.forgive = settings.forgive;
  traffic.density = land ? Math.min(1, land.full) : settings.density;
  traffic.limit = BUDGET.traffic; traffic.reach = BUDGET.trafficReach;
  if (land) { const [x, y, a] = query.get('spot')?.split(',').map(Number) ?? PLACES[land.town!.name].spot, q = land.lane(TOWN + y, x, a * Math.PI / 180 + land.town!.psi); car.place(road, q.s, q.d, 0, q.yaw); } else car.place(road, Number(query.get('at')) || (route ? 12 : 60), 0, 0);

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
  const flat = new THREE.Group(); // everything that drives lives on a flat road; a hilly map tilts this group
  scene.add(flat);
  const tokyo = route ? new Tokyo(route, scene) : null; tokyo?.begin(renderer);
  const sun = tokyo ? new THREE.DirectionalLight(0, 0) : lightScene(scene);
  const roadMesh = tokyo ? null : new RoadMesh(road);
  if (tokyo) { live.cube = tokyo.cube.texture; daylight.value = 0.1; scene.add(new THREE.HemisphereLight(0x8c93a8, 0x4a3a2c, 0.12)); }
  setCrackedGlass(crackedGlassMaterial());
  /** One of your cars, ready to drive: the model and what hangs on it. */
  interface Ride { model: CarModel; tails: THREE.Sprite[]; tailParts: (CarModel['damage']['parts'][number] | undefined)[]; tailAt: THREE.Vector4; dress: (w: Readonly<Wearing>) => void; flame: Flame; beacon: Beacon | null }
  const rides: Partial<Record<CarId, Ride>> = {};
  /** The plain car only steps in if a file cannot be loaded. */
  const build = async (id: CarId, told: (part: number) => void): Promise<Ride> => {
    const model: CarModel = await loadRx7(tokyo ? tokyo.lights : sun, told, id === 'cop' ? COP : null).catch((e) => { console.error('The car could not load, using the plain one.', e); return buildCar(); });
    if (tokyo) model.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !m.transparent) o.renderOrder = -7; });
    const tails: THREE.Sprite[] = [], tailAt = new THREE.Vector4();
    if (tokyo) {
      model.brakeLamp.emissive.setRGB(1, 0.12, 0.05); model.brakeGlow[1] = 60;
      // where the tail lamps sit, for the red they throw on the bumper and into the wet air
      const b = new THREE.Box3(), one = new THREE.Box3(); model.root.updateMatrixWorld(true);
      model.root.traverse((o) => { if (o instanceof THREE.Mesh && o.material === model.brakeLamp) { one.setFromObject(o); if (one.min.x > 0) b.union(one); } });
      if (!b.isEmpty()) {
        const at = b.getCenter(new THREE.Vector3()); tailAt.set(at.x, at.y, b.max.z, 0.022);
        for (const k of [-1, 1]) { const s = tokyo.flare([1, 0.06, 0.03]); s.position.set(k * at.x, at.y, b.max.z + 0.12); s.scale.setScalar(0.75); model.body.add(s); tails.push(s); }
      }
      // what you can make out of your own car in a wet road: body, tires, rims, tail lamps. Seats, dials, badges, brakes and headlamp bowls
      // stay out of that picture: without them it is the same to the last dot, and each costs script time in every frame
      model.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && !/^(orange|white|black|hoodblack|gloss|plastic|underside|rubber|tire|chrome|red|tail|flash|lens_red|wheel|plate|glass_rear)/.test(m.name)) tokyo.mirrorLess.push(o); });
    }
    const flame = new Flame(new THREE.Vector3(id === 'cop' ? -0.52 : 0.6, 0.27, 2.12), 1); if (tokyo) model.root.add(flame.mesh);
    return rides[id] = {
      model, tails, tailAt, flame, tailParts: ['light_tail_L', 'light_tail_R'].map((n) => model.damage.parts.find((p) => p.object.name === n)),
      dress: id === 'cop' ? () => { paint.chip = [0.7, 0.72, 0.75]; } : wardrobe(model.root, model.wheels), // a police car keeps its paint
      beacon: id === 'cop' ? new Beacon(model.root, model.body, tokyo ? (c) => tokyo.flare(c) : null) : null,
    };
  };
  let ride = await build(driving, (part) => progress(`Loading the car, ${Math.round(part * 100)}%`, 0.08 + part * 0.62));
  let model = ride.model;
  street.tail.value.copy(ride.tailAt);
  const effects = new Effects();
  const trafficMesh = new TrafficMesh(tokyo ? tokyo.cube.texture : null);
  if (tokyo) { quality.capAt(1.75); quality.most = 34; // two frames may be on their way at once; really missed frames decide
  }
  const skids = new Skids();
  let shower: Shower | null = null;
  if (roadMesh) scene.add(roadMesh.group);
  flat.add(model.root, trafficMesh.group, skids.mesh, effects.group);
  if (model.glass) flat.add(model.glass.group);
  await Promise.all([tokyo?.ready(), tokyo && trafficMesh.load(tokyo.cube.texture).catch((e: unknown) => { console.warn('the detailed cars are missing', e); })]);
  const seenFrom = new THREE.Vector3();
  if (tokyo) { shower = new Shower(road); flat.add(shower.rain.mesh, shower.splash.mesh); tokyo.mirrorLess.push(shower.rain.mesh, shower.splash.mesh); }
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
  const soundReady = sound.prepare();
  const hud = new Hud();
  if (PHONE) hud.addCounter();
  if (PHONE) { input.touch = new Touch(); input.touch.onAction = (code) => act(code); }
  const sky = scene.children.find((o) => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight | undefined;
  const applyTune = (): void => {
    crash.retune(); const fit = garage.build();
    if (!tokyo) { sun.intensity = K.sunLight; if (sky) sky.intensity = K.skyLight; model.sky?.(K.skyLight / K_START.skyLight); } renderer.toneMappingExposure = K.exposure * (tokyo && garage.open === 'garage' ? 2.6 : 1); // lamps on, to judge the paint
    car.setSpec(fit.spec, fit.tune); if (!land) traffic.density = settings.density; sim.damage = settings.damage; sim.forgive = settings.forgive; showState();
  };
  const panel = settings.dev ? new Panel(settings, preset, applyTune) : null;
  const bank = new Bank(localStorage), earner = new Earner(bank), dress = (w: Readonly<Wearing>): void => ride.dress(w);
  let busy = false; // was there traffic before the garage
  const room = studio(), indoors = (on: boolean): void => { if (roadMesh) { roadMesh.group.visible = skids.mesh.visible = !on; room.visible = on; } }; // the night map is its own backdrop
  flat.add(room);
  const chart = land ? new Chart(land, () => car.pose) : undefined;
  const garage = new Garage({
    chart, bank, dress, retune: () => applyTune(), key: (code) => act(code),
    base: () => ({ spec: SPECS[preset], tune: settings.tunes[preset], preset }),
    enter: () => { busy = traffic.enabled; reset(0); traffic.setEnabled(false, car); indoors(true); applyTune(); },
    leave: () => { indoors(false); applyTune(); reset(20); if (busy) traffic.setEnabled(true, car); showState(); },
    hush: (on) => { input.clear(); last = 0; sound.setPaused(on || document.hidden); },
    words: () => ({ map: land ? (land.inTown ? PLACES[land.town!.name].title : `On the way to ${PLACES[land.trip!.to].title}`) : route ? 'Tokyo night' : 'Highway', sound: sound.muted ? 'Off' : 'On', fix: earner.repair(car.hurt) ? `$${earner.repair(car.hurt)}` : 'Free' }),
  });
  earner.onEvent = (kind, amount) => hud.pay(kind, amount);
  dress(bank.wearing);

  const reset = (speed = car.pose.s < 80 ? 0 : 20): void => {
    const cost = bank.charge(earner.repair(car.hurt));
    earner.reset(); bank.save();
    sim.reset(speed);
    model.damage.repair();
    model.glass?.clear();
    hud.hold('');
    slow = 0;
    wrecked = false;
    skids.clear();
    rig.snap();
    if (cost) hud.toast(`Repairs $${cost}`);
  };
  const showState = (): void => {
    hud.setLive('car', CAR_WORDS[driving]); hud.setLive('feel', /drift/.test(preset) ? 'Drift' : 'Grip'); hud.setLive('siren', ride.beacon ? (ride.beacon.on ? 'On' : 'Off') : '');
    hud.setLive('sound', sound.muted ? 'Off' : 'On');
    hud.setLive('rain', shower ? RAIN_WORDS[shower.weather.mode] : 'Off');
    hud.setLive('map', land ? '' : route ? 'Tokyo night' : 'Highway');
    input.touch?.label('car', SPECS[preset].name); input.touch?.label('sound', sound.muted ? 'Sound off' : 'Sound on');
  };
  let change: (id: CarId) => Promise<void> = async () => {}; // ready once everything is loaded
  const act = (code: string): void => {
    switch (code) {
      case 'KeyR': reset(); break;
      case 'KeyT': if (!query.has('test')) break; traffic.setEnabled(!traffic.enabled, car); hud.toast(traffic.enabled ? 'Traffic on' : 'Traffic off'); break;
      case 'KeyQ': preset = driving === 'cop' ? (preset === 'cop' ? 'copdrift' : 'cop') : preset === 'grip' ? 'drift' : 'grip'; applyTune(); panel?.show(preset); hud.toast(`${SPECS[preset].name} car`); break;
      case 'KeyP': if (panel) panel.toggle(); else garage.show('pause'); break;
      case 'Escape': garage.show('pause'); break;
      case 'KeyG': garage.show('garage'); break;
      case 'KeyM': sound.muted = !sound.muted; hud.toast(sound.muted ? 'Sound off' : 'Sound on'); break;
      case 'KeyC': void change(driving === 'rx7' ? 'cop' : 'rx7'); break;
      case 'KeyF': if (ride.beacon) { ride.beacon.on = !ride.beacon.on; hud.toast(ride.beacon.on ? 'Siren on' : 'Siren off'); } else hud.toast('Only the police car has a siren. Press C'); break;
      case 'KeyV': if (shower) hud.toast(`Rain: ${RAIN_WORDS[shower.next()].toLowerCase()}`); break;
      case 'KeyH': hud.toggleHelp(); break;
      case 'KeyN': if (chart) { garage.show('map'); break; } localStorage.setItem('cutup.map', route ? 'highway' : 'tokyo'); location.search = ''; break;
    }
    showState();
  };
  input.onAction = act;
  input.onFirst = () => { void sound.start(); };

  // ---- one frame
  let slow = 0; // seconds of slow motion left after a huge hit
  let wrecked = false;
  let lastHit = 0, lastGlass = 0, smokeAt = 0;
  const view: Pose = { x: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, steer: 0, s: 0, d: 0, spin: new Float64Array(4) };
  let ox = route ? 0 : car.pose.x, oz = route ? 0 : car.pose.z; // render origin, in 64-bit world metres
  let originShifts = 0;
  let clock = 0, owed = 0, last = 0;
  const times = new Float32Array(180); // last 3 seconds or so of frame times
  let at = 0, sincePerf = 0;
  const probe = query.has('test') || query.has('probe') ? { on: false, n: 0, dt: new Float32Array(20000), cpu: new Float32Array(20000), gpu: new Float32Array(20000), g: 0 } : null;
  if (probe) quality.onSample = (ms) => { if (probe.on && probe.g < 20000) probe.gpu[probe.g++] = ms; };

  const events = (now: number): void => {
    for (let i = 0; i < traffic.passCount; i++) {
      const p = traffic.passes[i];
      const close = Math.max(0, 1 - p.gap / 5);
      const power = Math.min(1, p.closing / 45);
      sound.play('whoosh', (p.near ? 0.45 + 0.55 * power : 0.4 * power) * (0.3 + 0.7 * close), p.side, p.closing, p.gap);
      if (p.near) {
        rig.nudge(p.side, (0.45 + 0.55 * power) * (1.15 - 0.5 * p.gap));
        input.feel(0.5 * power + 0.2, 0.15, now, true);
      }
    }
    if (traffic.raged) hud.toast(`${['', 'Annoyed driver', 'Angry driver', 'Psycho'][traffic.level[traffic.raged - 1]]} ${traffic.s[traffic.raged - 1] < car.pose.s ? 'behind you' : 'ahead'}`);
    if (traffic.downed) hud.toast('Angry driver wrecked');
    for (let i = 0; i < traffic.honkCount; i++) {
      const h = traffic.honks[i];
      sound.play('horn', h.loud, h.side, h.tone, h.length);
    }
    // a softer thump for driving hits; big crashes are heard through their dents below
    if (car.hit > 0) { rig.hit(0.25 + Math.min(1, car.hit / 16), car.hitSide); input.feel(Math.min(1, car.hit / 16), 0.35 + car.hit / 16, now, true); }
    if (crash.impactCount || crash.rubCount) crashEvents(now);
    for (let i = 0; i < crash.scrapeCount; i++) {
      const c = crash.scrapes[i];
      if (Math.abs(c.x - car.pose.x) > 120 || Math.random() > K.scrapeSparks) continue;
      const k = 0.35 + Math.random() * 0.5;
      effects.spark(c.x - ox, c.y + 0.03, c.z - oz, c.vx * k + (Math.random() - 0.5) * 5, 1 + Math.random() * 4, c.vz * k + (Math.random() - 0.5) * 5);
    }
    // rubbing along a wall or another car: sparks where they touch
    if (crash.rubCount && !sim.tumbling && Math.random() < 0.5) {
      const h = crash.rubs[0];
      if (Math.hypot(h.sx, h.sz) > (h.by < 0 ? 12 : 3)) { placePlayer(); model.root.localToWorld(at3.set(h.x, h.y, h.z)); effects.spark(at3.x, at3.y, at3.z, car.vx * 0.6 + (Math.random() - 0.5) * 4, 1 + Math.random() * 3, car.vz * 0.6 + (Math.random() - 0.5) * 4); }
    }
  };

  /** Velocity of whichever car is being bent, used by the pieces that fly off it. */
  const carry = new THREE.Vector3(), onRoad = { x: 0, z: 0, psi: 0, k: 0 };
  /** paint colour of whatever touched the player's car */
  const colourOf = (by: number): readonly number[] => by > 0 ? trafficMesh.paintOf(by - 1, traffic) : by === 0 ? paint.chip : CONCRETE;
  const at3 = new THREE.Vector3();
  const out3 = new THREE.Vector3(), turn4 = new THREE.Quaternion();
  const pieces = (d: typeof model.damage, slot: () => number): void => {
    d.onShatter = (centre, area, pane) => {
      d.root.localToWorld(at3.copy(centre));
      if (!pane.look) effects.glass(at3.x, at3.y, at3.z, carry.x, carry.y, carry.z, area);
      // breaking glass throws a breath of white dust
      else for (let k = 0; k < 3; k++) effects.puff(at3.x + (Math.random() - 0.5) * 0.5, at3.y, at3.z + (Math.random() - 0.5) * 0.5, carry.x * 0.8 + Math.random() - 0.5, 0.3, carry.z * 0.8 + Math.random() - 0.5, 0.85, 0.22, 0.16, 0.5);
      const now = performance.now();
      if (now - lastGlass > 70) { lastGlass = now; sound.play('glass', near(at3.x, at3.z), side(at3.x, at3.z), area <= 0 ? 1 : area < 0.2 ? 2 : 0); }
    };
    d.onDetach = (object, push) => {
      object.getWorldPosition(at3); sound.play('part', near(at3.x, at3.z), side(at3.x, at3.z), Math.random());
      // a bumper drops off its clips and is dragged under or left behind; a lid is thrown up by the wind; small things burst away from the blow
      const bumper = /bumper/i.test(object.name), lid = /hood|bonnet|trunk|tailgate/i.test(object.name), n = slot();
      out3.set(-push.x * 2, bumper ? 0.3 : lid ? 1.6 + Math.random() * K.partUp * 0.7 : 0.5 + Math.random() * K.partUp * 0.4, -push.z * (bumper ? 0.6 : 2));
      if (bumper) out3.x += (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.4);
      d.root.getWorldQuaternion(turn4); out3.applyQuaternion(turn4);
      effects.throwPart(object, turn4, ox, oz, n, n > 0 ? traffic.s[n - 1] : car.pose.s, carry.x, carry.y, carry.z, out3);
    };
    d.onDrag = (spot) => {
      if (Math.random() > 0.5) return;
      d.root.localToWorld(at3.copy(spot));
      effects.spark(at3.x, 0.03, at3.z, carry.x * 0.55 + Math.random() * 2 - 1, 0.5 + Math.random() * 1.8, carry.z * 0.55 + Math.random() * 2 - 1);
    };
  };
  const near = (x: number, z: number): number => 1 / (1 + ((x + ox - car.pose.x) ** 2 + (z + oz - car.pose.z) ** 2) / 900);
  const side = (x: number, z: number): number => { const dx = x + ox - car.pose.x, dz = z + oz - car.pose.z; return (dx * Math.cos(car.pose.yaw) + dz * Math.sin(car.pose.yaw)) / (3 + Math.hypot(dx, dz)); };
  const wired = new Set<CarModel>(), wire = (): void => { if (!wired.has(model)) { wired.add(model); pieces(model.damage, () => 0); } };
  wire();
  for (const c of trafficMesh.copies) pieces(c.damage, () => c.owner + 1);
  effects.onKnock = (x, z, power) => { const now = performance.now(); if (now - lastHit > 90) { lastHit = now; sound.play('hit', near(x - ox, z - oz) * power * 0.35, side(x - ox, z - oz)); } };

  /** Speed of a car of the crash or of normal traffic, for what flies off it. */
  const carryOf = (slot: number): void => {
    if (slot === 0) carry.set(car.vx, sim.tumbling ? crash.vy[0] : 0, car.vz);
    else if (crash.active[slot]) carry.set(crash.vx[slot], crash.vy[slot], crash.vz[slot]);
    else { const psi = road.at(traffic.s[slot - 1], onRoad).psi + traffic.yaw[slot - 1], v = traffic.speed[slot - 1]; carry.set(Math.sin(psi) * v, 0, -Math.cos(psi) * v); }
  };
  const lie = { s: 0, d: 0 }, spotOut = { d: 0, left: 0, right: 0, psi: 0, open: route !== null };
  effects.where = (x, z, body) => {
    road.project(x, z, body.guess, lie); body.guess = lie.s;
    spotOut.d = lie.d; spotOut.left = road.edge(lie.s, -1); spotOut.right = road.edge(lie.s, 1); spotOut.psi = road.at(lie.s, onRoad).psi;
    return spotOut;
  };
  if (route) {
    const m = { x: 0, z: 0, psi: 0, k: 0 }, far = { s: 0, d: 0 };
    hills.probe = (x, z, out) => {
      const me = car.pose; route.at(me.s, m);
      const sn = Math.sin(m.psi), cs = Math.cos(m.psi), wx = x + ox, wz = z + oz, dx = wx - me.x, dz = wz - me.z, sl = route.slope(me.s), b = route.bank(me.s), ahead = dx * sn - dz * cs;
      route.project(wx, wz, me.s + ahead, far);
      const psi = route.at(far.s, m).psi, sn1 = Math.sin(psi), cs1 = Math.cos(psi), sl1 = route.slope(far.s), b1 = route.bank(far.s);
      out.up = route.height(far.s) + b1 * far.d - route.height(me.s) - b * me.d - sl * ahead - b * (dx * cs + dz * sn);
      out.gx = sl1 * sn1 + b1 * cs1 - sl * sn - b * cs; out.gz = -sl1 * cs1 + b1 * sn1 + sl * cs - b * sn;
    };
  }
  /** What hangs swings, and the cars around are told to the loose parts on the road. */
  const loose = (dt: number): void => {
    const up = sim.tumbling ? crash.upright[0] : 1;
    if (model.damage.hangs) { placePlayer(); carryOf(0); model.damage.swing(dt, car.speed, up); }
    for (const c of trafficMesh.copies) if (c.owner >= 0 && c.damage.hangs) {
      const i = c.owner, body = crash.active[i + 1] === 1;
      trafficMesh.snap(c, i, crash, traffic, road, ox, oz); carryOf(i + 1);
      c.damage.swing(dt, Math.hypot(carry.x, carry.z), body ? crash.upright[i + 1] : 1);
    }
    let any = false; effects.blockCount = 0;
    for (const p of effects.chunks) if (p.on) { any = true; if (car.pose.s - p.guess > 260) { p.on = false; if (p.object) p.object.visible = false; } }
    if (!any) return;
    const add = (id: number, x: number, z: number, yaw: number, halfWid: number, halfLen: number, high: number): void => {
      if (effects.blockCount >= effects.blocks.length) return;
      carryOf(id); const b = effects.blocks[effects.blockCount++];
      b.id = id; b.x = x; b.z = z; b.yaw = yaw; b.halfWid = halfWid; b.halfLen = halfLen; b.high = high; b.vx = carry.x; b.vz = carry.z;
    };
    add(0, car.pose.x, car.pose.z, car.pose.yaw, 0.95, 2.3, 1.2);
    for (let i = 0; i < traffic.live.length; i++) {
      if (!traffic.live[i] || Math.abs(traffic.s[i] - car.pose.s) > 70) continue;
      if (crash.active[i + 1]) { if (crash.y[i + 1] < 0.5) add(i + 1, crash.x[i + 1], crash.z[i + 1], crash.yaw(i + 1), traffic.halfWid[i], traffic.halfLen[i], traffic.height[i]); continue; }
      const p = road.at(traffic.s[i], onRoad), d = traffic.d[i];
      add(i + 1, p.x + Math.cos(p.psi) * d, p.z + Math.sin(p.psi) * d, p.psi + traffic.yaw[i], traffic.halfWid[i], traffic.halfLen[i], traffic.height[i]);
    }
  };

  const placePlayer = (): void => {
    if (sim.tumbling) {
      model.root.position.set(crash.x[0] - ox, crash.y[0], crash.z[0] - oz);
      model.root.quaternion.fromArray(crash.q, 0);
    } else {
      model.root.position.set(car.pose.x - ox, 0, car.pose.z - oz);
      model.root.rotation.set(0, -car.pose.yaw, 0);
    }
    model.root.updateMatrixWorld(true);
  };

  const crashEvents = (now: number): void => {
    for (let i = 0; i < crash.impactCount; i++) {
      const h = crash.impacts[i];
      const mine = h.slot === 0;
      let d = model.damage;
      if (mine) { placePlayer(); carryOf(0); model.marks?.hit(h, Math.max(1.5, h.strength * 2), h.spread, colourOf(h.by)); model.scuff?.(h, h.strength); }
      else {
        if (h.strength < 0.9) continue;
        const n = h.slot - 1;
        const c = trafficMesh.copy(n, traffic, car.pose.s);
        if (!c) continue;
        trafficMesh.snap(c, n, crash, traffic, road, ox, oz);
        carryOf(h.slot);
        d = c.damage;
      }
      const sc = d.root.scale;
      d.hit(h.x / sc.x, h.y / sc.y, h.z / sc.z, h.dx, h.dy, h.dz, h.strength * h.counts * Math.max(0.35, Math.min(1.3, settings.damage)), h.spread);
      d.root.localToWorld(at3.set(h.x / sc.x, h.y / sc.y, h.z / sc.z));
      const loud = near(at3.x, at3.z) * Math.min(1, 0.15 + h.strength / 16);
      if (loud > 0.05 && (now - lastHit > 60 || h.strength > 8)) { lastHit = now; sound.play('hit', loud, side(at3.x, at3.z)); }
      const n = Math.min(60, Math.round(h.strength * K.sparks));
      if (h.strength > 2.5) for (let k = 0; k < n; k++) effects.spark(at3.x, at3.y, at3.z, carry.x * 0.6 + (Math.random() - 0.5) * K.sparkSpread, Math.random() * K.sparkUp, carry.z * 0.6 + (Math.random() - 0.5) * K.sparkSpread);
      // bits of plastic, lamp and paint
      if (h.strength > 2.2) effects.bits(at3.x, at3.y, at3.z, carry.x, carry.z, Math.min(26, Math.round(h.strength * 2.2)), colourOf(h.slot));
      if (h.strength > 5) for (let k = 0; k < 4; k++) effects.puff(at3.x, at3.y, at3.z, carry.x * 0.3 + (Math.random() - 0.5) * 4, 0.6, carry.z * 0.3 + (Math.random() - 0.5) * 4, 0.5, 0.5, 0.35, 1.1);
      if (mine && h.strength > 2) { rig.hit(Math.min(1.4, h.strength / 12), Math.sign(h.x) || 1); input.feel(1, 1, now, true); }
    }
    for (let i = 0; i < crash.rubCount; i++) { const h = crash.rubs[i]; if (h.slot !== 0) continue; model.scuff?.(h, 0.15); model.marks?.rub(h, STEP, colourOf(h.by), h.by < 0 ? 0.62 : 0.4, h.by < 0 ? 2 : 0.5); }
    if (sim.shock > K.slowAt) slow = Math.max(slow, K.slowTime);
  };

  /** Finished cars smoke from the front. */
  // water thrown up by the rear tyres on the wet map
  let wetAt = 0;
  const spray = (dt: number): void => {
    if (!tokyo || sim.tumbling || car.speed < 14) return;
    wetAt += dt * Math.min(70, car.speed * 1.4);
    for (; wetAt > 1; wetAt--) {
      const i = Math.random() < 0.5 ? 2 : 3, v = 0.55 + Math.random() * 0.25;
      effects.puff(car.wheelX[i] - ox, 0.12, car.wheelZ[i] - oz, car.vx * v + (Math.random() - 0.5) * 1.5, 0.6 + Math.random() * 1.3, car.vz * v + (Math.random() - 0.5) * 1.5, 0.5, 0.35 + car.speed * 0.006, Math.min(0.09, car.speed * 0.0016) * (1 + (shower?.weather.rain ?? 0) * 0.8), 0.5);
    }
  };
  /** The car drives on the wheels you see: whatever a crash did to them, the physics gets. */
  const CORNER = ['Front left', 'Front right', 'Rear left', 'Rear right'], sag = { pitch: 0, roll: 0, drop: 0 }; let rubAt = 0;
  const limping = (dt: number): void => {
    let pitch = 0, roll = 0, drop = 0, broken = 0; rubAt -= dt; const rub = rubAt <= 0; if (rub) rubAt = 0.03;
    for (let i = 0; i < 4; i++) {
      const was = car.bust[i], b = settings.damage > 0 ? model.damage.wheelBust(i) : 0; car.bust[i] = b;
      if (b >= GONE && was < GONE) hud.toast(`${CORNER[i]} wheel is gone. R for a repair`); else if (b >= JAMMED && was < JAMMED) hud.toast(`${CORNER[i]} wheel is jammed. R for a repair`);
      if (b < JAMMED) continue;
      broken++;
      const low = b >= GONE ? 1 : 0.3; pitch += (i < 2 ? -1 : 1) * low * 0.024; roll += (i & 1 ? 1 : -1) * low * 0.034; drop += low * 0.035;
      if (!rub || sim.tumbling || car.speed < 3) continue;
      const x = car.wheelX[i] - ox, z = car.wheelZ[i] - oz;
      if (b >= GONE) { effects.spark(x, 0.05, z, car.vx * 0.6 + Math.random() * 3 - 1.5, 0.6 + Math.random() * 2.4, car.vz * 0.6 + Math.random() * 3 - 1.5); if (car.speed > 12) effects.spark(x, 0.05, z, car.vx * 0.5 + Math.random() * 4 - 2, 1 + Math.random() * 2, car.vz * 0.5 + Math.random() * 4 - 2); }
      else if (Math.random() < 0.5) effects.puff(x, 0.12, z, car.vx * 0.25, 0.7, car.vz * 0.25, 0.62, 0.35, 0.22, 0.9);
    }
    let off = 0; if (settings.damage > 0) for (const p of model.damage.parts) if (p.gone) off++;
    car.torn = Math.min(1, off / 8);
    if (broken >= 2) car.dead = true; // nobody drives home on two wheels
    const k = Math.min(1, dt * 8); sag.pitch += (pitch - sag.pitch) * k; sag.roll += (roll - sag.roll) * k; sag.drop += (drop - sag.drop) * k;
  };
  const smoke = (dt: number): void => {
    spray(dt);
    smokeAt -= dt;
    if (smokeAt > 0) return;
    smokeAt = K.smokeEvery;
    const from = (x: number, y: number, z: number, bad: number): void =>
      effects.puff(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 1 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6, bad >= 1 ? 0.06 + Math.random() * 0.08 : 0.5, 0.45, bad >= 1 ? 0.55 : 0.28, K.smokeLife);
    if (car.hurt > K.smokeAt) { at3.set(0, 0.95, -1.5); model.root.localToWorld(at3); from(at3.x, at3.y, at3.z, car.dead ? 1 : car.hurt); }
    let left = 4;
    for (const c of trafficMesh.copies) {
      if (c.owner < 0 || traffic.hurt[c.owner] < 0.7 || left-- <= 0) continue;
      at3.set(0, c.truck ? 1.4 : 0.95, c.size.z * -0.36);
      c.root.localToWorld(at3);
      from(at3.x, at3.y, at3.z, traffic.hurt[c.owner]);
    }
  };

  /** Tire marks and tire smoke for you and for every car that is sliding. */
  let puffs = 0;
  const burn = (x: number, z: number, vx: number, vz: number, slip: number): void => {
    const much = Math.min(1, (slip - K.tireSmokeFrom) * 0.35) * K.tireSmoke;
    if (much <= 0 || puffs >= 3 || Math.random() > 0.12 * much) return;
    puffs++;
    effects.puff(x - ox, 0.2, z - oz, vx * 0.12 + (Math.random() - 0.5), 0.5, vz * 0.12 + (Math.random() - 0.5), 0.62, K.tireSmokeSize, Math.min(0.5, 0.3 * much + 0.08), K.tireSmokeLife);
  };
  const marks = (): void => {
    if (!sim.tumbling) {
      skids.record(car, ox, oz);
      if (car.speed > 5) for (let i = 0; i < 4; i++) burn(car.wheelX[i], car.wheelZ[i], car.vx, car.vz, car.wheelSlip[i]);
    }
    for (let i = 0; i <= traffic.live.length; i++) {
      const crashed = crash.active[i] === 1;
      if (i > 0 && (!traffic.live[i - 1] || Math.abs(traffic.s[i - 1] - car.pose.s) > 160)) continue;
      if (i === 0 && !crashed) continue;
      const lock = i ? traffic.skid[i - 1] : 0;
      if (!crashed && lock < 0.05) { if (i) for (let n = 0; n < 4; n++) skids.wheel(i * 4 + n, 0, 0, 0, ox, oz); continue; }
      const len = i ? traffic.halfLen[i - 1] : 2.32, wid = i ? traffic.halfWid[i - 1] : 0.95;
      let x: number, z: number, yaw: number, vx: number, vz: number;
      if (crashed) { x = crash.x[i]; z = crash.z[i]; yaw = crash.yaw(i); vx = crash.vx[i]; vz = crash.vz[i]; }
      else {
        const p = road.at(traffic.s[i - 1], onRoad), d = traffic.d[i - 1];
        x = p.x + Math.cos(p.psi) * d; z = p.z + Math.sin(p.psi) * d; yaw = p.psi + traffic.yaw[i - 1];
        vx = Math.sin(p.psi) * traffic.speed[i - 1]; vz = -Math.cos(p.psi) * traffic.speed[i - 1];
      }
      const sn = Math.sin(yaw), cs = Math.cos(yaw);
      for (let n = 0; n < 4; n++) {
        const f = (n < 2 ? 0.61 : -0.61) * len, r = (n & 1 ? 0.84 : -0.84) * wid;
        const slip = crashed ? crash.slide[i * 4 + n] * 0.45 : lock * 2.4;
        const wx = x + sn * f + cs * r, wz = z - cs * f + sn * r;
        skids.wheel(i * 4 + n, wx, wz, slip, ox, oz);
        burn(wx, wz, vx, vz, slip);
      }
    }
  };

  // the car does not reflect itself, nor anything that uses its own reflections
  const notInPaint: THREE.Object3D[] = [model.root, model.glass?.group ?? model.root, trafficMesh.group, effects.group, skids.mesh, ...(shower ? [shower.rain.mesh, shower.splash.mesh] : [])];
  const here = { x: 0, z: 0, psi: 0, k: 0 };
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  let simDt = 1 / 60;
  let warming = false; // rain and splashes are drawn while loading, so nothing is prepared mid-drive
  const draw = (dt: number): void => {
    const t = owed / STEP;
    const a = car.prev, b = car.pose;
    view.x = mix(a.x, b.x, t); view.z = mix(a.z, b.z, t); view.yaw = mix(a.yaw, b.yaw, t);
    view.pitch = mix(a.pitch, b.pitch, t); view.roll = mix(a.roll, b.roll, t); view.heave = mix(a.heave, b.heave, t);
    view.steer = mix(a.steer, b.steer, t); view.s = mix(a.s, b.s, t); view.d = mix(a.d, b.d, t);
    for (let i = 0; i < 4; i++) view.spin[i] = mix(a.spin[i], b.spin[i], t);

    // Keep numbers sent to the graphics card small, however far the run goes.
    if (!route && (Math.abs(view.x - ox) > 700 || Math.abs(view.z - oz) > 700)) {
      skids.shift(view.x - ox, view.z - oz);
      effects.shift(view.x - ox, view.z - oz);
      model.glass?.shift(view.x - ox, view.z - oz);
      ox = view.x; oz = view.z;
      originShifts++;
    }
    const x = view.x - ox, z = view.z - oz;
    roadMesh?.update(view.s, ox, oz);
    roadMesh?.followGround(x, z);
    trafficMesh.update(traffic, crash, road, t, ox, oz, clock, flat.worldToLocal(seenFrom.copy(camera.position)));
    skids.flush();

    const tumbling = sim.tumbling;
    if (tumbling) {
      const sg = crash.q[0] * crash.pq[0] + crash.q[1] * crash.pq[1] + crash.q[2] * crash.pq[2] + crash.q[3] * crash.pq[3] < 0 ? -1 : 1;
      model.root.position.set(x, mix(crash.py[0], crash.y[0], t), z);
      model.root.quaternion.set(mix(crash.pq[0] * sg, crash.q[0], t), mix(crash.pq[1] * sg, crash.q[1], t), mix(crash.pq[2] * sg, crash.q[2], t), mix(crash.pq[3] * sg, crash.q[3], t)).normalize();
    } else {
      model.root.position.set(x, 0, z);
      model.root.rotation.set(0, -view.yaw, 0);
    }
    // a corner without its wheel sits down
    model.body.position.y = view.heave - sag.drop;
    model.body.rotation.x = view.pitch + sag.pitch;
    model.body.rotation.z = view.roll - sag.roll;
    if (model.contact) model.contact.visible = !tumbling;
    model.cabin.visible = rig.mode === 'chase' || tumbling;
    for (let i = 0; i < 4; i++) {
      if (model.damage.wheels[i].gone) { model.turnWheel?.(i, 0); continue; }
      model.turnWheel?.(i, car.wheelW[i] * simDt);
      if (model.struts) { const s = model.struts[i].position; s.y += ((tumbling ? -K.wheelDroop : 0) - s.y) * Math.min(1, dt * 9); }
      model.wheels[i].rotation.y = i < 2 ? -view.steer : 0;
      model.spinners[i].rotation.x = -(view.spin[i] % (Math.PI * 2));
    }
    model.brakeLamp.emissiveIntensity = car.brake > 0.05 && car.gear > 0 ? model.brakeGlow[1] : tokyo ? 13 : model.brakeGlow[0];

    ride.beacon?.update(clock, simDt); traffic.siren = ride.beacon?.on ?? false;
    const { tails, tailParts } = ride; if (tails.length) { const on = car.brake > 0.05 && car.gear > 0 ? 1 : 0; const left = tailParts.map((p) => !p?.gone); street.tail.value.w = left[0] || left[1] ? 0.022 + on * 0.2 : 0; tails.forEach((s, i) => { s.visible = left[i]; s.scale.setScalar(0.75 + on * 1.1); }); }
    road.at(view.s, here);
    street.car.value.set(x, z); street.ahead.value.set(Math.sin(here.psi), -Math.cos(here.psi)); street.at.value.set(view.d, view.s % 1200);
    rig.behind = input.behind && !garage.open;
    rig.update(camera, view, car, settings.camera, x, z, dt, tumbling, tumbling ? crash.y[0] : 0);
    if (rig.mode === 'chase') {
      trafficMesh.clear(camera, dt);
    }
    if (garage.open === 'garage') garage.view(camera, x, z, here.psi, road.edge(view.s, 1), dt), room.position.set(x, 0.001, z);
    camera.updateMatrixWorld();
    effects.update(simDt, camera, ox, oz);
    shower?.update(simDt, camera, car, traffic, view.s, ox, oz, tumbling);
    if (warming && shower) shower.rain.mesh.visible = shower.splash.mesh.visible = true;
    if (model.glass) { model.glass.carry.set(car.vx, tumbling ? crash.vy[0] : 0, car.vz); model.glass.update(simDt); }

    if (tokyo) {
      tokyo.frame(flat, view, x, z); street.floor.value = road.height(view.s);
      camera.position.applyMatrix4(flat.matrixWorld); camera.quaternion.premultiply(flat.quaternion); camera.updateMatrixWorld();
      const eye = (window as unknown as { cutup?: { eye?: { at: number[]; to: number[]; fov: number } } }).cutup?.eye; // tests only: look from anywhere
      if (eye) { camera.position.fromArray(tokyo.spot(eye.at)); camera.lookAt(new THREE.Vector3().fromArray(tokyo.spot(eye.to))); camera.fov = eye.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
      tokyo.update(view, traffic, car.brake > 0.05 && car.gear > 0, clock);
      tokyo.render(renderer, scene, camera, notInPaint);
      flat.position.set(0, 0, 0); flat.quaternion.identity(); flat.updateMatrixWorld(true); // back to flat: crashes and glass are worked out there
      return;
    }

    // Sun follows the car in whole shadow pixels, so shadow edges do not crawl.
    const texel = BUDGET.shadowSize / sun.shadow.mapSize.x;
    const wx = Math.round((view.x + Math.sin(view.yaw) * 12) / texel) * texel - ox;
    const wz = Math.round((view.z - Math.cos(view.yaw) * 12) / texel) * texel - oz;
    sun.target.position.set(wx, 0, wz);
    sun.position.set(wx + 34, 62, wz + 26);
    renderer.render(scene, camera);
  };

  // still too slow at the lowest sharpness: fewer cars, first a third less, then half
  quality.onRelief = (step) => { traffic.limit = Math.round(BUDGET.traffic * (step === 1 ? 0.65 : 0.45)); };
  const detail: Record<number, string> = {}, maker = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? ', WebGPU' : ', WebGL';
  let myTurn = true;
  // a computer that is too slow or busy: first what nobody misses, fewer other cars only after that
  quality.onSaving = (step) => { if (tokyo) { tokyo.thrifty = step > 0; tokyo.mirrorScale = step > 1 ? 0.4 : 0.55; } else sun.shadow.mapSize.setScalar(BUDGET.shadow / (step > 1 ? 2 : 1)); if (shower) shower.few = step > 1; traffic.limit = Math.round(BUDGET.traffic * [1, 1, 0.7, 0.45][step]); };
  const frame = (now: number): void => {
    if (quality.skipTurn(now, last)) return;
    const began = performance.now();
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    if (garage.still(dt)) return; // a menu is open and nothing in the picture moves
    times[at = (at + 1) % times.length] = raw * 1000;
    quality.begin(raw);

    input.poll();
    if (slow > 0) slow -= dt;
    // ease into and out of slow motion so it never jerks
    const speed = garage.open ? 0 : (slow > 0 ? K.slowSpeed + (1 - K.slowSpeed) * Math.max(0, 1 - slow / 0.3) : 1) * K.timeSpeed;
    simDt = dt * speed;
    owed += simDt;
    clock += simDt;
    let ran = false;
    puffs = 0;
    while (owed >= STEP) {
      owed -= STEP;
      ran = true;
      road.ensure(car.pose.s + 2400);
      sim.step(input.controls);
      marks();
      events(now); sound.world(sim);
      earner.step(car, traffic, sim.tumbling, sim.shock, STEP);
      if (car.pose.s > road.finish) { car.place(road, 12, 0, 14); rig.snap(); skids.clear(); }
    }
    if (ran) input.consumed();
    limping(simDt);
    if (car.dead && !wrecked) { wrecked = true; hud.hold(PHONE ? 'Your car is wrecked. Tap Reset for a new one' : 'Your car is wrecked. Press R for a new one'); }
    smoke(simDt);
    loose(simDt);
    // Metal bends in what time is left. Physics of a pile-up, your dents and theirs in one picture made it late,
    // so they take turns, and a picture with heavy physics bends only a little. A dent is done a few hundredths later.
    const spent = performance.now() - began, room = Math.max(0.3, Math.min(1, (6 - spent) / 3));
    if (model.damage.busy && (myTurn || !trafficMesh.copies.some((c) => c.owner >= 0 && c.damage.busy))) model.damage.update(BUDGET.bend * room);
    else trafficMesh.work(BUDGET.work * room);
    myTurn = !myTurn;
    model.paintMarks?.(renderer);

    sound.update(car, settings.camera.volume, dt, tokyo ? 1 : 0); sound.wail(ride.beacon?.on ?? false, settings.camera.volume, dt);
    const slip = Math.max(car.wheelSlip[2], car.wheelSlip[3]);
    input.feel(Math.min(0.5, Math.max(0, slip - 1.1) * 0.25) + car.scrape * 0.4, car.scrape * 0.3, now);
    ride.flame.update(car.nitro * (0.6 + 0.4 * car.throttle), dt);
    hud.update(car.speed * MPH, car.gear, car.rpm / car.spec.redline, car.rpm > car.spec.redline * 0.94, car.hurt, dt, car.bottle, car.nitro > 0.3);
    hud.cash(bank.money, earner, dt);
    sincePerf += dt;
    if (sincePerf > 0.25) {
      sincePerf = 0;
      let sum = 0, worst = 0;
      for (let i = 0; i < times.length; i++) { sum += times[i]; if (times[i] > worst) worst = times[i]; }
      hud.performance((1000 * times.length) / Math.max(1, sum), worst);
      if (PHONE) hud.detail(quality.capped ? ', the phone allows only 30 (Low Power Mode?)' : detail[quality.scale] ??= `, sharpness ${quality.scale}${maker}`);
    }
    draw(dt);
    quality.end(began);
    if (probe?.on && probe.n < 20000) { probe.dt[probe.n] = raw * 1000; probe.cpu[probe.n++] = performance.now() - began; }
  };

  // ---- warm up: build every road piece and draw every kind of object once, before driving
  applyTune();
  const show = (): void => { if (tokyo) for (let i = 0; i < 6; i++) tokyo.render(renderer, scene, camera, notInPaint); else renderer.render(scene, camera); };
  /** Nothing hidden and nothing skipped for being out of sight. Returns the way back. */
  const showAll = (): (() => void) => {
    const undo: (() => void)[] = [], movable = [model.root, effects.group, trafficMesh.group, ...(shower ? [shower.rain.mesh, shower.splash.mesh] : []), ...(model.glass ? [model.glass.group] : [])];
    scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); } });
    for (const top of movable) top.traverse((o) => {
      const crowd = o instanceof THREE.InstancedMesh ? o : null, plain = o instanceof THREE.Mesh ? o : null;
      if (crowd && crowd.count === 0) { crowd.count = 1; undo.push(() => { crowd.count = 0; }); }
      else if (crowd && crowd.parent === trafficMesh.group && !crowd.visible) return; // the plain boxes of the other map
      if (o.visible || plain?.geometry.getAttribute('position')?.count === 0) return;
      o.visible = true; undo.push(() => { o.visible = false; });
    });
    return () => { for (const f of undo) f(); };
  };
  roadMesh?.update(car.pose.s, ox, oz, 99);
  if (route) {
    const m = { x: 0, z: 0, psi: 0, k: 0 };
    trafficMesh.rise = (s, d, tx, tz, out) => {
      const me = car.pose; route.at(me.s, m);
      const sn = Math.sin(m.psi), cs = Math.cos(m.psi), dx = tx - me.x, dz = tz - me.z, sl = route.slope(me.s), b = route.bank(me.s);
      out.up = route.height(s) + route.bank(s) * d - route.height(me.s) - b * me.d - sl * (dx * sn - dz * cs) - b * (dx * cs + dz * sn);
      out.steep = route.slope(s) - sl;
    };
  }
  traffic.setEnabled(true, car);
  progress('Preparing the graphics', 0.74);
  await breathe();
  model.apart?.(true);
  tokyo?.warm(true);
  if (!tokyo) await renderer.compileAsync(scene, camera);
  progress('Practice crash', 0.9);
  await breathe();
  for (const t of model.later ?? []) renderer.initTexture(t);
  // every kind of thing that can appear in a crash is drawn once now, so nothing compiles mid-crash
  const cracked = crackedGlassMaterial();
  const sample = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), cracked);
  setCrackedGlass(cracked);
  scene.add(sample);
  const samples = trafficMesh.copies;
  const shatter = (): void => {
    for (const p of model.damage.panes) p.look?.hit(99, p.centre.x, p.centre.y, p.centre.z, 0, 0, 1);
    for (const c of samples) for (const p of c.damage.panes) for (const s of p.skins) if (s.glass) s.mesh.material = cracked;
  };
  if (tokyo) {
    // on a first visit the browser has never seen any of this: made side by side it takes a fraction of the time
    const undo = showAll(), jobs = [tokyo.prepare(renderer, scene, camera, notInPaint)];
    shatter(); jobs.push(tokyo.prepare(renderer, scene, camera, notInPaint));
    undo(); model.damage.repair(); for (const c of samples) c.damage.repair();
    await atMost(12000, Promise.all(jobs).catch(() => {})); // whatever is missing is made when it is first drawn, below
  }
  let look = 0;
  warming = true;
  for (const mode of ['chase', 'hood', 'chase'] as const) {
    rig.mode = mode;
    rig.snap();
    traffic.enabled = true;
    draw(1 / 60);
    look++;
    samples.forEach((c, i) => { c.damage.preview((look % 3) as 0 | 1 | 2); c.root.visible = true; c.root.position.set(model.root.position.x + (i % 6) * 2.4 - 6, 0, model.root.position.z - 16 - i); });
    sample.position.set(model.root.position.x, 1, model.root.position.z - 8);
    effects.puff(sample.position.x, 1, sample.position.z, 0, 0, 0, 0.3, 0.5, 0.4, 0.1);
    effects.spark(sample.position.x, 1, sample.position.z, 0, 1, 0);
    effects.glass(sample.position.x, 1, sample.position.z, 0, 0, 0, 0.1);
    effects.update(1 / 120, camera);
    show();
    await picture();
  }
  model.apart?.(false);
  tokyo?.warm(false);
  warming = false;
  // One full pretend crash behind the loading moment: cracked glass, loose parts, bent metal,
  // and the physics engine itself all get their slow first run here instead of on the road.
  const trial = [model.damage, samples[0].damage, samples[samples.length - 1].damage];
  for (const strength of [2.6, 30]) {
    for (const d of trial) {
      d.hit(0, 0.6, -2.3, 0, 0, 1, strength, 1);
      d.hit(0.8, 0.8, 0.5, -1, 0, 0, strength, 1);
      while (d.busy) d.update(50);
    }
    model.marks?.hit({ x: 0, y: 0.5, z: -2.3, dx: 0, dy: 0, dz: 1, sx: 5, sy: 0, sz: 0 }, 9, 1, CONCRETE); model.paintMarks?.(renderer);
    loose(1 / 60);
    effects.update(1 / 120, camera);
    show();
    // the burst windows fly for a moment, so their pieces are known to the graphics chip as well
    for (let k = 0; k < 6; k++) { model.glass?.update(1 / 20); show(); }
    await picture();
  }
  if (tokyo) {
    // Working out how to draw something the first time costs 5 to 50 ms. So everything that can ever show up is drawn
    // now, wherever it stands: the whole route, every car whole and broken, blurred spokes, each pane in pieces.
    for (const broken of [false, true]) {
      model.apart?.(true);
      if (broken) shatter();
      const undo = showAll();
      show();
      undo();
      await picture();
    }
    model.apart?.(false);
    await atMost(8000, (renderer.backend as unknown as { device?: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device?.queue.onSubmittedWorkDone());
  }
  const shape = { halfWid: 0.95, halfLen: 2.3, height: 1.4, mass: 1500, truck: false };
  for (let i = 0; i < 3; i++) crash.activate(i, shape, car.pose.x + i * 1.2, car.pose.z + i * 2, i, i * 9, -20, i);
  for (let i = 0; i < 240; i++) { crash.begin(); crash.step(road, car.pose.s); }
  for (let i = 0; i < 3; i++) crash.release(i);
  crash.begin();
  for (const c of samples) { c.damage.repair(); c.root.visible = false; }
  model.damage.repair(); model.paintMarks?.(renderer);
  effects.clear();
  model.glass?.clear();
  scene.remove(sample);
  rig.mode = 'chase';
  rig.snap();
  traffic.setEnabled(true, car); // the road starts with traffic; T turns it off
  showState();
  times.fill(16.7);

  // two fingers on the trackpad look around; let go and the view glides back behind the car
  rig.follow(road);
  if (land) { const was = land.onSwap; land.onSwap = () => { was(); for (const p of effects.chunks) p.guess = car.pose.s; }; }
  addEventListener('wheel', (e) => {
    if (e.target !== renderer.domElement && e.target !== document.body && e.target !== document.documentElement) return; // panels and menus scroll as usual
    e.preventDefault(); // no page swipe, no pinch zoom
    const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    if (!e.ctrlKey) rig.look(e.deltaX * px, e.deltaY * px, e.timeStamp);
  }, { passive: false });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    input.clear();
    bank.save();
    sound.setPaused(document.hidden || garage.open !== null);
  });
  /** Draws a car new to the graphics chip whole, dented and in pieces, so nothing is prepared mid-drive. */
  const learn = async (): Promise<void> => {
    for (const x of model.later ?? []) renderer.initTexture(x);
    const all = async (): Promise<void> => { model.apart?.(true); const undo = showAll(); show(); undo(); model.apart?.(false); show(); await picture(); };
    await all();
    for (const strength of [2.6, 30]) { model.damage.hit(0, 0.6, -2.3, 0, 0, 1, strength, 1); model.damage.hit(0.8, 0.8, 0.5, -1, 0, 0, strength, 1); while (model.damage.busy) model.damage.update(50); }
    model.marks?.hit({ x: 0, y: 0.5, z: -2.3, dx: 0, dy: 0, dz: 1, sx: 5, sy: 0, sz: 0 }, 9, 1, CONCRETE); model.paintMarks?.(renderer);
    for (const p of model.damage.panes) p.look?.hit(99, p.centre.x, p.centre.y, p.centre.z, 0, 0, 1);
    for (let k = 0; k < 4; k++) { model.glass?.update(1 / 20); show(); }
    await all();
    model.damage.repair(); model.paintMarks?.(renderer); model.glass?.clear(); effects.clear();
  };
  /** Get into the other car, on the spot and at the same speed. The first time it has to be fetched; after that it is instant. */
  let changing = false;
  change = async (id) => {
    if (changing || id === driving || garage.open) return;
    changing = true;
    const fresh = !rides[id], speed = Math.min(40, car.speed);
    try {
      if (fresh) {
        renderer.setAnimationLoop(null); sound.setPaused(true); input.clear();
        document.body.append(load); progress(`Getting the ${CAR_WORDS[id]}`, 0.05); load.classList.remove('done');
        await new Promise((ok) => setTimeout(ok, 60));
        await build(id, (part) => progress(`Getting the ${CAR_WORDS[id]}`, 0.05 + part * 0.6));
      }
      reset(speed);
      if (ride.beacon) { ride.beacon.on = false; ride.beacon.update(0, 1); }
      flat.remove(model.root); if (model.glass) flat.remove(model.glass.group);
      ride = rides[id]!; model = ride.model; driving = id; preset = id === 'cop' ? 'cop' : 'grip';
      flat.add(model.root); if (model.glass) flat.add(model.glass.group);
      notInPaint[0] = model.root; notInPaint[1] = model.glass?.group ?? model.root;
      street.tail.value.copy(ride.tailAt); wire(); dress(bank.wearing);
      if (!tokyo) model.sky?.(K.skyLight / K_START.skyLight);
      if (fresh) { progress('Preparing the graphics', 0.7); await new Promise((ok) => setTimeout(ok, 0)); draw(1 / 60); await learn(); }
      reset(speed); applyTune(); panel?.show(preset); hud.toast(CAR_WORDS[id]);
      try { localStorage.setItem('cutup.car', id); } catch { /* private window */ }
    } finally {
      changing = false; last = 0;
      if (fresh) { load.classList.add('done'); setTimeout(() => { if (!changing) load.remove(); }, 400); sound.setPaused(document.hidden); times.fill(16.7); renderer.setAnimationLoop(frame); }
    }
  };
  await atMost(3000, soundReady); // it may come in later
  progress('Ready', 1);
  if (PHONE && !query.has('test')) {
    // the tap that starts the game also switches the sound on
    renderer.render(scene, camera);
    const go = document.createElement('button');
    go.textContent = 'Tap to drive';
    loadText.textContent = innerHeight > innerWidth ? 'Turn your phone sideways for a wider view' : 'Drag left to steer, pedals on the right';
    load.append(go);
    await new Promise<void>((r) => go.addEventListener('click', () => { void sound.start(); r(); }, { once: true }));
  }
  load.classList.add('done');
  setTimeout(() => load.remove(), 400);
  renderer.setAnimationLoop(frame);

  if (probe) {
    Object.assign(window, { cutup: { tokyo, shower, change: (id: CarId) => change(id), get ride() { return ride; }, get driving() { return driving; }, get changing() { return changing; }, nightCount: night.count, notInPaint, sim, crash, effects, get model() { return model; }, trafficMesh, car, traffic, road, rig, quality, probe, settings, sound, input, act, bank, earner, garage, renderer, camera, scene, origin: () => ({ ox, oz, originShifts }), backend: (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2' } });
  }
}

boot().catch((e) => {
  console.error(e);
  load.remove();
  const p = document.createElement('p');
  p.textContent = 'This browser could not start the 3D view. Try desktop Chrome.';
  p.style.cssText = 'position:fixed;inset:45% 0 auto;text-align:center;font-size:18px';
  document.body.append(p);
});
