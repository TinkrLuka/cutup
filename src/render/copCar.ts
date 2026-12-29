import type { Sort } from './rx7.ts';
import type { Tools } from './rx7Materials.ts';

// The police RX-7. Same surfaces and numbers as the model's own viewer, on top of the materials it shares with the orange car.
const base = `${import.meta.env.BASE_URL}cop/`;
export const COP: Sort = {
  base, bytes: 5_183_236, middle: 0.04, lamp: 'taillamp', same: { silverdark: 'steel', lampcover2: 'lampglass', tailamber: 'amber', wheelcap: 'gloss', lampdark: 'dark', ledhouse: 'lampribs', lens_redrib: 'redlens', speaker: 'lampwhite' }, drop: /^decal_(gtr|nismo)$/, // no real makers' names
  look: {
    base, own: /^(kanji|plate|police|police_badge|police_rear|ribs|tire)$/, without: /^(badge|banner|nos|seat|spoke|tire_f|tire_r|veil|lens_fog|lens_marker|plate_front|plate_rear)$/,
    make: ({ solid, pane, decal, tex, v }: Tools) => ({
      white: solid({ color: 0xdde2e8, roughness: 0.5, specularIntensity: 0.25, clearcoat: 1, clearcoatRoughness: 0.025 }),
      orangeshade: solid({ color: 0x2c2f33, roughness: 0.6 }),
      lampribs: solid({ emissive: 0x202327, color: 0xd6dce1, metalness: 0.6, roughness: 0.24, normalMap: tex('ribs', false, 3), normalScale: v(0.8) }),
      lampwhite: solid({ color: 0xd5d9dd, metalness: 0.2, roughness: 0.3 }),
      wheel: solid({ color: 0x5a595c, metalness: 0.92, roughness: 0.34 }), wheellip: solid({ color: 0xb4aea6, metalness: 1, roughness: 0.2 }),
      lens_red: solid({ color: 0xc4060c, roughness: 0.04, transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x240002 }),
      flash_red: solid({ color: 0x700804, emissive: 0xff1c08, emissiveIntensity: 0, roughness: 0.4 }), flash_blue: solid({ color: 0x101c70, emissive: 0x2450ff, emissiveIntensity: 0, roughness: 0.4 }),
      led: solid({ color: 0xffffff, emissive: 0xdfe6f0, emissiveIntensity: 3, roughness: 0.3 }), ledlens: pane(0.1, 0.03),
      lampglass: solid({ color: 0x8b97a2, metalness: 0.2, roughness: 0.03 }),
      taillamp: solid({ color: 0xc01410, emissive: 0x4a0402, roughness: 0.2 }),
      plate: solid({ map: tex('plate', true), roughness: 0.4 }), caliper: solid({ color: 0x242527, metalness: 0.5, roughness: 0.45 }), burnt: solid({ color: 0x141312, metalness: 0.8, roughness: 0.5 }),
      smoke: pane(0.4, 0.02), glass_front: pane(0.7, 0), glass_side: pane(0.55, 0), glass_rear: pane(0.55, 0.01),
      decal_badge: decal('police_badge', { roughness: 0.3, metalness: 0.35 }), decal_police: decal('police', { roughness: 0.35 }), decal_policer: decal('police_rear', { roughness: 0.35 }), decal_kanji: decal('kanji', { roughness: 0.6 }),
      decal_tire: decal('tire', { roughness: 0.8 }),
    }),
  },
};
