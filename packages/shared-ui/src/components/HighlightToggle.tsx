import React from 'react';

interface HighlightToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}

/**
 * Optional "Show in document" toggle for inline highlights.
 * Only shown when the platform supports inline highlighting.
 */
export const HighlightToggle: React.FC<HighlightToggleProps> = ({
  enabled,
  onChange,
  disabled = false,
}) => {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 4px',
        fontSize: 13,
        color: disabled ? '#BBB' : '#555',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        style={{
          width: 16,
          height: 16,
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      />
      <span>Show highlights in document</span>
    </label>
  );
};