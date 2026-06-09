export interface TokenizerResult {
  inputIds: number[];
  attentionMask: number[];
  sequenceLength: number;
}

/**
 * RoBERTa tokenizer using @xenova/transformers with fallback vocabulary.
 */
export class RobertaTokenizer {
  private tokenizer: any = null;
  private maxLength: number;
  private fallbackVocab: Map<string, number> | null = null;

  constructor(maxLength = 256) { this.maxLength = maxLength; }

  async initialize(vocabPath?: string): Promise<void> {
    try {
      const { AutoTokenizer } = await import('@xenova/transformers');
      this.tokenizer = await AutoTokenizer.from_pretrained(vocabPath || 'Xenova/roberta-base');
    } catch {
      console.warn('⚠️ @xenova/transformers unavailable, using fallback tokenizer');
      this.fallbackVocab = this.buildFallbackVocab();
    }
  }

  encode(text: string): TokenizerResult {
    return this.tokenizer ? this.encodeWithLibrary(text) : this.encodeFallback(text);
  }

  private encodeWithLibrary(text: string): TokenizerResult {
    const encoding = this.tokenizer.encode(text, { maxLength: this.maxLength, padding: true, truncation: true });
    return {
      inputIds: Array.from(encoding.inputIds) as number[],
      attentionMask: Array.from(encoding.attentionMask) as number[],
      sequenceLength: encoding.inputIds.length,
    };
  }

  private encodeFallback(text: string): TokenizerResult {
    const tokens = text.toLowerCase().split(/\s+/);
    const vocab = this.fallbackVocab!;
    const ids: number[] = [0];
    for (const t of tokens) { if (ids.length >= this.maxLength - 2) break; ids.push(vocab.get(t) ?? vocab.get('<unk>')!); }
    ids.push(2);
    while (ids.length < this.maxLength) ids.push(1);
    return {
      inputIds: ids.slice(0, this.maxLength),
      attentionMask: ids.slice(0, this.maxLength).map((id) => id !== 1 ? 1 : 0),
      sequenceLength: Math.min(tokens.length + 2, this.maxLength),
    };
  }

  getMaxLength(): number { return this.maxLength; }

  private buildFallbackVocab(): Map<string, number> {
    const words = ['the','be','to','of','and','a','in','that','have','i','it','for','not','on','with','he','as','you','do','at','this','but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would','there','their','what','so','up','out','if','about','who','get','which','go','me','is','are','was','were'];
    const vocab = new Map<string, number>();
    vocab.set('<s>', 0); vocab.set('<pad>', 1); vocab.set('</s>', 2); vocab.set('<unk>', 3);
    words.forEach((w, i) => vocab.set(w, i + 4));
    return vocab;
  }
}