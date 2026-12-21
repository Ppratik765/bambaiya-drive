import type { NavGraphData } from '../map/types.ts';
import type { SignalLightState } from './types.ts';

export interface SignalRecord {
  readonly index: number;
  readonly nodeIndex: number;
  readonly x: number;
  readonly z: number;
  y: number;
  groundSnapped: boolean;
  readonly cycleS: number;
  readonly greenS: number;
  readonly amberS: number;
  readonly phaseOffsetS: number;
}

/**
 * Compute deterministic 2-axis signal phase (`axis = 0` for N/S approaches,
 * `axis = 1` for E/W approaches) so crossing traffic streams alternate safely
 * with an all-red clearance buffer.
 */
export function evaluateSignalState(
  sig: SignalRecord,
  simTimeSec: number,
  approachAxis: 0 | 1,
): SignalLightState {
  const cycle = Math.max(20, sig.cycleS);
  const halfCycle = cycle * 0.5;
  const amber = Math.min(5, Math.max(2, sig.amberS));
  const allRed = 2.0;
  const greenDur = Math.max(6, Math.min(sig.greenS, halfCycle - amber - allRed));

  const t = (((simTimeSec + sig.phaseOffsetS) % cycle) + cycle) % cycle;
  const axisStart = approachAxis === 0 ? 0 : halfCycle;
  const localT = (t - axisStart + cycle) % cycle;

  if (localT < greenDur) {
    return 'green';
  }
  if (localT < greenDur + amber) {
    return 'amber';
  }
  return 'red';
}

export function approachAxisFromDir(dx: number, dz: number): 0 | 1 {
  return Math.abs(dz) >= Math.abs(dx) ? 0 : 1;
}

export function buildSignalRecords(nav: NavGraphData): {
  readonly signals: SignalRecord[];
  readonly signalByNode: Map<number, SignalRecord>;
} {
  const signals: SignalRecord[] = [];
  const signalByNode = new Map<number, SignalRecord>();
  for (let i = 0; i < nav.signals.length; i += 1) {
    const raw = nav.signals[i]!;
    const rec: SignalRecord = {
      index: i,
      nodeIndex: raw[0],
      x: raw[1],
      z: raw[2],
      y: 0,
      groundSnapped: false,
      cycleS: raw[3] > 10 ? raw[3] : 90,
      greenS: raw[4] > 4 ? raw[4] : 38,
      amberS: raw[5] > 1 ? raw[5] : 4,
      phaseOffsetS: raw[6],
    };
    signals.push(rec);
    if (rec.nodeIndex >= 0) {
      signalByNode.set(rec.nodeIndex, rec);
    }
  }
  return { signals, signalByNode };
}
