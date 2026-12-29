import { DEFAULT_TUNE, type PresetId, type Tune } from '../sim/params.ts';

// The car before anything is bought. It is the real one: Mazda RX-7 FD3S, five-speed manual.
//   Weight 1280 kg: Type RS in the maker's catalogue (goo-net.com/catalog/MAZDA/RX7/2502436). The other manual FDs are
//   1250 (Type S 1992), 1260 (Type R 1992), 1270 (Type RZ 1998) and 1290 kg (Type X 1992), see rx7.net.nz/jpnspc.htm and
//   Wikipedia; 1265 kg (2,789 lb) in the US. Without driver.
//   Power 255 hp at 6,500 rpm: rx7.net.nz/jpnspc.htm. With both numbers the driving model needs 5.1 s to 60 mph and
//   reaches 166 mph; road tests of the real car say about 5.0 to 5.5 s and 156 to 159 mph.
// Brakes start below what the tires can take, so better brakes are felt.
const real = { mass: 1280, power: 255, brakes: 0.7 };

export const STOCK: Readonly<Record<PresetId, Readonly<Tune>>> = {
  grip: { ...DEFAULT_TUNE.grip, ...real },
  drift: { ...DEFAULT_TUNE.drift, ...real },
};
