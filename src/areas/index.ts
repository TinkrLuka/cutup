import type { AreaMap } from '../sim/area.ts';
import akihabara from './akihabara.json' with { type: 'json' };
import asakusa from './asakusa.json' with { type: 'json' };
import daikoku from './daikoku.json' with { type: 'json' };
import denenchofu from './denenchofu.json' with { type: 'json' };
import dotonbori from './dotonbori.json' with { type: 'json' };
import fujiyoshida from './fujiyoshida.json' with { type: 'json' };
import kakunodate from './kakunodate.json' with { type: 'json' };
import ginzan from './ginzan.json' with { type: 'json' };
import ginza from './ginza.json' with { type: 'json' };
import gion from './gion.json' with { type: 'json' };
import himeji from './himeji.json' with { type: 'json' };
import kamakura from './kamakura.json' with { type: 'json' };
import kawagoe from './kawagoe.json' with { type: 'json' };
import kanazawa from './kanazawa.json' with { type: 'json' };
import kabukicho from './kabukicho.json' with { type: 'json' };
import magome from './magome.json' with { type: 'json' };
import matsumoto from './matsumoto.json' with { type: 'json' };
import minatomirai from './minatomirai.json' with { type: 'json' };
import nakasu from './nakasu.json' with { type: 'json' };
import onomichi from './onomichi.json' with { type: 'json' };
import sapporo from './sapporo.json' with { type: 'json' };
import shirakawa from './shirakawa.json' with { type: 'json' };
import shibuya from './shibuya.json' with { type: 'json' };
import tokyotower from './tokyotower.json' with { type: 'json' };
import yanaka from './yanaka.json' with { type: 'json' };

// Every place with a street map of its own. Street plans and house outlines: (c) OpenStreetMap contributors, ODbL.
export const AREAS: Record<string, AreaMap> = Object.fromEntries([shibuya, kabukicho, ginza, akihabara, tokyotower, asakusa, yanaka, denenchofu, minatomirai, daikoku, kamakura, fujiyoshida, magome, gion, dotonbori, himeji, onomichi, nakasu, ginzan, kakunodate, sapporo, shirakawa, kanazawa, matsumoto, kawagoe].map((m) => [m.name, m as unknown as AreaMap]));
