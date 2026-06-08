/**
 * Model loader for ONNX runtime.
 * Manages ONNX model downloading, caching, and session creation.
 * Will be fully implemented once @veritext/detection-engine package is available.
 */

export type ModelVariant = 'tiny' | 'standard' | 'full';

interface ModelInfo {
  variant: ModelVariant;
  version: string;
  sizeBytes: number;
  checksum: string;
}

export class ModelLoader {
  private modelPath: string | null = null;
  private modelInfo: ModelInfo | null = null;
  private isLoaded = false;

  constructor() {
    this.modelPath = null;
  }

  /**
   * Load an ONNX model for detection
   */
  async loadModel(variant: ModelVariant = 'standard'): Promise<boolean> {
    console.log(`[ModelLoader] Loading ${variant} model...`);

    // MVP: Mock model loading
    // In production, this will:
    // 1. Check if model is cached on disk
    // 2. If not, download from CDN with progress
    // 3. Verify SHA-256 checksum
    // 4. Create ONNX Runtime session
    // 5. Cache session in memory

    this.modelInfo = {
      variant,
      version: '0.1.0',
      sizeBytes: variant === 'tiny' ? 15_000_000 : variant === 'standard' ? 45_000_000 : 500_000_000,
      checksum: 'pending',
    };

    this.isLoaded = true;
    console.log(`[ModelLoader] Model loaded: ${variant} v${this.modelInfo.version}`);
    return true;
  }

  isModelLoaded(): boolean {
    return this.isLoaded;
  }

  getModelInfo(): ModelInfo | null {
    return this.modelInfo;
  }
}