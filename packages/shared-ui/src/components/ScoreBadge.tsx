import React from 'react';
import { getScoreSeverity, getScoreColor } from '../types/detection';

interface ScoreBadgeProps {
  score: number;
  showPercent?: boolean;
}

/**
 * Color-coded confidence badge for individual sentence scores.
 */
export const ScoreBadge: React.FC<ScoreBadgeProps> = ({
  score,
  showPercent = true,
}) => {
  const color = getScoreColor(score);
  const severity = getScoreSeverity(score);

  const severityLabel: Record<string, string> = {
    low: 'Low AI',
    medium: 'Uncertain',
    high: 'Likely AI',
    'very-high': 'AI',
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: 10,
        fontSize: 11,
        fontWeight: 600,
        color: '#fff',
        backgroundColor: color,
        whiteSpace: 'nowrap',
      }}
    >
      <span>{severityLabel[severity]}</span>
      {showPercent && <span>{Math.round(score * 100)}%</span>}
    </span>
  );
};