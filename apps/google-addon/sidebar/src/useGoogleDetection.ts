import { useCallback } from 'react';
import { useDetection } from '@veritext/shared-ui';
import { getDocumentText, applyHighlights } from './googleDocsBridge';

/**
 * Google Docs-specific detection hook.
 * Uses the cloud API since Apps Script cannot reach localhost.
 */
export function useGoogleDetection() {
  return useDetection({
    extractText: getDocumentText,
    applyHighlight: applyHighlights, // Optional — on-demand only
    source: 'google',
    apiEndpoint: 'https://api.veritext.app/api/v1/detect',
  });
}