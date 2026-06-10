/**
 * DetectionEngine — main orchestrator for text detection, image detection, and OCR.
 */

import { SessionManager } from './model/index.js';
import { SentenceSplitter, RobertaTokenizer } from './processing/index.js';
import { ScoringEngine } from './scoring/index.js';
import { ImageDetector } from './image/index.js';
import { OCREngine } from './ocr/index.js';

import type { DetectionResult, DetectionConfig, ModelVariant, ImagePayload, ThresholdConfig } from './types.js';
import { DEFAULT_THRESHOLDS } from './types.js';

/**
 * Main detection engine orchestrator.
 */
export class DetectionEngine {
  private sessionManager!: SessionManager;
  private splitter: SentenceSplitter;
  private tokenizer: RobertaTokenizer;
  private scoring: ScoringEngine;
  private imageDetector: ImageDetector;
  private ocrEngine: OCREngine;
  private modelVariant: ModelVariant;
  private maxSequenceLength: number;
  private initialized = false;

  constructor(config: DetectionConfig = {}) {
    this.modelVariant = config.modelVariant ?? 'standard';
    this.maxSequenceLength = config.maxSequenceLength ?? 256;
    const t: ThresholdConfig = { ...DEFAULT_THRESHOLDS, ...config.thresholds };
    const modelPath = config.modelPath ?? this.getDefaultModelPath();
    this.sessionManager = new SessionManager(modelPath, this.modelVariant);
    this.splitter = new SentenceSplitter('en');
    this.tokenizer = new RobertaTokenizer(this.maxSequenceLength);
    this.scoring = new ScoringEngine(t);
    this.imageDetector = new ImageDetector();
    this.ocrEngine = new OCREngine();
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await this.sessionManager.initialize();
    await this.tokenizer.initialize();
    await this.imageDetector.initialize();
    await this.ocrEngine.initialize();
    this.initialized = true;
  }

  /**
   * Run text detection on raw text.
   */
  async detectText(text: string): Promise<DetectionResult> {
    const start = performance.now();
    if (!this.initialized) throw new Error('Engine not initialized');
    const sentences = this.splitter.split(text);
    if (!sentences.length) return this.emptyResult(start);
    const scores = await this.scoring.scoreSentences(sentences, async (txt) => {
      const enc = this.tokenizer.encode(txt);
      return this.sessionManager.run(enc.inputIds, enc.attentionMask, enc.sequenceLength);
    });
    return this.scoring.aggregate(scores, this.modelVariant, Math.round(performance.now() - start));
  }

  /**
   * Detect AI-generated images.
   */
  async detectImage(image: ImagePayload) {
    if (!this.initialized) await this.initialize();
    return this.imageDetector.detect(image);
  }

  /**
   * Detect multiple images.
   */
  async detectImages(images: ImagePayload[]) {
    if (!this.initialized) await this.initialize();
    return this.imageDetector.detectBatch(images);
  }

  /**
   * Extract text from image via OCR.
   */
  async ocrImage(image: ImagePayload) {
    if (!this.initialized) await this.initialize();
    return this.ocrEngine.extractText(image);
  }

  /**
   * OCR multiple images.
   */
  async ocrImages(images: ImagePayload[]) {
    if (!this.initialized) await this.initialize();
    return this.ocrEngine.extractBatch(images);
  }

  /**
   * Full pipeline: OCR images then detect text in OCR results + detect AI images.
   */
  async detectFull(text: string, images: ImagePayload[] = []): Promise<DetectionResult> {
    const start = performance.now();
    if (!this.initialized) throw new Error('Engine not initialized');

    // 1. Text detection
    const sentences = this.splitter.split(text);
    const scores = sentences.length ? await this.scoring.scoreSentences(sentences, async (txt) => {
      const enc = this.tokenizer.encode(txt);
      return this.sessionManager.run(enc.inputIds, enc.attentionMask, enc.sequenceLength);
    }) : [];

    // 2. Image detection + OCR
    const [imageResults, ocrResults] = await Promise.all([
      images.length ? this.imageDetector.detectBatch(images) : Promise.resolve([]),
      images.length ? this.ocrEngine.extractBatch(images) : Promise.resolve([]),
    ]);

    // 3. Feed OCR text back through text detector
    const ocrSentences: SentenceScore[] = [];
    for (const ocr of ocrResults) {
      if (ocr.extractedText.length > 20) {
        const ocrSents = this.splitter.split(ocr.extractedText);
        const ocrScores = await this.scoring.scoreSentences(ocrSents, async (txt) => {
          const enc = this.tokenizer.encode(txt);
          return this.sessionManager.run(enc.inputIds, enc.attentionMask, enc.sequenceLength);
        });
        ocrSentences.push(...ocrScores);
      }
    }

    const allScores = [...scores, ...ocrSentences];
    const result = this.scoring.aggregate(allScores, this.modelVariant, Math.round(performance.now() - start));
    result.images = imageResults;
    result.ocrTexts = ocrResults;
    return result;
  }

  isReady(): boolean { return this.initialized && this.sessionManager.isReady(); }
  getThresholds(): ThresholdConfig { return this.scoring.getThresholds(); }
  calibrate(thresholds: ThresholdConfig): void { this.scoring.updateThresholds(thresholds); }

  async dispose(): Promise<void> {
    await this.sessionManager.dispose();
    await this.imageDetector.dispose();
    await this.ocrEngine.dispose();
    this.initialized = false;
  }

  private emptyResult(start: number): DetectionResult {
    return { summary: { overallScore: 0, highConfidenceCount: 0, mediumConfidenceCount: 0, uncertainCount: 0, humanCount: 0, documentLabel: 'human', totalSentences: 0 }, sentences: [], images: [], ocrTexts: [], method: 'local-onnx', modelVariant: this.modelVariant, inferenceTimeMs: Math.round(performance.now() - start), modelVersion: '1.0.0' };
  }

  private getDefaultModelPath(): string {
    return new URL(`../models/veritext-${this.modelVariant}.onnx`, import.meta.url).pathname;
  }
}

export * from './types.js';