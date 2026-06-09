import type { ModelInfo, ModelVariant } from '../types.js';

/**
 * Manages ONNX model session lifecycle.
 */
export class SessionManager {
  private session: any = null;
  private modelInfo: ModelInfo | null = null;
  private modelPath: string;
  private modelVariant: ModelVariant;

  constructor(modelPath: string, variant: ModelVariant = 'standard') {
    this.modelPath = modelPath;
    this.modelVariant = variant;
  }

  async initialize(): Promise<void> {
    const ort = await import('onnxruntime-node');
    this.session = await ort.InferenceSession.create(this.modelPath, {
      executionProviders: ['cpu'],
      intraOpNumThreads: 2,
      graphOptimizationLevel: 'all',
    });
    this.modelInfo = {
      id: `veritext-${this.modelVariant}-v1`,
      variant: this.modelVariant,
      version: '1.0.0',
      accuracy: this.getExpectedAccuracy(),
      sizeBytes: 0,
      quantization: 'int8',
      description: `VeriText ${this.modelVariant} detection model`,
    };
  }

  async run(inputIds: number[], attentionMask: number[], seqLen: number): Promise<Float32Array> {
    if (!this.session) throw new Error('Session not initialized');
    const ort = await import('onnxruntime-node');
    const tIds = new ort.Tensor('int64', BigInt64Array.from(inputIds.map(Number)), [1, seqLen]);
    const tMask = new ort.Tensor('int64', BigInt64Array.from(attentionMask.map(Number)), [1, seqLen]);
    const results = await this.session.run({ input_ids: tIds, attention_mask: tMask });
    return results.logits.data as Float32Array;
  }

  getModelInfo(): ModelInfo | null { return this.modelInfo; }
  isReady(): boolean { return this.session !== null; }

  async dispose(): Promise<void> {
    if (this.session) { try { await this.session.release(); } catch { /* */ } this.session = null; }
  }

  private getExpectedAccuracy(): number {
    return this.modelVariant === 'tiny' ? 0.88 : this.modelVariant === 'full' ? 0.96 : 0.94;
  }
}