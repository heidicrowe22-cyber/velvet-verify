import React, { useEffect } from 'react';
import { SidePanel } from '@veritext/shared-ui';
import { useGoogleDetection } from './useGoogleDetection';
import { initBridge, clearHighlights, applyHighlights } from './googleDocsBridge';

/**
 * Main App component for the Google Docs sidebar.
 */
const App: React.FC = () => {
  const { state, scan } = useGoogleDetection();
  const highlightSupported = true; // Google Docs supports highlighting via Apps Script

  useEffect(() => {
    initBridge();
  }, []);

  const handleScan = () => {
    scan();
  };

  const handleToggleHighlight = useCallback(async (enabled: boolean) => {
    if (!state.result) return;

    if (enabled) {
      await applyHighlights(state.result.sentences.map((s) => ({
        text: s.text,
        score: s.score,
      })));
    } else {
      await clearHighlights();
    }
  }, [state.result]);

  return (
    <SidePanel
      detectionState={state}
      onScan={handleScan}
      onToggleHighlight={handleToggleHighlight}
      highlightSupported={highlightSupported}
    />
  );
};

export default App;