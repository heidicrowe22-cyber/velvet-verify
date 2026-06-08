import React, { useEffect, useCallback, useState } from 'react';
import { SidePanel } from '@veritext/shared-ui';
import { useWordDetection } from './useWordDetection';
import {
  initWordBridge,
  highlightSentences,
  clearHighlights,
} from './wordBridge';

/**
 * Main App component for the Word task pane.
 */
const App: React.FC = () => {
  const { state, scan } = useWordDetection();
  const [ready, setReady] = useState(false);
  const highlightSupported = true;

  useEffect(() => {
    initWordBridge().then(() => setReady(true));
  }, []);

  const handleScan = useCallback(() => {
    scan();
  }, [scan]);

  const handleToggleHighlight = useCallback(
    async (enabled: boolean) => {
      if (!state.result) return;

      if (enabled) {
        await highlightSentences(state.result.sentences);
      } else {
        await clearHighlights();
      }
    },
    [state.result],
  );

  if (!ready) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#888',
          fontSize: 14,
        }}
      >
        Initialising VeriText...
      </div>
    );
  }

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