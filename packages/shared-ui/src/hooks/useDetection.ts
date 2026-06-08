import { useState, useRef, useCallback } from 'react';
import { DetectionResult, DetectionState, DetectionConfig } from '../types/detection';

/**
 * Detection flow state machine hook.
 * Abstracted so both add-ins and the desktop app can use the same logic.
 *
 * @param config - Platform-specific config (text extraction, highlighting, source, endpoint)
 */
export function useDetection(config: DetectionConfig) {
  const [state, setState] = useState<DetectionState>({
    status: 'idle',
    result: null,
    error: null,
    lastScanned: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const lastTextRef = useRef<string>('');

  const scan = useCallback(async () => {
    // Abort any in-flight detection
    abortRef.current?.abort();
    const abortController = new AbortController();
    abortRef.current = abortController;

    setState((prev) => ({ ...prev, status: 'scanning', error: null }));

    try {
      // 1. Extract document text
      const text = await config.extractText();

      if (!text || text.trim().length === 0) {
        setState((prev) => ({
          ...prev,
          status: 'idle',
          error: 'No text found in document.',
        }));
        return;
      }

      // Skip if text hasn't changed (avoid redundant scans)
      if (text === lastTextRef.current && state.result) {
        setState((prev) => ({ ...prev, status: 'complete' }));
        return;
      }
      lastTextRef.current = text;

      // 2. Send to detection endpoint
      const response = await fetch(config.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('veritext_token') || ''}`,
          'X-Veritext-Secret': localStorage.getItem('veritext_secret') || '',
        },
        body: JSON.stringify({
          text,
          metadata: {
            source: config.source,
            filename: document.title || 'untitled',
          },
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.error?.message || `Detection failed (${response.status})`,
        );
      }

      const result: DetectionResult = await response.json();

      // 3. Update state with result
      setState({
        status: 'complete',
        result,
        error: null,
        lastScanned: new Date(),
      });

      // 4. Optionally apply inline highlights
      if (config.applyHighlight && result.sentences.length > 0) {
        config.applyHighlight(result.sentences).catch((err) => {
          console.warn('Failed to apply highlights:', err);
        });
      }
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;

      setState((prev) => ({
        ...prev,
        status: 'error',
        error: (err as Error).message || 'Detection failed',
      }));
    }
  }, [config, state.result]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    lastTextRef.current = '';
    setState({
      status: 'idle',
      result: null,
      error: null,
      lastScanned: null,
    });
  }, []);

  return {
    state,
    scan,
    reset,
  };
}