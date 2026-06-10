import { ipcMain } from 'electron';
import type { TrayManager } from './tray-manager';
import type { DocDetector } from './doc-detector';
import type { WindowManager } from './window-manager';
import type { LocalHttpServer } from './local-http-server';
import type { AuthManager } from './auth-manager';
import type { SettingsManager } from './settings-manager';
import type { Worker } from 'worker_threads';

interface IpcHandlerDeps {
  trayManager: TrayManager;
  docDetector: DocDetector;
  windowManager: WindowManager;
  httpServer: LocalHttpServer;
  authManager: AuthManager;
  settingsManager: SettingsManager;
  detectionWorker?: Worker | null;
}

// Detection worker helper
let workerRequestId = 0;
const pendingRequests = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

function sendWorkerRequest(worker: Worker, type: string, payload?: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const requestId = `ipc_${++workerRequestId}`;
    pendingRequests.set(requestId, { resolve, reject });
    worker.postMessage({ type, payload, requestId });
  });
}

export function registerIpcHandlers(deps: IpcHandlerDeps): void {
  const { trayManager, windowManager, settingsManager, detectionWorker } = deps;

  // Wire up worker response handler
  if (detectionWorker) {
    detectionWorker.on('message', (msg: { requestId: string; payload: unknown }) => {
      const pending = pendingRequests.get(msg.requestId);
      if (pending) {
        pending.resolve(msg.payload);
        pendingRequests.delete(msg.requestId);
      }
    });
  }

  // Status queries
  ipcMain.handle('app:get-status', () => {
    return {
      doc: windowManager.getActiveDocument(),
      settings: settingsManager.getAll(),
    };
  });

  // Settings
  ipcMain.handle('settings:get', (_event, key: string) => {
    return settingsManager.get(key as any);
  });

  ipcMain.handle('settings:set', (_event, key: string, value: unknown) => {
    settingsManager.set(key as any, value as any);
  });

  ipcMain.handle('settings:get-all', () => {
    return settingsManager.getAll();
  });

  // Window actions (called from renderer)
  ipcMain.on('window:toggle-main', () => {
    windowManager.toggleMainWindow();
  });

  ipcMain.on('window:open-settings', () => {
    windowManager.openSettings();
  });

  ipcMain.on('window:open-dashboard', () => {
    windowManager.openDashboard();
  });

  // Tray notifications
  ipcMain.on('tray:show-notification', (_event, title: string, body: string) => {
    trayManager.showNotification(title, body);
  });

  // Detection trigger from UI — uses real detection engine via worker
  ipcMain.handle('detect:scan-text', async (_event, text: string) => {
    // Try worker first
    if (detectionWorker) {
      try {
        const result = await sendWorkerRequest(detectionWorker, 'detect', { text });
        return result;
      } catch {
        // Fall through to HTTP server
      }
    }
    // Fallback: use HTTP server callback (which also uses worker)
    if (deps.httpServer.onDetectionRequest) {
      return await deps.httpServer.onDetectionRequest(text);
    }
    return null;
  });
}