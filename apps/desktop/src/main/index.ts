import { app, BrowserWindow } from 'electron';
import { join } from 'path';
import { TrayManager } from './tray-manager';
import { DocDetector } from './doc-detector';
import { WindowManager } from './window-manager';
import { LocalHttpServer } from './local-http-server';
import { ProtocolHandler } from './protocol-handler';
import { AuthManager } from './auth-manager';
import { SettingsManager } from './settings-manager';
import { UpdateManager } from './update-manager';
import { registerIpcHandlers } from './ipc-handlers';

import { Worker } from 'worker_threads';
import { join } from 'path';
import type { DetectionResult, ConfidenceLabel } from '@veritext/detection-engine';

// Module instances
let trayManager: TrayManager;
let docDetector: DocDetector;
let windowManager: WindowManager;
let httpServer: LocalHttpServer;
let protocolHandler: ProtocolHandler;
let authManager: AuthManager;
let settingsManager: SettingsManager;
let updateManager: UpdateManager;

// Detection worker
let detectionWorker: Worker | null = null;
let workerRequestId = 0;
const pendingRequests = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

/**
 * Send a request to the detection worker and wait for the response.
 */
function sendWorkerRequest(type: string, payload?: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!detectionWorker) {
      reject(new Error('Detection worker not initialized'));
      return;
    }
    const requestId = `req_${++workerRequestId}`;
    pendingRequests.set(requestId, { resolve, reject });
    detectionWorker.postMessage({ type, payload, requestId });
  });
}

/**
 * Map @veritext/detection-engine confidence labels to HTTP server labels.
 */
function mapConfidenceLabel(label: ConfidenceLabel): 'low' | 'medium' | 'high' | 'very-high' {
  switch (label) {
    case 'human': return 'low';
    case 'uncertain': return 'medium';
    case 'likely-ai': return 'high';
    case 'ai': return 'very-high';
  }
}

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    // Handle veritext:// deep links on second instance
    const veritextUrl = argv.find((arg) => arg.startsWith('veritext://'));
    if (veritextUrl && protocolHandler) {
      protocolHandler.handleUrl(veritextUrl);
    }
    // Focus existing window
    if (windowManager) {
      windowManager.focusMainWindow();
    }
  });

  app.whenReady().then(async () => {
    console.log('[VeriText] App ready, initializing modules...');

    // Initialize settings first (other modules depend on it)
    settingsManager = new SettingsManager();

    // Initialize auth
    authManager = new AuthManager();

    // Register protocol handler
    protocolHandler = new ProtocolHandler();
    protocolHandler.register();

    // Start detection worker thread
    detectionWorker = new Worker(join(__dirname, '../worker/detection-worker.js'), {
      workerData: { modelVariant: 'standard' },
    });
    detectionWorker.on('message', (msg: { requestId: string; payload: unknown }) => {
      const pending = pendingRequests.get(msg.requestId);
      if (pending) {
        pending.resolve(msg.payload);
        pendingRequests.delete(msg.requestId);
      }
    });
    detectionWorker.on('error', (err) => {
      console.error('[DetectionWorker] Error:', err);
    });

    // Initialize the detection engine in the worker
    await sendWorkerRequest('init', { modelVariant: 'standard' });
    console.log('[DetectionWorker] Engine initialized');

    // Start local HTTP server (for add-in communication)
    httpServer = new LocalHttpServer({ authManager, settingsManager });

    // Wire the HTTP server to use the real detection engine
    httpServer.onDetectionRequest = async (text: string) => {
      const result = await sendWorkerRequest('detect', { text }) as DetectionResult;
      // Convert detection engine types to HTTP response format
      return {
        overallScore: result.summary.overallScore,
        sentences: result.sentences.map((s) => ({
          text: s.text,
          startIndex: s.startIndex,
          endIndex: s.endIndex,
          aiProb: s.aiProb,
          label: mapConfidenceLabel(s.label),
        })),
        summary: {
          wordCount: result.summary.totalSentences > 0 ? text.split(/\s+/).length : 0,
          sentenceCount: result.summary.totalSentences,
          avgScore: result.summary.overallScore,
          processingTimeMs: result.inferenceTimeMs,
        },
      };
    };

    await httpServer.start();

    // Initialize window manager
    windowManager = new WindowManager({ settingsManager, authManager });

    // Initialize tray
    trayManager = new TrayManager({ windowManager, settingsManager });

    // Initialize document detector (polls for Google Docs / Word)
    docDetector = new DocDetector({ trayManager, windowManager });
    docDetector.startPolling();

    // Register IPC handlers
    registerIpcHandlers({
      trayManager,
      docDetector,
      windowManager,
      httpServer,
      authManager,
      settingsManager,
      detectionWorker,
    });

    // Initialize auto-updater
    updateManager = new UpdateManager();
    updateManager.checkForUpdates();

    console.log('[VeriText] All modules initialized successfully');
  });

  // macOS: handle veritext:// URLs via open-url event
  app.on('open-url', (event, url) => {
    event.preventDefault();
    if (protocolHandler) {
      protocolHandler.handleUrl(url);
    }
  });

  // Handle activate event (macOS dock click)
  app.on('activate', () => {
    if (windowManager) {
      windowManager.toggleMainWindow();
    }
  });

  // Clean up on quit
  app.on('will-quit', () => {
    if (docDetector) docDetector.stopPolling();
    if (httpServer) httpServer.stop();
    if (trayManager) trayManager.destroy();
    if (windowManager) windowManager.destroyAll();
    if (detectionWorker) {
      detectionWorker.postMessage({ type: 'dispose', requestId: 'quit' });
      setTimeout(() => detectionWorker?.terminate(), 1000);
    }
  });

  app.on('window-all-closed', () => {
    // Don't quit — app lives in system tray
  });
}
