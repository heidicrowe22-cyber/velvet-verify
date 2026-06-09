// Shared type definitions for VeriText

/** Per-sentence detection result */
export interface SentenceScore {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProbability: number;  // 0.0 to 1.0
  label: 'human' | 'uncertain' | 'likely_ai' | 'very_likely_ai';
  reasons?: string[];     // Plain-English explanations for flagging
}

/** Overall document detection result */
export interface DetectionResult {
  documentId: string;
  overallAiScore: number;        // 0.0 to 1.0
  sentences: SentenceScore[];
  summary: {
    totalSentences: number;
    flaggedSentences: number;
    humanSentences: number;
    averageConfidence: number;
  };
  processingTimeMs: number;
  engine: 'local' | 'cloud';
  modelVersion: string;
}

/** App add-in type */
export type AddinSource = 'google' | 'word' | 'desktop';

/** Detection request sent from add-in to local HTTP server */
export interface DetectionRequest {
  text: string;
  source: AddinSource;
  documentId: string;
}

/** User subscription plan */
export type PlanTier = 'free' | 'individual' | 'school' | 'enterprise';

/** User profile */
export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'educator' | 'hr' | 'editor' | 'admin';
  plan: PlanTier;
}

/** API standard response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/** Health check response */
export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'down';
  version: string;
  uptime: number;
}
