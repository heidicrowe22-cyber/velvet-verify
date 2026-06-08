/**
 * Google Docs Bridge - Adapts Apps Script APIs for the shared React hooks.
 *
 * The React sidebar communicates with Apps Script via
 * google.script.run (client-side API).
 */

declare const google: {
  script: {
    run: {
      withSuccessHandler: (handler: (result: string) => void) => {
        withFailureHandler: (handler: (error: Error) => void) => {
          getDocumentText: () => void;
          getSelectedText: () => void;
          applyHighlights: (sentences: Array<{ text: string; score: number }>) => void;
          clearHighlights: () => void;
          cloudDetect: (text: string) => void;
          getDocumentName: () => void;
          getAuthToken: () => void;
          storeAuthToken: (token: string) => void;
        };
      };
    };
  };
};

/**
 * Extract document text via Apps Script bridge.
 */
export function getDocumentText(): Promise<string> {
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      .getDocumentText();
  });
}

/**
 * Apply highlights to matching sentences (on-demand).
 */
export function applyHighlights(
  sentences: Array<{ text: string; score: number }>,
): Promise<void> {
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(() => resolve())
      .withFailureHandler(reject)
      .applyHighlights(sentences);
  });
}

/**
 * Clear all highlights from the document.
 */
export function clearHighlights(): Promise<void> {
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(() => resolve())
      .withFailureHandler(reject)
      .clearHighlights();
  });
}

/**
 * Initialise the sidebar bridge.
 * Called when the React app mounts.
 */
export function initBridge(): void {
  // Nothing to initialise for now
  // Apps Script bridge is available via global `google.script.run`
  console.log('[VeriText] Google Docs bridge initialised');
}