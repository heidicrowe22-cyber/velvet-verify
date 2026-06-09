/**
 * Scoring engine — core detection pipeline logic.
 *
 * Handles:
 * - Running inference per sentence
 * - Softmax normalization
 * - Temperature-scaled calibration
 * - Confidence band assignment
 * - Document-level aggregation
 * - Statistical feature computation
 */

import type {
  Sentence,
  SentenceScore,
  DetectionResult,
  DetectionSummary,
  ThresholdConfig,
  ConfidenceLabel,
  StatisticalFeatures,
  ModelVariant,
} from '../types.js';

/**
 * Softmax function for converting logits to probabilities.
 */
export function softmax(logits: Float32Array | number[]): number[] {
  const maxLogit = Math.max(...Array.from(logits));
  const exps = Array.from(logits).map((l) => Math.exp(l - maxLogit));
  const sumExps = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sumExps);
}

/**
 * Apply temperature scaling to logits.
 */
export function applyTemperature(
  logits: Float32Array,
  temperature: number
): number[] {
  const scaled = Array.from(logits).map((l) => l / temperature);
  return softmax(scaled);
}

/**
 * Compute perplexity from log probabilities.
 */
export function computePerplexity(logProbs: number[]): number {
  if (logProbs.length === 0) return 0;
  const avgLogProb = logProbs.reduce((a, b) => a + b, 0) / logProbs.length;
  return Math.exp(-avgLogProb);
}

/**
 * Calculate burstiness score from sentence length variance.
 */
export function computeBurstiness(sentenceLengths: number[]): number {
  if (sentenceLengths.length < 2) return 0;
  const mean = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
  const variance =
    sentenceLengths.reduce((sum, len) => sum + (len - mean) ** 2, 0) /
    sentenceLengths.length;
  return Math.min(variance / (mean + 1), 1.0); // Normalize to [0, 1]
}

/**
 * Shannon entropy of word-type distribution.
 */
export function computeTokenEntropy(words: string[]): number {
  const freq = new Map<string, number>();
  for (const w of words) {
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  const total = words.length;
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / total;
    entropy -= p * Math.log2(p);
  }
  return entropy / Math.log2(total || 1); // Normalize
}

/**
 * Compute all statistical features for a set of sentences.
 */
export function computeStatisticalFeatures(sentences: Sentence[]): StatisticalFeatures {
  const words = sentences.flatMap((s) => s.text.split(/\s+/));
  const sentenceLengths = sentences.map((s) => s.text.split(/\s+/).length);
  const stopWords = new Set([
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'and', 'or', 'but', 'is', 'are', 'was', 'were', 'it', 'this', 'that',
  ]);

  const stopWordCount = words.filter((w) => stopWords.has(w.toLowerCase())).length;

  // Flesch-Kincaid readability (approximate)
  const totalWords = words.length;
  const totalSentences = sentences.length || 1;
  const totalSyllables = words.reduce(
    (sum, w) => sum + Math.max(1, Math.ceil(w.length / 3)),
    0
  );
  const readabilityScore =
    206.835 -
    1.015 * (totalWords / totalSentences) -
    84.6 * (totalSyllables / totalWords);

  // Repetition score — count repeated bigrams
  const bigrams = new Set<string>();
  let repeats = 0;
  for (let i = 0; i < words.length - 1; i++) {
    const bg = `${words[i]}|${words[i + 1]}`.toLowerCase();
    if (bigrams.has(bg)) repeats++;
    bigrams.add(bg);
  }

  // Type-token ratio
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  const ttr = uniqueWords.size / (totalWords || 1);

  return {
    perplexity: 0, // Computed during inference with reference model
    burstiness: computeBurstiness(sentenceLengths),
    tokenEntropy: computeTokenEntropy(words),
    stopWordRatio: stopWordCount / (totalWords || 1),
    readabilityScore: Math.max(0, Math.min(100, readabilityScore)),
    repetitionScore: repeats / Math.max(1, words.length - 1),
    vocabularyRichness: ttr,
  };
}

/**
 * Map a probability to a confidence label using calibrated thresholds.
 */
