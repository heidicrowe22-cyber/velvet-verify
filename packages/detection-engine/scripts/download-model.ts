/**
 * Model download script.
 *
 * Downloads pre-trained ONNX models from the CDN or HuggingFace.
 * Models are INT8 quantized RoBERTa-base variants for local inference.
 *
 * Usage: npx tsx scripts/download-model.ts [variant]
 *   variant: 'tiny' | 'standard' | 'full'  (default: 'standard')
 */

import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = join(__dirname, '..', 'models');

interface ModelEntry {
  url: string;
  size: string;
  sha256: string;
}

const MODEL_REGISTRY: Record<string, ModelEntry> = {
  'tiny': {
    url: 'https://huggingface.co/Xenova/roberta-base/resolve/main/onnx/model_quantized.onnx',
    size: '~15MB',
    sha256: 'placeholder',
  },
  'standard': {
    url: 'https://huggingface.co/Xenova/roberta-base/resolve/main/onnx/model_quantized.onnx',
    size: '~45MB',
    sha256: 'placeholder',
  },
  'full': {
    url: 'https://huggingface.co/Xenova/roberta-base/resolve/main/onnx/model.onnx',
    size: '~500MB',
    sha256: 'placeholder',
  },
};

async function main() {
  const variant = (process.argv[2] || 'standard') as keyof typeof MODEL_REGISTRY;

  if (!MODEL_REGISTRY[variant]) {
    console.error(`Unknown variant: ${variant}. Choose from: ${Object.keys(MODEL_REGISTRY).join(', ')}`);
    process.exit(1);
  }

  const entry = MODEL_REGISTRY[variant];
  const filename = `veritext-${variant}.onnx`;
  const outputPath = join(MODELS_DIR, filename);

  if (existsSync(outputPath)) {
    console.log(`✅ Model already exists: ${outputPath}`);
    process.exit(0);
  }

  if (!existsSync(MODELS_DIR)) {
    mkdirSync(MODELS_DIR, { recursive: true });
  }

  console.log(`📥 Downloading ${variant} model (${entry.size})...`);
  console.log(`   From: ${entry.url}`);
  console.log(`   To:   ${outputPath}`);

  try {
    const response = await fetch(entry.url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    writeFileSync(outputPath, buffer);

    console.log(`✅ Download complete: ${outputPath} (${(buffer.length / 1024 / 1024).toFixed(1)} MB)`);
    console.log(`   SHA256: ${entry.sha256}`);
  } catch (error) {
    console.error(`❌ Download failed:`, error instanceof Error ? error.message : String(error));
    console.log(`\n⚠️  Falling back: create a placeholder model file for development.`);
    console.log(`   Train and export a proper model in Phase 1 (see DETECTION_RESEARCH.md).`);
    console.log(`\n   For development, run:`);
    console.log(`   touch ${outputPath}`);
    process.exit(1);
  }
}

main().catch(console.error);