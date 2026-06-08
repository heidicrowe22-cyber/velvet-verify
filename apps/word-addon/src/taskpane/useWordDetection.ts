import { useDetection } from '@veritext/shared-ui';
import {
  getDocumentBody,
  highlightSentences,
  isElectronRunning,
} from './wordBridge';
import { useState, useEffect } from 'react';

/**
 * Word-specific detection hook.
 * Uses local Electron service if available, falls back to cloud API.
 */
export function useWordDetection() {
  const [endpoint, setEndpoint] = useState(
    'http://localhost:49821/detect',
  );

  // On mount, check if Electron is running. If not, use cloud API.
  useEffect(() => {
    isElectronRunning().then((running) => {
      if (!running) {
        setEndpoint('https://api.veritext.app/api/v1/detect');
        console.log('[VeriText] Electron not running, using cloud API');
      }
    });
  }, []);

  return useDetection({
    extractText: getDocumentBody,
    applyHighlight: highlightSentences, // Optional — on-demand only
    source: 'word',
    apiEndpoint: endpoint,
  });
}