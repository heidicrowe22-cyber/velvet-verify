/**
 * Core type definitions for the VeriText detection engine.
 * Includes text detection, image detection, and OCR types.
 */

/** Confidence label for a sentence or document */
export type ConfidenceLabel = 'human' | 'uncertain' | 'likely-ai' | 'ai';

/** Detection method used */
export type DetectionMethod = 'local-onnx' | 'cloud-api' | 'ensemble';

/** Model variant */
export type ModelVariant = 'tiny' | 'standard' | 'full';

/** A single sentence within a document */
export interface Sentence {
  index: number;
  text: string;
  startIndex: number;
  endIndex: number;
}

/** Per-sentence detection score */
export interface SentenceScore {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProb: number;
  label: ConfidenceLabel;
  explanation?: string[];
  matchedPatterns?: string[];
}

/** Document-level detection summary */
export interface DetectionSummary {
  overallScore: number;
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  uncertainCount: number;
  humanCount: number;
  documentLabel: ConfidenceLabel;
  totalSentences: number;
}

/** Full detection result */
export interface DetectionResult {
  summary: DetectionSummary;
  sentences: SentenceScore[];
  images: ImageDetectionResult[];
  ocrTexts: OCRResult[];
  method: DetectionMethod;
  modelVariant: ModelVariant;
  inferenceTimeMs: number;
  modelVersion: string;
}

/** Detection engine configuration */
export interface DetectionConfig {
  modelVariant?: ModelVariant;
  modelPath?: string;
  tokenizerPath?: string;
  thresholds?: ThresholdConfig;
  maxSequenceLength?: number;
  enableFeatures?: boolean;
}

/** Calibration thresholds */
export interface ThresholdConfig {
  humanThreshold: number;
  likelyAiThreshold: number;
  aiThreshold: number;
  temperature: number;
}

export const DEFAULT_THRESHOLDS: ThresholdConfig = {
  humanThreshold: 0.3,
  likelyAiThreshold: 0.7,
  aiThreshold: 0.9,
  temperature: 1.0,
};

/** Statistical features for text */
export interface StatisticalFeatures {
  perplexity: number;
  burstiness: number;
  tokenEntropy: number;
  stopWordRatio: number;
  readabilityScore: number;
  repetitionScore: number;
  vocabularyRichness: number;
}

/** Image payload for detection */
export interface ImagePayload {
  index: number;
  data: string;      // Base64-encoded image data
  mimeType: string;  // 'image/png', 'image/jpeg', etc.
  width: number;
  height: number;
}

/** AI image detection result */
export interface ImageDetectionResult {
  index: number;
  isAIGenerated: boolean;
  confidence: number;
  generatorProbabilities?: {
    dallE: number;
    midjourney: number;
    stableDiffusion: number;
    unknown: number;
  };
  method: 'cloud-hive' | 'local-onnx' | 'metadata-only';
}

/** OCR text extraction result */
export interface OCRResult {
  index: number;
  extractedText: string;
  confidence: number;
  characterCount: number;
  wordCount: number;
  method: 'local-tesseract' | 'cloud-google';
  words: OCRWord[];
}

/** Individual word from OCR */
export interface OCRWord {
  text: string;
  confidence: number;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

/** Model info */
export interface ModelInfo {
  id: string;
  variant: ModelVariant;
  version: string;
  accuracy: number;
  sizeBytes: number;
  quantization: 'fp32' | 'fp16' | 'int8';
  description: string;
}