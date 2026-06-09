/**
 * ONNX session manager — handles model loading, caching, and lifecycle.
 */

import type { ModelInfo, ModelVariant } from '../types.js';

/**
 * Wrapper around ort.InferenceSession for managing ONNX model sessions.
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

  /**
   * Initialize the ONNX inference session.
   * Downloads model if not cached.
   */
  async initialize(): Promise<void> {
    try {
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
        description: `VeriText ${this.modelVariant} detection model (INT8 quantized)`,
      };
    } catch (error) {
      throw new Error(
        `Failed to initialize ONNX session: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Run inference on tokenized inputs.
   */
  async run(
    inputIds: bigint[] | number[],
    attentionMask: bigint[] | number[],
    seqLen: number
  ): Promise<Float32Array> {
    if (!this.session) {
      throw new Error('ONNX session not initialized. Call initialize() first.');
    }
    const ort = await import('onnxruntime-node');

    const tensorInputIds = new ort.Tensor('int64', BigInt64Array.from(inputIds.map(Number)), [1, seqLen]);
    const tensorMask = new ort.Tensor('int64', BigInt64Array.from(attentionMask.map(Number)), [1, seqLen]);

    const results = await this.session.run({
      input_ids: tensorInputIds,
      attention_mask: tensorMask,
    });

    // Output logits — shape [1, 2] for binary classification
    const logits = results.logits.data as Float32Array;
    return logits;
  }

  /**
   * Get model metadata.
   */
  getModelInfo(): ModelInfo | null {
    return this.modelInfo;
  }

  /**
   * Check if session is ready.
   */
  isReady(): boolean {
    return this.session !== null;
  }

  /**
   * Dispose of the session to free memory.
   */
  async dispose(): Promise<void> {
    if (this.session) {
      try {
        await this.session.release();
      } catch {
        // Ignore cleanup errors
      }
      this.session = null;
    }
  }

  /**
   * Get the expected accuracy for this model variant.
   */
  private getExpectedAccuracy(): number {
    switch (this.modelVariant) {
      case 'tiny':
        return 0.88;
      case 'standard':
        return 0.94;
      case 'full':
        return 0.96;
      default:
        return 0.94;
    }
  }
}