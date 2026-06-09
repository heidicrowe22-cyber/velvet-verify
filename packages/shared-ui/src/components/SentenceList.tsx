import React, { useState } from 'react';
import { SentenceScore } from '../types/detection';
import { SentenceRow } from './SentenceRow';

interface SentenceListProps {
  sentences: SentenceScore[];
}

/**
 * Expandable sentence breakdown accordion.
 * Shows condensed rows by default; expands to full detail on click.
 */
export const SentenceList: React.FC<SentenceListProps> = ({ sentences }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!sentences || sentences.length === 0) return null;

  const aiCount = sentences.filter((s) => s.aiGenerated).length;
  const totalCount = sentences.length;

  return (
    <div style={{ marginTop: 12 }}>
      {/* Header with count summary */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '10px 4px',
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          fontSize: 14,
          fontWeight: 600,
          color: '#333',
          borderBottom: isExpanded ? '1px solid #E8EAED' : 'none',
        }}
      >
        <span>
          Sentence Analysis
          <span style={{ fontSize: 12, color: '#888', fontWeight: 400, marginLeft: 8 }}>
            {aiCount}/{totalCount} flagged
          </span>
        </span>
        <span style={{ fontSize: 12, color: '#1976D2' }}>
          {isExpanded ? '▲ Hide Details' : '▼ Show Details'}
        </span>
      </button>

      {/* Expandable list */}
      {isExpanded && (
        <div>
          {sentences.map((sentence, index) => (
            <div
              key={index}
              onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
              style={{ cursor: 'pointer' }}
            >
              <SentenceRow
                sentence={sentence}
                expanded={expandedIndex === index}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};