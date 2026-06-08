import React from 'react';
import { DetectionResult, getScoreSeverity } from '../types/detection';

interface SummaryReportProps {
  result: DetectionResult;
  onClose?: () => void;
}

/**
 * Detailed summary report view.
 * Shows statistics, per-severity breakdown, and recommendations.
 */
export const SummaryReport: React.FC<SummaryReportProps> = ({ result, onClose }) => {
  const totalSentences = result.sentences.length;
  const aiSentences = result.sentences.filter((s) => s.aiGenerated).length;
  const humanSentences = totalSentences - aiSentences;

  const severityCounts = {
    low: result.sentences.filter((s) => getScoreSeverity(s.score) === 'low').length,
    medium: result.sentences.filter((s) => getScoreSeverity(s.score) === 'medium').length,
    high: result.sentences.filter((s) => getScoreSeverity(s.score) === 'high').length,
    'very-high': result.sentences.filter((s) => getScoreSeverity(s.score) === 'very-high').length,
  };

  return (
    <div style={{
      padding: 16,
      background: '#FAFBFC',
      borderRadius: 12,
      border: '1px solid #E8EAED',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
      }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#333' }}>
          Full Report
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: 18,
              color: '#888',
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Statistics cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8,
        marginBottom: 16,
      }}>
        <StatCard label="Total Sentences" value={totalSentences} />
        <StatCard label="AI Flagged" value={aiSentences} color="#F44336" />
        <StatCard label="Human-written" value={humanSentences} color="#4CAF50" />
        <StatCard label="Overall Score" value={`${Math.round(result.overallScore * 100)}%`} />
      </div>

      {/* Severity breakdown */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 8 }}>
          Severity Breakdown
        </div>
        <SeverityBar label="Low (human)" count={severityCounts.low} total={totalSentences} color="#4CAF50" />
        <SeverityBar label="Uncertain" count={severityCounts.medium} total={totalSentences} color="#FFC107" />
        <SeverityBar label="Likely AI" count={severityCounts.high} total={totalSentences} color="#FF9800" />
        <SeverityBar label="AI" count={severityCounts['very-high']} total={totalSentences} color="#F44336" />
      </div>

      {/* Summary text */}
      <div style={{
        padding: 12,
        background: '#fff',
        borderRadius: 8,
        border: '1px solid #E8EAED',
        fontSize: 13,
        color: '#555',
        lineHeight: 1.5,
      }}>
        {result.summary}
      </div>

      {/* Scan info */}
      <div style={{
        marginTop: 12,
        fontSize: 11,
        color: '#999',
        textAlign: 'right',
      }}>
        Scan ID: {result.scanId.slice(0, 8)}...
        {result.processingTimeMs && ` | ${result.processingTimeMs}ms`}
      </div>
    </div>
  );
};

/** Small stat card */
const StatCard: React.FC<{
  label: string;
  value: string | number;
  color?: string;
}> = ({ label, value, color }) => (
  <div style={{
    padding: '10px 12px',
    background: '#fff',
    borderRadius: 8,
    border: '1px solid #E8EAED',
  }}>
    <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>{label}</div>
    <div style={{
      fontSize: 20,
      fontWeight: 700,
      color: color || '#333',
    }}>
      {value}
    </div>
  </div>
);

/** Severity distribution bar */
const SeverityBar: React.FC<{
  label: string;
  count: number;
  total: number;
  color: string;
}> = ({ label, count, total, color }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 4,
    }}>
      <span style={{ width: 90, fontSize: 12, color: '#666' }}>{label}</span>
      <div style={{
        flex: 1,
        height: 8,
        borderRadius: 4,
        background: '#E8EAED',
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          borderRadius: 4,
          backgroundColor: color,
          transition: 'width 0.3s',
        }} />
      </div>
      <span style={{ width: 40, fontSize: 12, color: '#555', textAlign: 'right' }}>
        {count}
      </span>
    </div>
  );
};