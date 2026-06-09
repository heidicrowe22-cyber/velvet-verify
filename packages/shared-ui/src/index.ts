// Components
export { BlueBubble } from './components/BlueBubble';
export { OverallScore } from './components/OverallScore';
export { ScoreBadge } from './components/ScoreBadge';
export { SentenceRow } from './components/SentenceRow';
export { SentenceList } from './components/SentenceList';
export { SummaryReport } from './components/SummaryReport';
export { HighlightToggle } from './components/HighlightToggle';
export { SidePanel } from './components/SidePanel';

// Hooks
export { useDetection } from './hooks/useDetection';
export { useDocumentText } from './hooks/useDocumentText';

// Types
export type {
  SentenceScore,
  DetectionResult,
  DetectionConfig,
  DetectionState,
  ScoreSeverity,
  DetectionLabel,
  ApiError,
} from './types/detection';
export {
  getScoreSeverity,
  getDetectionLabel,
  getScoreColor,
} from './types/detection';