/** Per-sentence detection result */
export interface SentenceScore {
  text: string;
  score: number; // 0.0 to 1.0 AI likelihood
  aiGenerated: boolean;
  startIndex?: number;
  endIndex?: number;
}

/** Full detection result from the engine */
export interface DetectionResult {
  scanId: string;
  overallScore: number; // 0.0 to 1.0
  sentences: SentenceScore[];
  summary: string;
  processingTimeMs?: number;
}

/** Configuration for the detection hook */
export interface DetectionConfig {
  extractText: () => Promise<string>;
  applyHighlight?: (sentences: SentenceScore[]) => Promise<void>;
  source: 'google' | 'word' | 'desktop';
  apiEndpoint: string;
}

/** Detection state for the UI */
export interface DetectionState {
  status: 'idle' | 'scanning' | 'error' | 'complete';
  result: DetectionResult | null;
  error: string | null;
  lastScanned: Date | null;
}

/** Score severity levels */
export type ScoreSeverity = 'low' | 'medium' | 'high' | 'very-high';

/** Label corresponding to score ranges */
export type DetectionLabel = 'human' | 'uncertain' | 'likely-ai' | 'almost-certainly-ai';

/** Get severity from score */
export function getScoreSeverity(score: number): ScoreSeverity {
  if (score < 0.3) return 'low';
  if (score < 0.7) return 'medium';
  if (score < 0.9) return 'high';
  return 'very-high';
}

/** Get label from score */
export function getDetectionLabel(score: number): DetectionLabel {
  if (score < 0.3) return 'human';
  if (score < 0.7) return 'uncertain';
  if (score < 0.9) return 'likely-ai';
  return 'almost-certainly-ai';
}

/** Get display color from score */
export function getScoreColor(score: number): string {
  if (score < 0.3) return '#4CAF50'; // green
  if (score < 0.7) return '#FFC107'; // yellow
  if (score < 0.9) return '#FF9800'; // orange
  return '#F44336'; // red
}

/** API error response */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}