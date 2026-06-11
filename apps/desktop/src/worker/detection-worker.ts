/**
 * Detection Worker Thread
 * Runs in a Node.js worker_threads context.
 * Loads the @veritext/detection-engine and handles detection requests
 * from the main process via message passing.
 */

import { parentPort, workerData } from 'worker_threads';
import { DetectionEngine } from '@veritext/detection-engine';
import type {
  DetectionConfig,
  ModelVariant,
} from '@veritext/detection-engine';

interface WorkerInitData {
  modelVariant?: ModelVariant;
  modelPath?: string;
  maxSequenceLength?: number;
}

interface WorkerRequest {
  type: 'init' | 'detect' | 'isReady' | 'getModelInfo' | 'dispose';
  payload?: unknown;
  requestId: string;
}

interface WorkerResponse {
  type: 'init' | 'detect' | 'isReady' | 'getModelInfo' | 'dispose' | 'error';
  payload?: unknown;
  requestId: string;
  error?: string;
}

// Engine instance — initialized once
let engine: DetectionEngine | null = null;

/**
 * Send a response back to the main thread.
 */
function respond(response: WorkerResponse): void {
  if (parentPort) {
    parentPort.postMessage(response);
  }
}

/**
 * Handle incoming messages from the main thread.
 */
if (parentPort) {
  parentPort.on('message', async (request: WorkerRequest) => {
    try {
      switch (request.type) {
        case 'init':
          await handleInit(request);
          break;
        case 'detect':
          await handleDetect(request);
          break;
        case 'isReady':
          respond({
            type: 'isReady',
            payload: engine?.isReady() ?? false,
            requestId: request.requestId,
          });
          break;
        case 'getModelInfo':
          respond({
            type: 'getModelInfo',
            payload: engine?.getModelInfo() ?? null,
            requestId: request.requestId,
          });
          break;
        case 'dispose':
          await handleDispose(request);
          break;
        default:
          respond({
            type: 'error',
            error: `Unknown request type: ${request.type}`,
            requestId: request.requestId,
          });
      }
    } catch (err) {
      respond({
        type: 'error',
        error: err instanceof Error ? err.message : String(err),
        requestId: request.requestId,
      });
    }
  });
}

/**
 * Initialize the detection engine with the given config.
 */
async function handleInit(request: WorkerRequest): Promise<void> {
  const data = request.payload as WorkerInitData | undefined;

  const config: DetectionConfig = {
    modelVariant: data?.modelVariant ?? 'standard',
    modelPath: data?.modelPath,
    maxSequenceLength: data?.maxSequenceLength ?? 256,
  };

  engine = new DetectionEngine(config);
  await engine.initialize();

  respond({
    type: 'init',
    payload: {
      ready: true,
      modelVariant: config.modelVariant,
      maxSequenceLength: config.maxSequenceLength,
    },
    requestId: request.requestId,
  });
}

/**
 * Run detection on the provided text.
 */
async function handleDetect(request: WorkerRequest): Promise<void> {
  if (!engine) {
    respond({
      type: 'error',
      error: 'Detection engine not initialized. Send init first.',
      requestId: request.requestId,
    });
    return;
  }

  const payload = request.payload as { text: string } | undefined;
  if (!payload?.text) {
    respond({
      type: 'error',
      error: 'No text provided for detection.',
      requestId: request.requestId,
    });
    return;
  }

  const result = await engine.detect(payload.text);

  respond({
    type: 'detect',
    payload: result,
    requestId: request.requestId,
  });
}

/**
 * Dispose of the detection engine.
 */
async function handleDispose(request: WorkerRequest): Promise<void> {
  if (engine) {
    await engine.dispose();
    engine = null;
  }

  respond({
    type: 'dispose',
    payload: { disposed: true },
    requestId: request.requestId,
  });
}

// If init data was passed via workerData, auto-initialize
const initData = workerData as WorkerInitData | undefined;
if (initData) {
  handleInit({
    type: 'init',
    payload: initData,
    requestId: 'auto-init',
  }).catch((err) => {
    console.error('[DetectionWorker] Auto-init failed:', err);
  });
}