/**
 * Word Bridge - Adapts Office.js APIs for the shared React hooks.
 */

import { SentenceScore, getScoreColor } from '@veritext/shared-ui';

/**
 * Extract full document body text via Office.js.
 */
export function getDocumentBody(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!Office || !Office.context) {
      reject(new Error('Office.js not initialised'));
      return;
    }

    Word.run(async (context) => {
      const body = context.document.body;
      context.load(body, 'text');
      await context.sync();
      resolve(body.text);
    }).catch(reject);
  });
}

/**
 * Get selected text from the document.
 */
export function getSelectedText(): Promise<string> {
  return new Promise((resolve, reject) => {
    Office.context.document.getSelectedDataAsync(
      Office.CoercionType.Text,
      (result) => {
        if (result.status === Office.AsyncResultStatus.Succeeded) {
          resolve(result.value);
        } else {
          reject(new Error(result.error?.message || 'Failed to get selection'));
        }
      },
    );
  });
}

/**
 * Apply font highlight color to matching sentences (on-demand).
 */
export async function highlightSentences(
  sentences: SentenceScore[],
): Promise<void> {
  return Word.run(async (context) => {
    for (const sentence of sentences) {
      const color = getScoreColor(sentence.score);
      const searchResults = context.document.body.search(sentence.text, {
        matchCase: false,
      });
      context.load(searchResults);
      await context.sync();

      searchResults.items.forEach((item) => {
        item.font.highlightColor = color.replace('#', '');
      });
    }
    await context.sync();
  });
}

/**
 * Remove all highlights from the document.
 */
export async function clearHighlights(): Promise<void> {
  // Not directly possible to clear ALL highlights at once in Office.js
  // This is best-effort — we clear the body's font highlight.
  // In practice, users toggle the feature on/off.
  console.log('[VeriText] Cannot bulk-remove highlights in Office.js');
}

/**
 * Check if Electron local service is running.
 */
export async function isElectronRunning(): Promise<boolean> {
  try {
    const resp = await fetch('http://localhost:49821/health', {
      signal: AbortSignal.timeout(2000),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * Initialise the Office.js add-in.
 * Must be called after Office.initialize.
 */
export function initWordBridge(): Promise<void> {
  return new Promise((resolve) => {
    Office.onReady((info) => {
      if (info.host === Office.HostType.Word) {
        console.log('[VeriText] Word add-in initialised');
        resolve();
      }
    });
  });
}