import type * as THREE from 'three/webgpu';
import { LANES, LANE_WIDTH } from '../sim/road.ts';

const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Knows where water stands on the road: the same sum as in the asphalt shader (surface.ts, "water"), read from the same picture. */
export class Puddles {
  private px: Uint8ClampedArray | null = null; private w = 0; private h = 0;
  constructor(wear: THREE.Texture) {
    const image = wear.image as HTMLImageElement | undefined; if (!image?.width) return;
    const c = document.createElement('canvas'); this.w = c.width = 512; this.h = c.height = 512;
    const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return;
    g.drawImage(image, 0, 0, 512, 512); this.px = g.getImageData(0, 0, 512, 512).data;
  }
  private read(u: number, v: number, channel: number): number {
    const x = Math.floor((u - Math.floor(u)) * this.w) % this.w, y = Math.floor((v - Math.floor(v)) * this.h) % this.h;
    return this.px![(y * this.w + x) * 4 + channel] / 255;
  }
  /** 0 dry .. 1 deep, at metre s, d across, for this much water on the road */
  depth(s: number, d: number, wet: number): number {
    if (!this.px) return 0;
    const edge = (LANES * LANE_WIDTH) / 2, off = d + LANE_WIDTH * (20 + LANES / 2), inLane = off - Math.floor(off / LANE_WIDTH) * LANE_WIDTH - LANE_WIDTH / 2;
    const track = Math.abs(d) < edge ? 1 - ease(0.08, 0.5, Math.abs(Math.abs(inLane) - 0.8)) : 0, gutter = ease(edge + 0.1, edge + 0.95, Math.abs(d));
    const low = this.read((s * 0.8 + d * 0.3) / 61, (d * -0.8) / 37, 2) * 0.6 + this.read(d / 9, s / 9, 1) * 0.26 + track * 0.1 + gutter * 0.2 + this.read(d / 7 + 0.37, s / 150 + 0.37, 2) * 0.12;
    return ease(0.66, 0.88, low + wet * 0.2 - 0.12);
  }
}
