import type { TileFileKind } from '../contracts/types.ts';
import type { InstanceBufferData } from '../core/worldInterfaces.ts';
import {
  collectGlbTransferables,
  collectInstanceTransferables,
  parseBdinBuffer,
  parseGlbBuffer,
  type DecodedGlbResult,
  type MeshoptDecodeAdapter,
} from './tileBinaryDecoders.ts';

export interface WorkerDecodeRequest {
  readonly id: number;
  readonly kind: 'glb' | 'bdin';
  readonly fileKind: TileFileKind;
  readonly tx: number;
  readonly tz: number;
  readonly tileSizeM: number;
  readonly buffer: ArrayBuffer;
}

export type WorkerDecodeResponse =
  | {
      readonly id: number;
      readonly ok: true;
      readonly kind: 'glb';
      readonly fileKind: TileFileKind;
      readonly decodeMs: number;
      readonly result: DecodedGlbResult;
    }
  | {
      readonly id: number;
      readonly ok: true;
      readonly kind: 'bdin';
      readonly fileKind: TileFileKind;
      readonly decodeMs: number;
      readonly result: InstanceBufferData;
    }
  | {
      readonly id: number;
      readonly ok: false;
      readonly error: string;
    };

interface WorkerScopeLike {
  onmessage: ((event: MessageEvent<WorkerDecodeRequest>) => void) | null;
  postMessage: (message: WorkerDecodeResponse, transfer?: Transferable[]) => void;
}

let meshoptPromise: Promise<MeshoptDecodeAdapter> | null = null;

async function getMeshoptDecoder(): Promise<MeshoptDecodeAdapter> {
  if (!meshoptPromise) {
    meshoptPromise = import('meshoptimizer').then(async (mod) => {
      await mod.MeshoptDecoder.ready;
      return mod.MeshoptDecoder;
    });
  }
  return meshoptPromise;
}

const workerScope = globalThis as unknown as Partial<WorkerScopeLike>;

if (typeof workerScope.postMessage === 'function') {
  workerScope.onmessage = (event: MessageEvent<WorkerDecodeRequest>) => {
    void handleWorkerRequest(event.data, workerScope as WorkerScopeLike);
  };
}

async function handleWorkerRequest(
  req: WorkerDecodeRequest,
  scope: WorkerScopeLike,
): Promise<void> {
  const start = performance.now();
  try {
    if (req.kind === 'bdin') {
      const result = parseBdinBuffer(req.buffer);
      const transfer = collectInstanceTransferables(result);
      scope.postMessage(
        {
          id: req.id,
          ok: true,
          kind: 'bdin',
          fileKind: req.fileKind,
          decodeMs: performance.now() - start,
          result,
        },
        transfer,
      );
      return;
    }

    const meshopt = await getMeshoptDecoder();
    const result = await parseGlbBuffer(req.buffer, meshopt, req.tx, req.tz, req.tileSizeM);
    const transfer = collectGlbTransferables(result);
    scope.postMessage(
      {
        id: req.id,
        ok: true,
        kind: 'glb',
        fileKind: req.fileKind,
        decodeMs: performance.now() - start,
        result,
      },
      transfer,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    scope.postMessage({
      id: req.id,
      ok: false,
      error: message,
    });
  }
}
