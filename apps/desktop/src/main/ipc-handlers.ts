import { ipcMain } from 'electron';
import type { TrayManager } from './tray-manager';
import type { DocDetector } from './doc-detector';
import type { WindowManager } from './window-manager';
import type { LocalHttpServer } from './local-http-server';
import type { AuthManager } from './auth-manager';
import type { SettingsManager } from './settings-manager';

interface IpcHandlerDeps {
  trayManager: TrayManager;
  docDetector: DocDetector;
  windowManager: WindowManager;
  httpServer: LocalHttpServer;
  authManager: AuthManager;
  settingsManager: SettingsManager;
}

export function registerIpcHandlers(deps: IpcHandlerDeps): void {
  const { trayManager, windowManager, settingsManager } = deps;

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

  // Detection trigger from UI
  ipcMain.handle('detect:scan-text', async (_event, text: string) => {
    if (deps.httpServer.onDetectionRequest) {
      return await deps.httpServer.onDetectionRequest(text);
    }
    return null;
  });
}