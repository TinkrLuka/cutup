// Everything the garage sells that changes how the car drives. Each slot holds one part at a time.
// A part never stores finished numbers, only what it changes, so parts stack in any order and come off without a trace.

export type Slot = 'turbo' | 'engine' | 'intake' | 'exhaust' | 'brakes' | 'tires' | 'wheels' | 'suspension' | 'gearbox' | 'nitro' | 'diff' | 'weight' | 'drift' | 'aero' | 'body';

/** Numbers that parts may touch: 'tune.' ones are the driving sliders, 'car.' ones the car itself. */
export type Dial = 'tune.grip' | 'tune.rearGrip' | 'tune.stability' | 'tune.brakes' | 'tune.steerSpeed' | 'tune.softness' | 'tune.slideGrip' | 'tune.driftHelp' | 'tune.counterSteer' | 'tune.handbrake' | 'tune.drag'
  | 'car.track' | 'car.cgHeight' | 'car.wheelInertia' | 'car.engineInertia' | 'car.loadSensitivity' | 'car.diffLock' | 'car.redline' | 'car.shiftTime' | 'car.dragArea' | 'car.liftArea' | 'car.pitchHz' | 'car.rollHz' | 'car.damping' | 'car.maxLock' | 'car.bottleTime' | 'car.bottlePower' | 'car.bottleFill';

export interface Part {
  id: string;
  slot: Slot;
  name: string;
  /** one plain sentence for the shop */
  text: string;
  price: number;
  /** kg on or off the car */
  kg: number;
  hp?: number;
  add?: Partial<Record<Dial, number>>;
  times?: Partial<Record<Dial, number>>;
  /** cannot be bought yet: the 3D parts it needs, see BODY-KITS.md */
  later?: string;
}

export const SLOTS: { id: Slot; name: string; group: 'Power' | 'Handling' | 'Body' }[] = [
  { id: 'turbo', name: 'Turbos', group: 'Power' }, { id: 'engine', name: 'Engine', group: 'Power' }, { id: 'intake', name: 'Intake', group: 'Power' }, { id: 'exhaust', name: 'Exhaust', group: 'Power' }, { id: 'gearbox', name: 'Gearbox', group: 'Power' }, { id: 'nitro', name: 'Nitro', group: 'Power' },
  { id: 'brakes', name: 'Brakes', group: 'Handling' }, { id: 'tires', name: 'Tires', group: 'Handling' }, { id: 'wheels', name: 'Wheels', group: 'Handling' }, { id: 'suspension', name: 'Suspension', group: 'Handling' }, { id: 'diff', name: 'Differential', group: 'Handling' }, { id: 'drift', name: 'Drift kit', group: 'Handling' },
  { id: 'weight', name: 'Weight', group: 'Body' }, { id: 'aero', name: 'Aero', group: 'Body' }, { id: 'body', name: 'Body kits', group: 'Body' },
];

