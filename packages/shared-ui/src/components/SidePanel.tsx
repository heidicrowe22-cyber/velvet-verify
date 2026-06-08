import React, { useState, useEffect, useCallback } from 'react';
import { DetectionResult, DetectionState } from '../types/detection';
import { BlueBubble } from './BlueBubble';
import { OverallScore } from './OverallScore';
import { SentenceList } from './SentenceList';
import { SummaryReport } from './SummaryReport';
import { HighlightToggle } from './HighlightToggle';

interface SidePanelProps {
  detectionState: DetectionState;
  onScan: () => void;
  onToggleHighlight?: (enabled: boolean) => void;
  highlightSupported?: boolean;
}

/**
 * Main side panel wrapper component.
 * Used in both Google Docs Add-in and Word Add-in.
 * Displays: BlueBubble header → OverallScore → expandable SentenceList → SummaryReport
 */
export const SidePanel: React.FC<SidePanelProps> = ({
  detectionState,
  onScan,
  onToggleHighlight,
  highlightSupported = false,
}) => {
  const [showReport, setShowReport] = useState(false);
  const [showHighlights, setShowHighlights] = useState(false);

  const handleToggleHighlight = useCallback((enabled: boolean) => {
    setShowHighlights(enabled);
    onToggleHighlight?.(enabled);
  }, [onToggleHighlight]);

  // Reset report view when new result comes in
  useEffect(() => {
    if (detectionState.result) {
      setShowReport(false);
    }
  }, [detectionState.result]);

  return (
    <div
      style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#333',
        padding: 12,
        minHeight: 400,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header with Blue Bubble */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 600,
            color: '#1976D2',
          }}
        >
          VeriText
        </h2>
        {detectionState.result && (
          <BlueBubble
            overallScore={detectionState.result.overallScore}
            size="small"
          />
        )}
      </div>

      {/* Status indicator */}
      {detectionState.status === 'scanning' && (
        <div
          style={{
            textAlign: 'center',
            padding: 20,
            color: '#888',
            fontSize: 14,
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <span style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: '#1976D2',
              animation: 'pulse 1s infinite',
              marginRight: 8,
            }} />
            Scanning...
          </div>
        </div>
      )}

      {detectionState.status === 'error' && (
        <div
          style={{
            textAlign: 'center',
            padding: 20,
            color: '#F44336',
            fontSize: 13,
          }}
        >
          <p>{detectionState.error || 'An error occurred during detection.'}</p>
          <button
            onClick={onScan}
            style={{
              marginTop: 8,
              padding: '6px 16px',
              background: '#1976D2',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {detectionState.status === 'idle' && !detectionState.result && (
        <div
          style={{
            textAlign: 'center',
            padding: 40,
            color: '#999',
            fontSize: 14,
          }}
        >
          <p>Open a document and click Scan to check for AI-generated content.</p>
          <button
            onClick={onScan}
            style={{
              marginTop: 12,
              padding: '10px 24px',
              background: '#1976D2',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Scan Document
          </button>
        </div>
      )}

      {/* Detection results */}
      {detectionState.result && (
        <>
          <OverallScore
            score={detectionState.result.overallScore}
            summary={detectionState.result.summary}
          />

          {/* Optional highlight toggle */}
          {highlightSupported && (
            <HighlightToggle
              enabled={showHighlights}
              onChange={handleToggleHighlight}
            />
          )}

          {/* Sentence breakdown */}
          <SentenceList sentences={detectionState.result.sentences} />

          {/* Actions */}
          <div style={{
            display: 'flex',
            gap: 8,
            marginTop: 16,
          }}>
            <button
              onClick={() => setShowReport(!showReport)}
              style={{
                flex: 1,
                padding: '8px 16px',
                background: showReport ? '#E3F2FD' : '#F5F5F5',
                color: '#1976D2',
                border: '1px solid #E0E0E0',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {showReport ? 'Hide Report' : 'View Full Report'}
            </button>
            <button
              onClick={onScan}
              style={{
                padding: '8px 16px',
                background: '#1976D2',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Rescan
            </button>
          </div>

          {/* Full report */}
          {showReport && (
            <div style={{ marginTop: 12 }}>
              <SummaryReport
                result={detectionState.result}
                onClose={() => setShowReport(false)}
              />
            </div>
          )}
        </>
      )}

      {/* Footer */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 12,
          fontSize: 10,
          color: '#BBB',
          textAlign: 'center',
        }}
      >
        VeriText AI Detector v0.1
        {detectionState.lastScanned && (
          <span>
            {' | '}Last scan: {detectionState.lastScanned.toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
};