import React from 'react';
import { SentenceScore, getScoreColor } from '../types/detection';
import { ScoreBadge } from './ScoreBadge';

interface SentenceRowProps {
  sentence: SentenceScore;
  expanded?: boolean;
}

/**
 * Single sentence row in the expandable breakdown.
 * Shows text snippet + score badge + color-coded left border.
 */
export const SentenceRow: React.FC<SentenceRowProps> = ({ sentence, expanded = false }) => {
  const color = getScoreColor(sentence.score);
  const truncated = sentence.text.length > 120
    ? sentence.text.slice(0, 120) + '...'
    : sentence.text;

  if (!expanded) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 4px',
          borderBottom: '1px solid #F0F0F0',
        }}
      >
        <div
          style={{
            width: 4,
            height: 32,
            borderRadius: 2,
            backgroundColor: color,
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1, fontSize: 13, color: '#333', lineHeight: 1.3 }}>
          {truncated}
        </div>
        <ScoreBadge score={sentence.score} />
      </div>
    );
  }

  // Expanded view with full text
  return (
    <div
      style={{
        padding: '10px 8px',
        borderBottom: '1px solid #E8EAED',
        background: sentence.aiGenerated ? '#FFF8F8' : '#F8FFF8',
      }}
    >
      <div style={{ fontSize: 13, color: '#333', lineHeight: 1.5, marginBottom: 8 }}>
        {sentence.text}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ScoreBadge score={sentence.score} />
        <span style={{ fontSize: 11, color: '#888' }}>
          {sentence.aiGenerated ? 'Flagged as AI-generated' : 'Likely human-written'}
        </span>
      </div>
    </div>
  );
};