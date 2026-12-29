import type * as THREE from 'three/webgpu';
import { here } from '../world/night.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
/** what three.js calls them: look at nothing, or only at what all objects share */
const NOTHING = 0, SHARED = 1;

/** What an object looked like when it was last looked at closely. */
interface Seen { stamp: number; s0: number; x: number; z: number; a: number; c: number; town: boolean; gone: number; textures: Any[]; versions: number[] }

/**
 * Houses, signs and trees stand still, but three.js looks through all their settings again for every picture as soon as
 * a material has a look of its own. With 500 objects a picture that is half of the time the processor has.
 * Meshes that carry `userData.stamp` are only looked at again when something about them did change:
 * new numbers were poured in (stamp), they were put somewhere else, or one of their pictures is new.
 * Everything else a look reads must sit in renderGroup, which is handed over once per picture. `check` finds what does not.
 */
export function standStill(renderer: THREE.WebGPURenderer): { on: boolean; check: Map<string, number> | null; skipped: number } {
  const nodes = (renderer as Any)._nodes, state = { on: true, check: null as Map<string, number> | null, skipped: 0 };
  if (!nodes?.needsRefresh) return state;
  const usual = nodes.needsRefresh.bind(nodes) as (ro: Any) => number;
  /** the first of its kind in every picture hands over what they share */
  const kinds = new WeakMap<object, number>();
  const same = (ro: Any, stamp: number): boolean => {
    const o = ro.object, m = o.matrixWorld.elements, s: Seen | undefined = ro.seenStill, s0 = o.userData.s0 ?? 0, gone = ro._geometries.attributes.disposeVersion;
    if (s && s.stamp === stamp && s.s0 === s0 && s.x === m[12] && s.z === m[14] && s.a === m[0] && s.c === m[8] && s.town === here.town && s.gone === gone) {
      let k = 0; for (; k < s.textures.length; k++) if (s.textures[k].value?.version !== s.versions[k]) break;
      if (k === s.textures.length) return true;
    }
    const t = s?.textures ?? [], v = s?.versions ?? [];
    if (!s) for (const g of ro.getBindings()) for (const b of g.bindings) if (b.isSampledTexture && b.textureNode) t.push(b.textureNode);
    for (let k = 0; k < t.length; k++) v[k] = t[k].value?.version;
    ro.seenStill = { stamp, s0, x: m[12], z: m[14], a: m[0], c: m[8], town: here.town, gone, textures: t, versions: v } satisfies Seen;
    return false;
  };
  nodes.needsRefresh = (ro: Any): number => {
    const stamp = ro.object.userData.stamp as number | undefined;
    if (stamp === undefined || !state.on) return usual(ro);
    if (!same(ro, stamp)) { if (state.check) for (const g of ro.getBindings()) for (const b of g.bindings) b.stillWas = undefined; return usual(ro); }
    if (state.check) audit(nodes, ro, state.check);
    state.skipped++;
    const kind = ro.getNodeBuilderState(), id = nodes.getNodeFrameForRender(ro).renderId;
    if (kinds.get(kind) === id) return NOTHING;
    kinds.set(kind, id); return SHARED;
  };
  return state;
}

/** Tests only: was there something that should have been handed over after all? */
function audit(nodes: Any, ro: Any, found: Map<string, number>): void {
  nodes.updateForRender(ro);
  for (const g of ro.getBindings()) for (const b of g.bindings) if (b.isNodeUniformsGroup && !b.groupNode.shared) b.uniforms.forEach((u: Any, i: number) => {
    const now = u.nodeUniform?.node?.value, had = ((b.stillWas ??= [])[i] ??= []) as number[], list: number[] = typeof now === 'number' ? [now] : now?.toArray ? now.toArray() : now?.elements ? [...now.elements] : [];
    if (had.length && list.some((v, k) => v !== had[k])) { const k = `${ro.material.name || ro.material.type} ${u.nodeUniform.name} ${u.nodeUniform.type} ${u.nodeUniform.node?.type ?? ''}`; found.set(k, (found.get(k) ?? 0) + 1); }
    b.stillWas[i] = list;
  });
}
