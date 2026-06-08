import { useState, useCallback, useRef } from 'react';

/**
 * Abstracted document text extraction hook.
 * Each add-in provides its own platform-specific implementation
 * of the `extract` function.
 *
 * @param extract - Platform-specific text extraction function
 * @param interval - Polling interval in ms (default: 5000)
 */
export function useDocumentText(
  extract: () => Promise<string>,
  interval = 5000,
) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const prevHashRef = useRef<string>('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const simpleHash = (str: string): string => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return hash.toString();
  };

  const fetchText = useCallback(async () => {
    setLoading(true);
    try {
      const currentText = await extract();
      const hash = simpleHash(currentText);

      if (hash !== prevHashRef.current) {
        prevHashRef.current = hash;
        setText(currentText);
      }
    } catch (err) {
      console.warn('Failed to extract document text:', err);
    } finally {
      setLoading(false);
    }
  }, [extract]);

  const startPolling = useCallback(() => {
    stopPolling();
    fetchText(); // immediate first fetch
    timerRef.current = setInterval(fetchText, interval);
  }, [fetchText, interval]);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const forceRefresh = useCallback(() => {
    prevHashRef.current = '';
    fetchText();
  }, [fetchText]);

  return {
    text,
    loading,
    startPolling,
    stopPolling,
    forceRefresh,
  };
}