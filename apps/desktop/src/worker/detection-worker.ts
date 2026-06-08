import { parentPort } from 'worker_threads';

interface WorkerRequest {
  type: 'detect';
  payload: {
    text: string;
    documentId?: string;
  };
}

interface SentenceScore {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProb: number;
  label: 'low' | 'medium' | 'high' | 'very-high';
}

interface WorkerResponse {
  type: 'result';
  payload: {
    overallScore: number;
    sentences: SentenceScore[];
    summary: {
      wordCount: number;
      sentenceCount: number;
      avgScore: number;
      processingTimeMs: number;
    };
  };
}

// Handle messages from the main process
if (parentPort) {
  parentPort.on('message', async (request: WorkerRequest) => {
    if (request.type === 'detect') {
      const startTime = Date.now();
      const result = await runDetection(request.payload.text);
      const processingTimeMs = Date.now() - startTime;
      result.summary.processingTimeMs = processingTimeMs;

      const response: WorkerResponse = {
        type: 'result',
        payload: result,
      };
      parentPort.postMessage(response);
    }
  });
}

/**
 * Run AI detection on the provided text.
 * For the MVP, uses a simplified statistical approach.
 * Will be replaced with ONNX model inference once @veritext/detection-engine is integrated.
 */
async function runDetection(text: string): Promise<WorkerResponse['payload']> {
  // Split into sentences (simple approach)
  const sentences = text
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 0)
    .map((s) => s.trim());

  // Simple heuristic scoring for MVP:
  // - Counts of certain "AI-like" patterns
  // - Will be replaced by actual ONNX model inference
  const aiPatterns = [
    /\b(furthermore|moreover|additionally|consequently)\b/i,
    /\b(it is (imperative|essential|crucial|noteworthy) to)\b/i,
    /\b(in conclusion|to summarize|as discussed)\b/i,
    /\b(firstly|secondly|thirdly|lastly)\b/i,
    /\b(therefore|thus|hence|thereby)\b/i,
  ];

  const sentenceScores: SentenceScore[] = sentences.map((sentence) => {
    const sentenceStart = text.indexOf(sentence);
    let aiScore = 0.15; // Base: assume human

    // Check for AI patterns
    let patternMatches = 0;
    for (const pattern of aiPatterns) {
      if (pattern.test(sentence)) {
        patternMatches++;
      }
    }

    // Adjust score based on pattern density
    if (patternMatches > 0) {
      aiScore += patternMatches * 0.15;
    }

    // Sentence length factor (AI tends to write medium-length sentences)
    const words = sentence.split(/\s+/).length;
    if (words >= 15 && words <= 30) {
      aiScore += 0.05;
    }

    // Clamp and create label
    aiScore = Math.min(Math.max(aiScore, 0), 0.95);

    return {
      text: sentence + '.',
      startIndex: sentenceStart >= 0 ? sentenceStart : 0,
      endIndex: sentenceStart >= 0 ? sentenceStart + sentence.length : sentence.length,
      aiProb: aiScore,
      label: getLabel(aiScore),
    };
  });

  const avgScore =
    sentenceScores.reduce((sum, s) => sum + s.aiProb, 0) / sentenceScores.length;

  return {
    overallScore: Math.round(avgScore * 100),
    sentences: sentenceScores,
    summary: {
      wordCount: text.split(/\s+/).length,
      sentenceCount: sentenceScores.length,
      avgScore: Math.round(avgScore * 100),
      processingTimeMs: 0, // filled in by caller
    },
  };
}

function getLabel(aiProb: number): 'low' | 'medium' | 'high' | 'very-high' {
  if (aiProb < 0.3) return 'low';
  if (aiProb < 0.7) return 'medium';
  if (aiProb < 0.9) return 'high';
  return 'very-high';
}