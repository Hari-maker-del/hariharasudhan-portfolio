// The small amount of state the page and the 3D stage share.
import { idle, type Demo } from './runbook';
export const bus: { runbook: Demo; jump: ((i: number) => void) | null } = { runbook: idle, jump: null };