export const PARTS: Part[] = [
  { id: 'intake1', slot: 'intake', name: 'Free-flow filter', price: 350, kg: -1, hp: 9, text: 'Lets the engine breathe a little easier.' },
  { id: 'intake2', slot: 'intake', name: 'Cold air intake', price: 1400, kg: -2, hp: 20, text: 'Pulls in cool air from behind the bumper.' },

  { id: 'exhaust1', slot: 'exhaust', name: 'Sport exhaust', price: 700, kg: -7, hp: 16, text: 'Wider pipe from the turbos back.' },
  { id: 'exhaust2', slot: 'exhaust', name: 'Titanium exhaust', price: 3200, kg: -15, hp: 34, text: 'Full system, half the weight of the steel one.' },

  { id: 'turbo1', slot: 'turbo', name: 'Boost controller', price: 1200, kg: 1, hp: 30, text: 'More pressure from the turbos you have.' },
  { id: 'turbo2', slot: 'turbo', name: 'Bigger twin turbos', price: 5200, kg: 5, hp: 85, text: 'Same feel, a lot more push from the middle up.' },
  { id: 'turbo3', slot: 'turbo', name: 'Large single turbo', price: 14000, kg: -6, hp: 155, text: 'One big turbo and one big intercooler.' },

  { id: 'engine1', slot: 'engine', name: 'Engine computer', price: 900, kg: 0, hp: 18, text: 'New fuel and spark map.' },
  { id: 'engine2', slot: 'engine', name: 'Street-ported rotors', price: 4800, kg: -2, hp: 52, times: { 'car.redline': 1.04 }, text: 'Bigger ports, and it revs 300 rpm higher.' },
  { id: 'engine3', slot: 'engine', name: 'Race engine', price: 12500, kg: -5, hp: 105, times: { 'car.redline': 1.0875, 'car.engineInertia': 0.85 }, text: 'Lighter rotors, race ports, 8,700 rpm.' },

  { id: 'gearbox1', slot: 'gearbox', name: 'Short shifter', price: 600, kg: 0, times: { 'car.shiftTime': 0.75 }, text: 'Gear changes take a quarter less time.' },
  { id: 'gearbox2', slot: 'gearbox', name: 'Sequential gearbox', price: 7800, kg: -4, times: { 'car.shiftTime': 0.35, 'car.engineInertia': 0.9 }, text: 'Bangs through the gears three times faster.' },

  { id: 'nitro1', slot: 'nitro', name: 'Bigger bottle', price: 1800, kg: 6, times: { 'car.bottleTime': 1.6 }, text: 'Nitro lasts 8 seconds instead of 5.' },
  { id: 'nitro2', slot: 'nitro', name: 'Race nitro', price: 6500, kg: 8, times: { 'car.bottleTime': 1.6, 'car.bottlePower': 1.45, 'car.bottleFill': 0.72 }, text: 'Lasts 8 seconds, pushes almost half as hard again and fills up faster.' },

  { id: 'brakes1', slot: 'brakes', name: 'Sport pads and lines', price: 450, kg: 0, times: { 'tune.brakes': 1.2 }, text: 'Bites harder on the same discs.' },
  { id: 'brakes2', slot: 'brakes', name: 'Big brake kit', price: 2600, kg: 7, times: { 'tune.brakes': 1.5, 'tune.grip': 1.015 }, text: 'Large discs and six-piston calipers. Brakes as hard as street tires can hold.' },
  { id: 'brakes3', slot: 'brakes', name: 'Carbon brakes', price: 6900, kg: -13, times: { 'tune.brakes': 2.1, 'car.wheelInertia': 0.92, 'tune.grip': 1.03 }, text: 'Race brakes, lighter than the originals. Made for sticky tires.' },

  { id: 'tires1', slot: 'tires', name: 'Sport tires', price: 650, kg: 0, times: { 'tune.grip': 1.07 }, text: 'Softer rubber, more grip everywhere.' },
  { id: 'tires2', slot: 'tires', name: 'Semi-slicks', price: 2900, kg: 1, times: { 'tune.grip': 1.14 }, text: 'Track tires that are still allowed on the road.' },
  { id: 'tires3', slot: 'tires', name: 'Wide race tires', price: 7500, kg: 5, times: { 'tune.grip': 1.23 }, text: 'As much rubber as fits under the fenders.' },

  { id: 'wheels1', slot: 'wheels', name: 'Forged wheels', price: 2200, kg: -10, times: { 'car.wheelInertia': 0.82, 'tune.steerSpeed': 1.04 }, text: 'Lighter wheels turn in and speed up quicker.' },
  { id: 'wheels2', slot: 'wheels', name: 'Carbon wheels', price: 8800, kg: -22, times: { 'car.wheelInertia': 0.62, 'tune.steerSpeed': 1.07, 'tune.grip': 1.01 }, text: 'The lightest set there is.' },

  { id: 'susp1', slot: 'suspension', name: 'Lowering springs', price: 800, kg: -2, times: { 'car.cgHeight': 0.96, 'car.rollHz': 1.07, 'car.pitchHz': 1.07, 'tune.softness': 0.85 }, text: 'Sits lower and leans less.' },
  { id: 'susp2', slot: 'suspension', name: 'Coilovers', price: 3400, kg: -5, times: { 'car.cgHeight': 0.92, 'car.rollHz': 1.15, 'car.pitchHz': 1.15, 'car.damping': 1.2, 'tune.softness': 0.68, 'car.loadSensitivity': 0.8, 'tune.steerSpeed': 1.06, 'tune.grip': 1.015 }, text: 'Adjustable springs that keep all four tires working.' },
  { id: 'susp3', slot: 'suspension', name: 'Race suspension', price: 8200, kg: -12, times: { 'car.cgHeight': 0.88, 'car.rollHz': 1.25, 'car.pitchHz': 1.25, 'car.damping': 1.35, 'tune.softness': 0.52, 'car.loadSensitivity': 0.6, 'tune.steerSpeed': 1.12, 'tune.grip': 1.035 }, text: 'Light arms, flat in every bend.' },

  { id: 'diff1', slot: 'diff', name: 'Limited-slip differential', price: 1800, kg: 2, add: { 'car.diffLock': 0.12 }, times: { 'tune.rearGrip': 1.012 }, text: 'Both rear wheels pull out of a bend.' },
  { id: 'diff2', slot: 'diff', name: 'Race differential', price: 5600, kg: 1, add: { 'car.diffLock': 0.2 }, times: { 'tune.rearGrip': 1.025, 'tune.stability': 1.08 }, text: 'Locks harder and holds the tail steadier.' },

  { id: 'drift1', slot: 'drift', name: 'Steering angle kit', price: 1500, kg: 2, add: { 'car.maxLock': 0.1, 'tune.driftHelp': 0.15, 'tune.slideGrip': 0.02 }, text: 'Front wheels turn further, so slides are easier to catch.' },
  { id: 'drift2', slot: 'drift', name: 'Full drift kit', price: 5400, kg: 4, add: { 'car.maxLock': 0.2, 'tune.driftHelp': 0.3, 'tune.slideGrip': 0.05, 'tune.counterSteer': 0.08, 'tune.handbrake': 0.35 }, text: 'More angle, a hydraulic handbrake, and slides that keep their speed.' },

  { id: 'weight1', slot: 'weight', name: 'Empty trunk', price: 500, kg: -26, text: 'Spare wheel, jack and trunk lining go out.' },
  { id: 'weight2', slot: 'weight', name: 'Stripped cabin', price: 3000, kg: -68, text: 'Bucket seats, no carpet, no sound mats, no air conditioning.' },
  { id: 'weight3', slot: 'weight', name: 'Carbon panels', price: 11000, kg: -132, text: 'Stripped cabin plus carbon doors, hood and trunk lid.' },

  { id: 'aero1', slot: 'aero', name: 'Flat floor', price: 1900, kg: 5, add: { 'car.liftArea': 0.25 }, times: { 'car.dragArea': 0.94 }, text: 'Smooth panels under the car: less drag, more hold at speed.' },
  { id: 'aero2', slot: 'aero', name: 'Floor, diffuser and wing blade', price: 6800, kg: 9, add: { 'car.liftArea': 0.75 }, times: { 'car.dragArea': 0.92 }, text: 'Presses the car onto the road the faster you go.' },

  { id: 'wide', slot: 'body', name: 'Extra wide body', price: 16000, kg: 21, add: { 'car.track': 0.09 }, times: { 'tune.grip': 1.05 }, later: 'New fenders, bumpers and side skirts', text: 'Room for wider tires at all four corners.' },
  { id: 'gtwing', slot: 'body', name: 'Tall race wing', price: 6000, kg: 8, add: { 'car.liftArea': 0.9 }, later: 'A tall wing with its stands', text: 'A big wing on stands over the trunk.' },
  { id: 'street', slot: 'body', name: 'Narrow street body', price: 4000, kg: -14, times: { 'car.dragArea': 0.93 }, later: 'The narrow factory fenders and bumpers', text: 'The slim factory shape, without the wide panels.' },
];

export const partById = new Map(PARTS.map((p) => [p.id, p]));
export const partsIn = (slot: Slot): Part[] => PARTS.filter((p) => p.slot === slot);
