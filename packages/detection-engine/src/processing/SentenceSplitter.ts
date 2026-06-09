import type { Sentence } from '../types.js';

/**
 * Splits text into sentences using Intl.Segmenter with regex fallback.
 */
export class SentenceSplitter {
  private segmenter: Intl.Segmenter | null = null;

  constructor(locale = 'en') {
    if (typeof Intl.Segmenter !== 'undefined') {
      try { this.segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' }); } catch { /* */ }
    }
  }

  split(text: string): Sentence[] {
    return this.segmenter ? this.splitWithSegmenter(text) : this.splitWithRegex(text);
  }

  private splitWithSegmenter(text: string): Sentence[] {
    const segments = [...this.segmenter!.segment(text)];
    const sentences: Sentence[] = [];
    let idx = 0;
    for (const seg of segments) {
      const t = seg.segment.trim();
      if (t.length < 3) continue;
      sentences.push({ index: idx++, text: t, startIndex: seg.index, endIndex: seg.index + seg.segment.length });
    }
    return sentences;
  }

  private splitWithRegex(text: string): Sentence[] {
    const raw = text.match(/[^.!?\n]+[.!?\n]*/g) || [];
    const sentences: Sentence[] = [];
    let offset = 0;
    let idx = 0;
    for (const r of raw) {
      const t = r.trim();
      if (t.length < 3) { offset += r.length; continue; }
      const pos = text.indexOf(t, offset);
      if (pos === -1) { offset += r.length; continue; }
      sentences.push({ index: idx++, text: t, startIndex: pos, endIndex: pos + t.length });
      offset = pos + t.length;
    }
    return sentences;
  }
}