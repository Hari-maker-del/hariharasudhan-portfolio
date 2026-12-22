// Where the visitor is on the line, shared by every 3D piece. Mutated once per frame, never re-rendered.
import { Color, Vector3 } from 'three';
import { scenes } from '../content';

export const S = 34;              // size of the kolam in world units
export const CR = 1.09 * S;       // distance from the kolam's centre to each world
export const ANGLE = Math.PI / 4;

export const coarse = matchMedia('(pointer: coarse)').matches;
const nav = navigator as Navigator & { deviceMemory?: number };
export const low = coarse || (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;

export const at = {
  goal: 0, p: 0,
  /** travelling from scene a to scene b, t in 0..1 */
  a: 0, b: 0, t: 0,
  fly: null as null | { from: number; to: number; t: number },
  /** how present each world is, 0..1 */
  vis: scenes.map((_, i): number => (i ? 0 : 1)),
  time: 0,
  line: new Color(scenes[0].line),
  pointer: new Vector3(0, 0, 999), px: 0, py: 0, pointed: 0 as number,
  narrow: innerWidth < 860,
};

export const place = (k: number): [number, number, number] => [Math.cos(k * ANGLE) * CR, 0, Math.sin(k * ANGLE) * CR];
/** Turns a world so its front faces the camera, which stands on the inside of the ring */
export const facing = (k: number) => -k * ANGLE - Math.PI / 2;
export const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
