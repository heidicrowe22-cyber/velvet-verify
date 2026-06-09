import React from 'react';
import { getDetectionLabel } from '../types/detection';

interface BlueBubbleProps {
  overallScore: number;
  onClick?: () => void;
  size?: 'small' | 'medium';
}

/**
 * 🔵 Small blue bubble indicator showing overall AI detection status.
 * Sits in the side panel header as a subtle glanceable indicator.
 */
export const BlueBubble: React.FC<BlueBubbleProps> = ({
  overallScore,
  onClick,
  size = 'small',
}) => {
  const label = getDetectionLabel(overallScore);

  const dotColors: Record<string, string> = {
    human: '#4CAF50',
    uncertain: '#FFC107',
    'likely-ai': '#FF9800',
    'almost-certainly-ai': '#F44336',
  };

  const dotColor = dotColors[label] || '#1976D2';

  const sizeStyles = size === 'small'
    ? { width: 12, height: 12, fontSize: 9 }
    : { width: 20, height: 20, fontSize: 12 };

  return (
    <button
      onClick={onClick}
      title={`${Math.round(overallScore * 100)}% AI likelihood - ${label}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        border: '1px solid #E0E0E0',
        borderRadius: 16,
        background: '#FFFFFF',
        cursor: onClick ? 'pointer' : 'default',
        fontSize: 12,
        color: '#333',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        transition: 'box-shadow 0.2s',
      }}
    >
      <span
        style={{
          width: sizeStyles.width,
          height: sizeStyles.height,
          borderRadius: '50%',
          backgroundColor: dotColor,
          display: 'inline-block',
        }}
      />
      <span>
        {Math.round(overallScore * 100)}% AI
      </span>
    </button>
  );
};