export function confidenceBand(
  aiProb: number,
  thresholds: ThresholdConfig
): ConfidenceLabel {
  if (aiProb < thresholds.humanThreshold) return 'human';
  if (aiProb < thresholds.likelyAiThreshold) return 'uncertain';
  if (aiProb < thresholds.aiThreshold) return 'likely-ai';
  return 'ai';
}

/**
 * Compute document-level label from per-sentence scores.
 */
export function computeDocumentLabel(
  scores: SentenceScore[]
): ConfidenceLabel {
  if (scores.length === 0) return 'human';

  const aiCount = scores.filter((s) => s.label === 'ai').length;
  const likelyAiCount = scores.filter((s) => s.label === 'likely-ai').length;
  const humanCount = scores.filter((s) => s.label === 'human').length;
  const uncertainCount = scores.filter((s) => s.label === 'uncertain').length;

  // Weighted decision
  const aiWeight = aiCount * 1.0 + likelyAiCount * 0.7 + uncertainCount * 0.3;
  const totalWeight = scores.length;
  const ratio = aiWeight / totalWeight;

  if (ratio > 0.5) return 'ai';
  if (ratio > 0.25) return 'likely-ai';
  if (ratio > 0.1) return 'uncertain';
  return 'human';
}

/**
 * Main scoring engine orchestrating per-sentence inference.
 */
export class ScoringEngine {
  private thresholds: ThresholdConfig;

  constructor(thresholds: ThresholdConfig) {
    this.thresholds = thresholds;
  }

  /**
   * Run the complete scoring pipeline for a set of sentences.
   */
  async scoreSentences(
    sentences: Sentence[],
    inferFn: (text: string) => Promise<Float32Array>,
    computeFeatures: boolean = true
  ): Promise<{
    sentences: SentenceScore[];
    features: StatisticalFeatures | null;
  }> {
    const scores: SentenceScore[] = [];
    const features = computeFeatures
      ? computeStatisticalFeatures(sentences)
      : null;

    for (const sentence of sentences) {
      // Run inference
      const logits = await inferFn(sentence.text);

      // Apply temperature scaling + softmax
      const probs = applyTemperature(logits, this.thresholds.temperature);

      // AI probability is the score for the positive class (index 1)
      const aiProb = probs[1] ?? probs[0];

      scores.push({
        text: sentence.text,
        startIndex: sentence.startIndex,
        endIndex: sentence.endIndex,
        aiProb: Math.round(aiProb * 10000) / 10000,
        label: confidenceBand(aiProb, this.thresholds),
      });
    }

    return { sentences: scores, features };
  }

  /**
   * Aggregate per-sentence scores into a document-level result.
   */
  aggregate(
    sentenceScores: SentenceScore[],
    modelVariant: ModelVariant,
    inferenceTimeMs: number,
    features?: StatisticalFeatures | null
  ): DetectionResult {
    const aiProbs = sentenceScores.map((s) => s.aiProb);

    // Weighted average — weight by sentence length
    const totalLength = sentenceScores.reduce(
      (sum, s) => sum + s.text.split(/\s+/).length,
      0
    );
    const overallScore =
      sentenceScores.reduce(
        (sum, s) =>
          sum + s.aiProb * (s.text.split(/\s+/).length / (totalLength || 1)),
        0
      );

    const summary: DetectionSummary = {
      overallScore: Math.round(overallScore * 10000) / 10000,
      highConfidenceCount: sentenceScores.filter((s) => s.label === 'ai').length,
      mediumConfidenceCount: sentenceScores.filter((s) => s.label === 'likely-ai').length,
      uncertainCount: sentenceScores.filter((s) => s.label === 'uncertain').length,
      humanCount: sentenceScores.filter((s) => s.label === 'human').length,
      documentLabel: computeDocumentLabel(sentenceScores),
      totalSentences: sentenceScores.length,
    };

    return {
      summary,
      sentences: sentenceScores,
      method: 'local-onnx',
      modelVariant,
      inferenceTimeMs,
      modelVersion: '1.0.0',
    };
  }

  /**
   * Update thresholds after calibration.
   */
  updateThresholds(thresholds: ThresholdConfig): void {
    this.thresholds = thresholds;
  }

  getThresholds(): ThresholdConfig {
    return { ...this.thresholds };
  }
}