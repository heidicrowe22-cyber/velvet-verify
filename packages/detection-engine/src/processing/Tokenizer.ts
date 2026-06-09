/**
 * Tokenizer wrapper using @xenova/transformers for RoBERTa tokenization.
 * Falls back to a simple whitespace tokenizer if the library is unavailable.
 */

export interface TokenizerResult {
  inputIds: number[];
  attentionMask: number[];
  sequenceLength: number;
}

/**
 * RoBERTa-compatible tokenizer using @xenova/transformers.
 * Handles encoding, padding, and truncation for ONNX model input.
 */
export class RobertaTokenizer {
  private tokenizer: any = null;
  private maxLength: number;
  private fallbackVocab: Map<string, number> | null = null;

  constructor(maxLength: number = 256) {
    this.maxLength = maxLength;
  }

  /**
   * Initialize the tokenizer.
   */
  async initialize(vocabPath?: string): Promise<void> {
    try {
      const { AutoTokenizer } = await import('@xenova/transformers');
      if (vocabPath) {
        this.tokenizer = await AutoTokenizer.from_pretrained(vocabPath);
      } else {
        this.tokenizer = await AutoTokenizer.from_pretrained('Xenova/roberta-base');
      }
    } catch {
      console.warn(
        '⚠️ @xenova/transformers not available, using fallback tokenizer'
      );
      this.fallbackVocab = this.buildFallbackVocab();
    }
  }

  /**
   * Encode a single text into token IDs.
   */
  encode(text: string): TokenizerResult {
    if (this.tokenizer) {
      return this.encodeWithLibrary(text);
    }
    return this.encodeFallback(text);
  }

  /**
   * Encode using @xenova/transformers.
   */
  private encodeWithLibrary(text: string): TokenizerResult {
    const encoding = this.tokenizer.encode(text, {
      maxLength: this.maxLength,
      padding: true,
      truncation: true,
      returnAttentionMask: true,
    });

    const inputIds = Array.from(encoding.inputIds) as number[];
    const attentionMask = Array.from(encoding.attentionMask) as number[];

    return {
      inputIds,
      attentionMask,
      sequenceLength: inputIds.length,
    };
  }

  /**
   * Encode using a simple whitespace-based fallback.
   */
  private encodeFallback(text: string): TokenizerResult {
    const tokens = text.toLowerCase().split(/\s+/);
    const vocab = this.fallbackVocab!;

    const inputIds: number[] = [0]; // RoBERTa <s> = 0
    for (const token of tokens) {
      if (inputIds.length >= this.maxLength - 2) break;
      const id = vocab.get(token) ?? vocab.get('<unk>') ?? 1;
      inputIds.push(id);
    }
    inputIds.push(2); // RoBERTa </s> = 2

    while (inputIds.length < this.maxLength) {
      inputIds.push(1); // RoBERTa <pad> = 1
    }

    const attentionMask = inputIds.map((id) => (id !== 1 ? 1 : 0));

    return {
      inputIds: inputIds.slice(0, this.maxLength),
      attentionMask: attentionMask.slice(0, this.maxLength),
      sequenceLength: Math.min(tokens.length + 2, this.maxLength),
    };
  }

  getMaxLength(): number {
    return this.maxLength;
  }

  private buildFallbackVocab(): Map<string, number> {
    const commonWords = [
      'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
      'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
      'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
      'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
      'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
      'is', 'are', 'was', 'were', 'been', 'being', 'has', 'had', 'does', 'did',
      'can', 'could', 'shall', 'should', 'may', 'might', 'must', 'need', 'dare', 'used',
      'when', 'where', 'why', 'how', 'many', 'much', 'some', 'any', 'every', 'each',
    ];

    const vocab = new Map<string, number>();
    vocab.set('<s>', 0);
    vocab.set('<pad>', 1);
    vocab.set('</s>', 2);
    vocab.set('<unk>', 3);

    let id = 4;
    for (const word of commonWords) {
      vocab.set(word, id++);
    }
    return vocab;
  }
}