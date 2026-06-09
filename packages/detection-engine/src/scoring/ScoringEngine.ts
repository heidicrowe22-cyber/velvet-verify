import type { Sentence, SentenceScore, DetectionResult, DetectionSummary, ThresholdConfig, ConfidenceLabel, StatisticalFeatures, ModelVariant } from '../types.js';

export function softmax(logits: Float32Array | number[]): number[] {
  const arr = Array.from(logits);
  const mx = Math.max(...arr);
  const exps = arr.map((l) => Math.exp(l - mx));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export function applyTemperature(logits: Float32Array, temperature: number): number[] {
  return softmax(Array.from(logits).map((l) => l / temperature));
}

export function computeBurstiness(lengths: number[]): number {
  if (lengths.length < 2) return 0;
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const var_ = lengths.reduce((s, l) => s + (l - mean) ** 2, 0) / lengths.length;
  return Math.min(var_ / (mean + 1), 1);
}

export function computeTokenEntropy(words: string[]): number {
  const freq = new Map<string, number>();
  words.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
  const total = words.length || 1;
  let entropy = 0;
  for (const c of freq.values()) { const p = c / total; entropy -= p * Math.log2(p); }
  return entropy / Math.log2(total);
}

export function computeStatisticalFeatures(sentences: Sentence[]): StatisticalFeatures {
  const words = sentences.flatMap((s) => s.text.split(/\s+/));
  const lengths = sentences.map((s) => s.text.split(/\s+/).length);
  const stopWords = new Set(['the','a','an','in','on','at','to','for','of','with','and','or','but','is','are','was','were','it','this','that']);
  const unique = new Set(words.map((w) => w.toLowerCase()));
  return {
    perplexity: 0,
    burstiness: computeBurstiness(lengths),
    tokenEntropy: computeTokenEntropy(words),
    stopWordRatio: words.filter((w) => stopWords.has(w.toLowerCase())).length / (words.length || 1),
    readabilityScore: 50,
    repetitionScore: 0,
    vocabularyRichness: unique.size / (words.length || 1),
  };
}

export function confidenceBand(aiProb: number, t: ThresholdConfig): ConfidenceLabel {
  if (aiProb < t.humanThreshold) return 'human';
  if (aiProb < t.likelyAiThreshold) return 'uncertain';
  if (aiProb < t.aiThreshold) return 'likely-ai';
  return 'ai';
}

function computeDocumentLabel(scores: SentenceScore[]): ConfidenceLabel {
  if (!scores.length) return 'human';
  const ratio = scores.reduce((s, sc) => s + (sc.label === 'ai' ? 1 : sc.label === 'likely-ai' ? 0.7 : sc.label === 'uncertain' ? 0.3 : 0), 0) / scores.length;
  return ratio > 0.5 ? 'ai' : ratio > 0.25 ? 'likely-ai' : ratio > 0.1 ? 'uncertain' : 'human';
}

export class ScoringEngine {
  private thresholds: ThresholdConfig;
  constructor(thresholds: ThresholdConfig) { this.thresholds = thresholds; }

  async scoreSentences(
    sentences: Sentence[],
    inferFn: (text: string) => Promise<Float32Array>
  ): Promise<SentenceScore[]> {
    return Promise.all(sentences.map(async (s) => {
      const logits = await inferFn(s.text);
      const probs = applyTemperature(logits, this.thresholds.temperature);
      const aiProb = Math.round((probs[1] ?? probs[0]) * 10000) / 10000;
      return { text: s.text, startIndex: s.startIndex, endIndex: s.endIndex, aiProb, label: confidenceBand(aiProb, this.thresholds) };
    }));
  }

  aggregate(sentenceScores: SentenceScore[], modelVariant: ModelVariant, inferenceTimeMs: number, _features?: StatisticalFeatures | null): DetectionResult {
    const totalLen = sentenceScores.reduce((s, sc) => s + sc.text.split(/\s+/).length, 0) || 1;
    const overallScore = Math.round(sentenceScores.reduce((s, sc) => s + sc.aiProb * (sc.text.split(/\s+/).length / totalLen), 0) * 10000) / 10000;
    const summary: DetectionSummary = {
      overallScore, highConfidenceCount: sentenceScores.filter((sc) => sc.label === 'ai').length,
      mediumConfidenceCount: sentenceScores.filter((sc) => sc.label === 'likely-ai').length,
      uncertainCount: sentenceScores.filter((sc) => sc.label === 'uncertain').length,
      humanCount: sentenceScores.filter((sc) => sc.label === 'human').length,
      documentLabel: computeDocumentLabel(sentenceScores), totalSentences: sentenceScores.length,
    };
    return { summary, sentences: sentenceScores, images: [], ocrTexts: [], method: 'local-onnx', modelVariant, inferenceTimeMs, modelVersion: '1.0.0' };
  }

  updateThresholds(thresholds: ThresholdConfig): void { this.thresholds = thresholds; }
  getThresholds(): ThresholdConfig { return { ...this.thresholds }; }
}