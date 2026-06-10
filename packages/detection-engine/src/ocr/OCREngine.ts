/**
 * OCR Text Extraction Module
 *
 * Extracts text from images using Tesseract.js (local) with cloud API fallback.
 * Extracted text can then be fed into the AI text detection pipeline.
 */

import type { ImagePayload, OCRResult, OCRWord } from '../types.js';

/** OCR engine configuration */
export interface OCRConfig {
  /** Language for OCR (default: 'eng') */
  language?: string;
  /** Confidence threshold to use extracted text (0-1) */
  confidenceThreshold?: number;
  /** Google Cloud Vision API key (optional, for cloud fallback) */
  googleApiKey?: string;
  /** Prefer cloud OCR over local */
  preferCloud?: boolean;
}

const DEFAULT_CONFIG: OCRConfig = {
  language: 'eng',
  confidenceThreshold: 0.8,
  preferCloud: false,
};

/**
 * OCR Engine — local-first Tesseract.js with cloud fallback.
 */
export class OCREngine {
  private config: OCRConfig;
  private tesseractWorker: any = null;

  constructor(config: OCRConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize the OCR engine (downloads Tesseract WASM).
   */
  async initialize(): Promise<void> {
    try {
      const Tesseract = await import('tesseract.js');
      this.tesseractWorker = await Tesseract.createWorker(this.config.language);
    } catch (err) {
      console.warn('⚠️ Tesseract.js not available, OCR will use cloud fallback');
    }
  }

  /**
   * Extract text from an image.
   */
  async extractText(image: ImagePayload): Promise<OCRResult> {
    // 1. Try local Tesseract.js (privacy-first)
    if (this.tesseractWorker && !this.config.preferCloud) {
      try {
        return await this.extractWithTesseract(image);
      } catch {
        // Fall through to cloud
      }
    }

    // 2. Cloud OCR fallback
    if (this.config.googleApiKey) {
      return await this.extractWithCloud(image);
    }

    // 3. No OCR available
    return {
      index: image.index,
      extractedText: '',
      confidence: 0,
      characterCount: 0,
      wordCount: 0,
      method: 'local-tesseract',
      words: [],
    };
  }

  /**
   * Extract text using Tesseract.js (local, WASM-based).
   */
  private async extractWithTesseract(image: ImagePayload): Promise<OCRResult> {
    if (!this.tesseractWorker) {
      throw new Error('Tesseract not initialized');
    }

    const buffer = Buffer.from(image.data, 'base64');
    const { data } = await this.tesseractWorker.recognize(buffer);

    const words: OCRWord[] = (data.words || []).map((w: any) => ({
      text: w.text,
      confidence: w.confidence / 100,
      bbox: {
        x0: w.bbox?.x0 ?? 0,
        y0: w.bbox?.y0 ?? 0,
        x1: w.bbox?.x1 ?? 0,
        y1: w.bbox?.y1 ?? 0,
      },
    }));

    const confidence = data.confidence ?? 0;
    const extractedText = data.text?.trim() ?? '';

    return {
      index: image.index,
      extractedText,
      confidence: confidence / 100,
      characterCount: extractedText.length,
      wordCount: extractedText.split(/\s+/).filter(Boolean).length,
      method: 'local-tesseract',
      words,
    };
  }

  /**
   * Extract text using Google Cloud Vision API.
   */
  private async extractWithCloud(image: ImagePayload): Promise<OCRResult> {
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${this.config.googleApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: image.data },
            features: [{ type: 'TEXT_DETECTION' }],
          }],
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Cloud OCR error: ${response.status}`);
    }

    const data = await response.json() as any;
    const textAnnotations = data?.responses?.[0]?.textAnnotations;
    const extractedText = textAnnotations?.[0]?.description?.trim() ?? '';
    const confidence = textAnnotations?.[0]?.confidence ?? 0;

    const words: OCRWord[] = (textAnnotations?.slice(1) || []).map((a: any) => ({
      text: a.description,
      confidence: a.confidence ?? 0,
      bbox: {
        x0: a.boundingPoly?.vertices?.[0]?.x ?? 0,
        y0: a.boundingPoly?.vertices?.[0]?.y ?? 0,
        x1: a.boundingPoly?.vertices?.[2]?.x ?? 0,
        y1: a.boundingPoly?.vertices?.[2]?.y ?? 0,
      },
    }));

    return {
      index: image.index,
      extractedText,
      confidence,
      characterCount: extractedText.length,
      wordCount: extractedText.split(/\s+/).filter(Boolean).length,
      method: 'cloud-google',
      words,
    };
  }

  /**
   * Process an image: check if OCR confidence meets threshold.
   * Returns text only if confidence is high enough.
   */
  async extractTextIfConfident(image: ImagePayload): Promise<OCRResult | null> {
    const result = await this.extractText(image);
    if (result.confidence >= (this.config.confidenceThreshold ?? 0.8)) {
      return result;
    }
    return null; // Low confidence, skip
  }

  /**
   * Extract text from multiple images.
   */
  async extractBatch(images: ImagePayload[]): Promise<OCRResult[]> {
    return Promise.all(images.map((img) => this.extractText(img)));
  }

  /**
   * Clean up Tesseract worker.
   */
  async dispose(): Promise<void> {
    if (this.tesseractWorker) {
      try { await this.tesseractWorker.terminate(); } catch { /* ignore */ }
      this.tesseractWorker = null;
    }
  }
}