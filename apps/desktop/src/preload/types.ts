// IPC channel type definitions
// These define the contract between main process and renderer

export interface IpcChannels {
  // App
  'app:get-status': () => unknown;
  'app:update-ready': () => void;

  // Settings
  'settings:get': (key: string) => unknown;
  'settings:set': (key: string, value: unknown) => void;
  'settings:get-all': () => Record<string, unknown>;

  // Windows
  'window:toggle-main': () => void;
  'window:open-settings': () => void;
  'window:open-dashboard': () => void;

  // Tray
  'tray:show-notification': (title: string, body: string) => void;

  // Detection
  'detect:scan-text': (text: string) => unknown;
}

// Shared types used across the app
export interface DetectionResult {
  overallScore: number;
  sentences: SentenceScore[];
  summary: DetectionSummary;
}

export interface SentenceScore {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProb: number;
  label: 'low' | 'medium' | 'high' | 'very-high';
}

export interface DetectionSummary {
  wordCount: number;
  sentenceCount: number;
  avgScore: number;
  processingTimeMs: number;
}

// Declare the window API type
declare global {
  interface Window {
    veritext: {
      getStatus: () => Promise<unknown>;
      getSettings: (key: string) => Promise<unknown>;
      setSettings: (key: string, value: unknown) => Promise<void>;
      getAllSettings: () => Promise<unknown>;
      toggleMainWindow: () => void;
      openSettings: () => void;
      openDashboard: () => void;
      showNotification: (title: string, body: string) => void;
      scanText: (text: string) => Promise<unknown>;
      onUpdateReady: (callback: () => void) => void;
    };
  }
}