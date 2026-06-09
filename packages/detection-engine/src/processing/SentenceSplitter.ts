/**
 * Sentence splitter using Intl.Segmenter for robust sentence boundary detection.
 */

import type { Sentence } from '../types.js';

/**
 * Splits text into sentences with accurate character offsets.
 * Uses Intl.Segmenter when available (Node.js 16+), with regex fallback.
 */
export class SentenceSplitter {
  private segmenter: Intl.Segmenter | null = null;

  constructor(locale: string = 'en') {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter !== 'undefined') {
      try {
        this.segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' });
      } catch {
        this.segmenter = null;
      }
    }
  }

  /**
   * Split text into sentences with character offsets.
   */
  split(text: string): Sentence[] {
    if (this.segmenter) {
      return this.splitWithSegmenter(text);
    }
    return this.splitWithRegex(text);
  }

  /**
   * Split using Intl.Segmenter (preferred).
   */
  private splitWithSegmenter(text: string): Sentence[] {
    const segments = this.segmenter!.segment(text);
    const sentences: Sentence[] = [];
    let index = 0;

    for (const seg of segments) {
      const sentenceText = seg.segment.trim();
      if (sentenceText.length < 3) continue; // Skip empty/very short

      sentences.push({
        index,
        text: sentenceText,
        startIndex: seg.index,
        endIndex: seg.index + seg.segment.length,
      });
      index++;
    }

    return sentences;
  }

  /**
   * Regex-based fallback with abbreviation handling.
   */
  private splitWithRegex(text: string): Sentence[] {
    // Handle abbreviations to avoid false sentence breaks
    const abbreviations = [
      'Dr', 'Mr', 'Mrs', 'Ms', 'Prof', 'Sr', 'Jr', 'St',
      'vs', 'etc', 'e.g', 'i.e', 'al', 'inc', 'ltd', 'co',
      'Fig', 'Dept', 'Ave', 'Blvd', 'Rd',
    ];
    const abbrevPattern = new RegExp(
      `\\b(${abbreviations.join('|')})\\.\\s`,
      'gi'
    );

    // Replace abbreviations temporarily with placeholder
    const placeholders: Map<string, string> = new Map();
    let processed = text.replace(abbrevPattern, (match) => {
      const key = `__ABBREV_${placeholders.size}__`;
      placeholders.set(key, match);
      return key;
    });

    // Split on sentence-ending punctuation
    const rawSentences = processed.match(/[^.!?\n]+[.!?\n]*/g) || [];

    // Restore abbreviations and build sentences
    const sentences: Sentence[] = [];
    let charOffset = 0;
    let index = 0;

    for (const raw of rawSentences) {
      let sentenceText = raw;
      for (const [key, value] of placeholders) {
        sentenceText = sentenceText.replace(key, value);
      }

      sentenceText = sentenceText.trim();
      if (sentenceText.length < 3) {
        charOffset += raw.length;
        continue;
      }

      // Find actual position in original text
      const actualIndex = text.indexOf(sentenceText, charOffset);
      if (actualIndex === -1) {
        charOffset += raw.length;
        continue;
      }

      sentences.push({
        index,
        text: sentenceText,
        startIndex: actualIndex,
        endIndex: actualIndex + sentenceText.length,
      });

      charOffset = actualIndex + sentenceText.length;
      index++;
    }

    return sentences;
  }
}