// Copies every driving number of the browser game into Rust source, so nobody types one by hand.
// node tools/numbers.mjs <browser game folder>
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const from = resolve(process.argv[2]);
const { K } = await import(`${from}/src/sim/knobs.ts`);
const { CARS } = await import(`${from}/src/sim/params.ts`);
const { STOCK } = await import(`${from}/src/garage/stock.ts`);
const snake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const num = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v)) + '_f64';
const skip = /^(snd|vol|spark|smoke|glass|sun|sky|exposure|skid|tireSmoke)/;
let out = '// Written by tools/numbers.mjs from the browser game. Do not edit by hand.\n\n/// Shared numbers of the driving.\npub mod k {\n';
for (const [n, v] of Object.entries(K)) if (!skip.test(n)) out += `    pub const ${snake(n).toUpperCase()}: f64 = ${num(v)};\n`;
out += '}\n\nuse crate::params::Car;\n\n';
for (const [id, base] of Object.entries(CARS)) {
  const c = { ...base, ...STOCK[id] };
  out += `pub const ${id.toUpperCase()}: Car = Car {\n`;
  for (const [n, v] of Object.entries(c)) {
    if (n === 'name') continue;
    if (n === 'gears') out += `    gears: [${v.map(num).join(', ')}],\n`;
    else if (n === 'torque') out += `    torque: [${v.map(num).join(', ')}],\n`;
    else out += `    ${snake(n)}: ${num(v)},\n`;
  }
  out += '};\n\n';
}
writeFileSync(new URL('../sim/src/numbers.rs', import.meta.url), out);
const c = CARS.grip;
writeFileSync(new URL('../sim/src/params.rs', import.meta.url), `// Written by tools/numbers.mjs from the browser game. Do not edit by hand.

/// Every number of one car, factory numbers and tuning together. Units are SI unless noted.
#[derive(Clone, Copy, Debug)]
pub struct Car {
${Object.keys({ ...c, ...STOCK.grip }).filter((n) => n !== 'name').map((n) => `    pub ${snake(n)}: ${n === 'gears' ? '[f64; 5]' : n === 'torque' ? '[f64; 11]' : 'f64'},`).join('\n')}
}
`);
