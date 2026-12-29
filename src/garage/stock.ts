import { DEFAULT_TUNE, type PresetId, type Tune } from '../sim/params.ts';

// The car before anything is bought: the real one from src/sim/params.ts (Mazda RX-7 FD, 1270 kg, 276 hp, sources there).
// Other manual versions of it weigh 1250 to 1290 kg: rx7.net.nz/jpnspc.htm.
// One number is lower than there: the brakes stop just short of what the tires can hold, so better brakes are felt.
const start = { brakes: 0.47 };

export const STOCK: Readonly<Record<PresetId, Readonly<Tune>>> = {
  grip: { ...DEFAULT_TUNE.grip, ...start },
  drift: { ...DEFAULT_TUNE.drift, ...start },
  cop: { ...DEFAULT_TUNE.cop, brakes: 0.5 }, copdrift: { ...DEFAULT_TUNE.copdrift, brakes: 0.5 },
};
