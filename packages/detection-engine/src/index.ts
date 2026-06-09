/**
 * DetectionEngine — main orchestrator that wires together the full pipeline:
 *   Text → Sentence Splitting → Tokenization → ONNX Inference → Scoring → Calibration → Result
 */

import { SessionManager } from './model/index.js';
import { SentenceSplitter, RobertaTokenizer } from './processing/index.js';
import { ScoringEngine } from './scoring/index.js';

import type {
  DetectionResult,
  DetectionConfig,
  ModelVariant,
  Sentence,
  ThresholdConfig,
} from './types.js';
import { DEFAULT_THRESHOLDS } from './types.js';

/**
 * Main detection engine class.
 * Coordinates the full pipeline from raw text to scored per-sentence results.
 */
export class DetectionEngine {
  private sessionManager: SessionManager;
  private splitter: SentenceSplitter;
  private tokenizer: RobertaTokenizer;
  private scoring: ScoringEngine;
  private modelVariant: ModelVariant;
  private maxSequenceLength: number;
  private enableFeatures: boolean;
  private initialized = false;

  constructor(config: DetectionConfig = {}) {
    this.modelVariant = config.modelVariant ?? 'standard';
    this.maxSequenceLength = config.maxSequenceLength ?? 256;
    this.enableFeatures = config.enableFeatures ?? true;

    const thresholds: ThresholdConfig = {
      humanThreshold: config.thresholds?.humanThreshold ?? DEFAULT_THRESHOLDS.humanThreshold,
      likelyAiThreshold: config.thresholds?.likelyAiThreshold ?? DEFAULT_THRESHOLDS.likelyAiThreshold,
      aiThreshold: config.thresholds?.aiThreshold ?? DEFAULT_THRESHOLDS.aiThreshold,
      temperature: config.thresholds?.temperature ?? DEFAULT_THRESHOLDS.temperature,
    };

    const modelPath = config.modelPath ?? this.getDefaultModelPath();

    this.sessionManager = new SessionManager(modelPath, this.modelVariant);
    this.splitter = new SentenceSplitter('en');
    this.tokenizer = new RobertaTokenizer(this.maxSequenceLength);
    this.scoring = new ScoringEngine(thresholds);
  }

  /**
   * Initialize all components (ONNX session, tokenizer, etc.).
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    await this.sessionManager.initialize();
    await this.tokenizer.initialize();
    this.initialized = true;
  }

  /**
   * Run full detection pipeline on raw text.
   * This is the main entry point for the detection API.
   */
  async detect(text: string): Promise<DetectionResult> {
    const startTime = performance.now();

    if (!this.initialized) {
      throw new Error('DetectionEngine not initialized. Call initialize() first.');
    }

    // 1. Split into sentences
    const sentences = this.splitter.split(text);
    if (sentences.length === 0) {
      // Empty or no sentences detected
      return this.buildEmptyResult(startTime);
    }

    // 2. Score each sentence via the ONNX model
    const { sentences: scoredSentences, features } =
      await this.scoring.scoreSentences(sentences, async (sentenceText) => {
        // Tokenize
        const encoded = this.tokenizer.encode(sentenceText);

        // Run ONNX inference
        const logits = await this.sessionManager.run(
          encoded.inputIds,
          encoded.attentionMask,
          encoded.sequenceLength
        );

        return logits;
      }, this.enableFeatures);

    // 3. Aggregate into final result
    const inferenceTime = Math.round(performance.now() - startTime);
    const result = this.scoring.aggregate(
      scoredSentences,
      this.modelVariant,
      inferenceTime,
      features
    );

    return result;
  }

  /**
   * Get model metadata.
   */
  getModelInfo() {
    return this.sessionManager.getModelInfo();
  }

  /**
   * Check if the engine is ready for inference.
   */
  isReady(): boolean {
    return this.initialized && this.sessionManager.isReady();
  }

  /**
   * Get the current thresholds (for calibration inspection).
   */
  getThresholds(): ThresholdConfig {
    return this.scoring.getThresholds();
  }

  /**
   * Update thresholds after calibration.
   */
  calibrate(thresholds: ThresholdConfig): void {
    this.scoring.updateThresholds(thresholds);
  }

  /**
   * Clean up resources.
   */
  async dispose(): Promise<void> {
    await this.sessionManager.dispose();
    this.initialized = false;
  }

  /**
   * Build an empty result for documents with no detectable sentences.
   */
  private buildEmptyResult(startTime: number): DetectionResult {
    const inferenceTime = Math.round(performance.now() - startTime);
    return {
      summary: {
        overallScore: 0,
        highConfidenceCount: 0,
        mediumConfidenceCount: 0,
        uncertainCount: 0,
        humanCount: 0,
        documentLabel: 'human',
        totalSentences: 0,
      },
      sentences: [],
      method: 'local-onnx',
      modelVariant: this.modelVariant,
      inferenceTimeMs: inferenceTime,
      modelVersion: '1.0.0',
    };
  }

  /**
   * Get the default model path for the selected variant.
   */
  private getDefaultModelPath(): string {
    const basePath = new URL('../models/', import.meta.url).pathname;
    switch (this.modelVariant) {
      case 'tiny':
        return `${basePath}veritext-tiny.onnx`;
      case 'full':
        return `${basePath}veritext-full.onnx`;
      case 'standard':
      default:
        return `${basePath}veritext-standard.onnx`;
    }
  }
}

// Re-export all types from a single entry point
export * from './types.js';