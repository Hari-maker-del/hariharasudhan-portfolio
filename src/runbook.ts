// The Approve / Skip demo. It only moves a pointer through a list: no command is ever executed.
// Steps are the repo's own sample-maintenance.md; the risky list is from its README.
export const steps = ['pwd', 'ls', 'mkdir backup', 'echo "Backup Created"', 'rm old.log', 'whoami', 'date'];
const risky = ['rm', 'shutdown', 'reboot', 'kill', 'sudo', 'chmod', 'systemctl stop', 'format'];
export const isRisky = (cmd: string) => risky.some(r => new RegExp(`\\b${r}\\b`).test(cmd.toLowerCase()));

export type Result = 'passed' | 'approved' | 'skipped';
export interface Demo { status: 'idle' | 'running' | 'waiting' | 'done'; at: number; results: Result[] }
export type Action = 'start' | 'tick' | 'approve' | 'skip';

export const idle: Demo = { status: 'idle', at: 0, results: [] };

const enter = (at: number, results: Result[]): Demo =>
  at >= steps.length ? { status: 'done', at: steps.length, results } : { status: isRisky(steps[at]) ? 'waiting' : 'running', at, results };

export function demo(s: Demo, a: Action): Demo {
  if (a === 'start') return enter(0, []);
  if (a === 'tick' && s.status === 'running') return enter(s.at + 1, [...s.results, 'passed']);
  if ((a === 'approve' || a === 'skip') && s.status === 'waiting') return enter(s.at + 1, [...s.results, a === 'approve' ? 'approved' : 'skipped']);
  return s;
}
