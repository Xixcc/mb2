export interface Vec {
  x: number;
  y: number;
}

export type NodeKind = 'normal' | 'moving' | 'fragile';

export interface CoreNode {
  index: number;
  kind: NodeKind;
  x: number;
  y: number;
  baseX: number;
  amplitude: number;
  phase: number;
  broken: boolean;
}

export interface Pickup extends Vec {
  id: number;
  taken: boolean;
}

export interface Mine extends Vec {
  id: number;
}

export type Phase = 'orbit' | 'flight' | 'dead';
export type DeathCause = 'void' | 'mine' | 'lost';

export interface World {
  seed: number;
  time: number;
  phase: Phase;
  nodes: CoreNode[];
  shards: Pickup[];
  mines: Mine[];
  nextIndex: number;
  nextId: number;

  spark: Vec;
  velocity: Vec;
  current: number;
  angle: number;
  spin: 1 | -1;
  radius: number;
  orbitTime: number;
  flightTime: number;

  voidY: number;
  score: number;
  captures: number;
  combo: number;
  maxCombo: number;
  perfects: number;
  feverLeft: number;
  fevers: number;
  collected: number;
  deathCause: DeathCause | null;
  revived: boolean;
}

export type GameEvent =
  | { type: 'release' }
  | { type: 'capture'; node: number; points: number; perfect: boolean; combo: number; x: number; y: number }
  | { type: 'fever' }
  | { type: 'shard'; x: number; y: number }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'break'; x: number; y: number }
  | { type: 'death'; cause: DeathCause; x: number; y: number };
