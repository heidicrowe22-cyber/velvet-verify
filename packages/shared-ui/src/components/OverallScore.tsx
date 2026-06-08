import React from 'react';
import { getDetectionLabel, getScoreColor } from '../types/detection';

interface OverallScoreProps {
  score: number;
  summary?: string;
}

/**
 * Large prominent AI likelihood score display.
 * Shows the percentage with a color-coded ring/gauge.
 */
export const OverallScore: React.FC<OverallScoreProps> = ({ score, summary }) => {
  const percentage = Math.round(score * 100);
  const color = getScoreColor(score);
  const label = getDetectionLabel(score);

  const labelText: Record<string, string> = {
    human: 'Human-written',
    uncertain: 'Uncertain',
    'likely-ai': 'Likely AI-generated',
    'almost-certainly-ai': 'Almost Certainly AI',
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '16px',
      background: '#FAFBFC',
      borderRadius: 12,
      border: '1px solid #E8EAED',
    }}>
      {/* Circular gauge */}
      <div style={{
        position: 'relative',
        width: 100,
        height: 100,
        marginBottom: 12,
      }}>
        <svg width="100" height="100" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50" cy="50" r="44"
            fill="none"
            stroke="#E8EAED"
            strokeWidth="8"
          />
          {/* Score arc */}
          <circle
            cx="50" cy="50" r="44"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeDasharray={`${percentage * 2.76} 276`}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
          />
        </svg>
        {/* Percentage text centered */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0,
          width: '100%', height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 28,
          fontWeight: 700,
          color,
        }}>
          {percentage}%
        </div>
      </div>

      {/* Label */}
      <div style={{
        fontSize: 16,
        fontWeight: 600,
        color: color,
        marginBottom: 4,
      }}>
        {labelText[label]}
      </div>

      {/* Summary text */}
      {summary && (
        <div style={{
          fontSize: 12,
          color: '#666',
          textAlign: 'center',
          lineHeight: 1.4,
        }}>
          {summary}
        </div>
      )}
    </div>
  );
};