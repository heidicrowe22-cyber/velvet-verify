/**
 * Core type definitions for the VeriText detection engine.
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
  /** Original sentence text */
  text: string;
  /** Character offset in the document */
  startIndex: number;
  /** Character offset end */
  endIndex: number;
  /** Probability that this sentence is AI-generated (0.0–1.0) */
  aiProb: number;
  /** Confidence label derived from aiProb + thresholds */
  label: ConfidenceLabel;
  /** Human-readable explanation of why this was flagged (optional) */
  explanation?: string[];
  /** Matched rule-based pattern IDs (optional) */
  matchedPatterns?: string[];
}

/** Overall document-level detection summary */
export interface DetectionSummary {
  /** Weighted average AI probability across all sentences */
  overallScore: number;
  /** Number of sentences labeled 'ai' */
  highConfidenceCount: number;
  /** Number of sentences labeled 'likely-ai' */
  mediumConfidenceCount: number;
  /** Number of sentences labeled 'uncertain' */
  uncertainCount: number;
  /** Number of sentences labeled 'human' */
  humanCount: number;
  /** Overall document label */
  documentLabel: ConfidenceLabel;
  /** Total sentences analyzed */
  totalSentences: number;
}

/** Full detection result returned to the caller */
export interface DetectionResult {
  /** Document-level summary */
  summary: DetectionSummary;
  /** Per-sentence breakdown */
  sentences: SentenceScore[];
  /** Detection method used */
  method: DetectionMethod;
  /** Model variant used */
  modelVariant: ModelVariant;
  /** Inference time in milliseconds */
  inferenceTimeMs: number;
  /** Model version string */
  modelVersion: string;
}

/** Configuration for the detection engine */
export interface DetectionConfig {
  /** Model variant to load */
  modelVariant?: ModelVariant;
  /** Path to ONNX model file */
  modelPath?: string;
  /** Path to tokenizer files (vocab.json, merges.txt) */
  tokenizerPath?: string;
  /** Custom decision thresholds */
  thresholds?: ThresholdConfig;
  /** Maximum sequence length for tokenization */
  maxSequenceLength?: number;
  /** Enable statistical features fusion */
  enableFeatures?: boolean;
}

/** Calibration thresholds */
export interface ThresholdConfig {
  /** Probability below which text is labeled 'human' */
  humanThreshold: number;
  /** Probability above which text is labeled 'likely-ai' */
  likelyAiThreshold: number;
  /** Probability above which text is labeled 'ai' */
  aiThreshold: number;
  /** Temperature for calibration scaling */
  temperature: number;
}

/** Default thresholds (will be calibrated from validation data) */
export const DEFAULT_THRESHOLDS: ThresholdConfig = {
  humanThreshold: 0.3,
  likelyAiThreshold: 0.7,
  aiThreshold: 0.9,
  temperature: 1.0,
};

/** Statistical features computed alongside neural inference */
export interface StatisticalFeatures {
  /** Average token log-probability under reference model */
  perplexity: number;
  /** Variance in sentence length */
  burstiness: number;
  /** Shannon entropy of token-type distribution */
  tokenEntropy: number;
  /** Ratio of stop words to content words */
  stopWordRatio: number;
  /** Flesch-Kincaid readability score */
  readabilityScore: number;
  /** Count of repeated n-grams */
  repetitionScore: number;
  /** Type-token ratio */
  vocabularyRichness: number;
}

/** Pattern match from the explanation engine */
export interface PatternMatch {
  patternId: string;
  explanation: string;
  matchedText: string;
  position: number;
}

/** Explanation for a flagged sentence */
export interface SentenceExplanation {
  primaryReason: string;
  allReasons: string[];
  matchedPatterns: PatternMatch[];
}

/** Model metadata */
export interface ModelInfo {
  id: string;
  variant: ModelVariant;
  version: string;
  accuracy: number;
  sizeBytes: number;
  quantization: 'fp32' | 'fp16' | 'int8';
  description: string;
}