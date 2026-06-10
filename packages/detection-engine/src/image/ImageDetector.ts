/**
 * AI Image Detection Module
 *
 * Detects whether images are AI-generated using a hybrid approach:
 * - Cloud API (Hive AI) for highest accuracy
 * - Local ONNX ResNet-50 classifier as offline fallback
 * - C2PA/Exif metadata check as free pre-filter
 */

import type { ImagePayload, ImageDetectionResult } from '../types.js';

/** Configuration for image detection */
export interface ImageDetectionConfig {
  /** API key for Hive AI (optional, used for cloud detection) */
  hiveApiKey?: string;
  /** Path to local ONNX model */
  localModelPath?: string;
  /** Confidence threshold for cloud API */
  cloudThreshold?: number;
  /** Confidence threshold for local model */
  localThreshold?: number;
  /** Prefer cloud detection */
  preferCloud?: boolean;
}

const DEFAULT_CONFIG: ImageDetectionConfig = {
  cloudThreshold: 0.5,
  localThreshold: 0.5,
  preferCloud: true,
};

/**
 * AI Image Detector — hybrid cloud + local detection.
 */
export class ImageDetector {
  private config: ImageDetectionConfig;
  private localSession: any = null;

  constructor(config: ImageDetectionConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize the detector (load local ONNX model if available).
   */
  async initialize(): Promise<void> {
    if (!this.config.preferCloud && this.config.localModelPath) {
      try {
        const ort = await import('onnxruntime-node');
        this.localSession = await ort.InferenceSession.create(
          this.config.localModelPath,
          { executionProviders: ['cpu'], graphOptimizationLevel: 'all' }
        );
      } catch {
        console.warn('⚠️ Local image model not available, falling back to cloud');
      }
    }
  }

  /**
   * Detect if a single image is AI-generated.
   */
  async detect(image: ImagePayload): Promise<ImageDetectionResult> {
    // 1. Try metadata/C2PA pre-filter (free, instant)
    const metadataResult = await this.checkMetadata(image);
    if (metadataResult) return metadataResult;

    // 2. Try cloud API (preferred)
    if (this.config.preferCloud && this.config.hiveApiKey) {
      try {
        return await this.detectWithCloud(image);
      } catch {
        // Fall through to local
      }
    }

    // 3. Fallback to local ONNX model
    if (this.localSession) {
      return await this.detectWithLocal(image);
    }

    // 4. No detection possible
    return {
      index: image.index,
      isAIGenerated: false,
      confidence: 0,
      method: 'metadata-only',
    };
  }

  /**
   * Check C2PA / Exif metadata for generator signatures.
   */
  private async checkMetadata(image: ImagePayload): Promise<ImageDetectionResult | null> {
    // C2PA and Exif metadata check — we decode the base64 and look for known markers
    // This is a best-effort pre-filter that catches obvious cases
    const decoded = Buffer.from(image.data, 'base64');
    const header = decoded.slice(0, Math.min(decoded.length, 4096)).toString('utf-8');

    if (header.includes('c2pa') || header.includes('dalle') || header.includes('openai')) {
      return {
        index: image.index,
        isAIGenerated: true,
        confidence: 0.85,
        generatorProbabilities: { dallE: 0.8, midjourney: 0.05, stableDiffusion: 0.05, unknown: 0.1 },
        method: 'metadata-only',
      };
    }
    return null;
  }

  /**
   * Detect using Hive AI cloud API.
   */
  private async detectWithCloud(image: ImagePayload): Promise<ImageDetectionResult> {
    const response = await fetch('https://api.thehive.ai/api/v2/task/sync', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${this.config.hiveApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: image.data,  // base64
        mime_type: image.mimeType,
      }),
    });

    if (!response.ok) {
      throw new Error(`Hive AI API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const status = data?.status ?? 'unknown';
    const score = data?.output?.classes?.[0]?.score ?? 0;
    const label = data?.output?.classes?.[0]?.class ?? 'unknown';

    return {
      index: image.index,
      isAIGenerated: label === 'ai_generated',
      confidence: score,
      method: 'cloud-hive',
    };
  }

  /**
   * Detect using local ONNX ResNet-50 classifier.
   */
  private async detectWithLocal(image: ImagePayload): Promise<ImageDetectionResult> {
    if (!this.localSession) {
      throw new Error('Local model not initialized');
    }

    const ort = await import('onnxruntime-node');
    const decoded = Buffer.from(image.data, 'base64');
    const tensor = new ort.Tensor('float32', new Float32Array(decoded), [1, 3, 224, 224]);

    const results = await this.localSession.run({ input: tensor });
    const logits = results.logits.data as Float32Array;
    const probability = 1 / (1 + Math.exp(-logits[0])); // sigmoid

    return {
      index: image.index,
      isAIGenerated: probability > (this.config.localThreshold ?? 0.5),
      confidence: probability,
      method: 'local-onnx',
    };
  }

  /**
   * Detect multiple images at once.
   */
  async detectBatch(images: ImagePayload[]): Promise<ImageDetectionResult[]> {
    return Promise.all(images.map((img) => this.detect(img)));
  }

  /**
   * Clean up resources.
   */
  async dispose(): Promise<void> {
    if (this.localSession) {
      try { await this.localSession.release(); } catch { /* ignore */ }
      this.localSession = null;
    }
  }
}

export { ImageDetectionConfig };