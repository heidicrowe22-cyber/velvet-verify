import { autoUpdater } from 'electron-updater';
import { BrowserWindow } from 'electron';

export class UpdateManager {
  constructor() {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    // Log updates to console
    autoUpdater.logger = console;
    autoUpdater.on('checking-for-update', () => {
      console.log('[UpdateManager] Checking for updates...');
    });
    autoUpdater.on('update-available', (info) => {
      console.log(`[UpdateManager] Update available: ${info.version}`);
    });
    autoUpdater.on('update-not-available', () => {
      console.log('[UpdateManager] No updates available');
    });
    autoUpdater.on('download-progress', (progress) => {
      console.log(`[UpdateManager] Download: ${progress.percent.toFixed(1)}%`);
    });
    autoUpdater.on('update-downloaded', () => {
      console.log('[UpdateManager] Update downloaded');
      // Notify renderer
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send('app:update-ready');
      });
    });
    autoUpdater.on('error', (err) => {
      console.error('[UpdateManager] Update error:', err.message);
    });
  }

  /**
   * Check for updates (called on app start and every 6 hours)
   */
  checkForUpdates(): void {
    autoUpdater.checkForUpdates().catch((err) => {
      console.warn('[UpdateManager] Check failed (expected in dev):', err.message);
    });
  }

  /**
   * Quit and install the downloaded update
   */
  quitAndInstall(): void {
    autoUpdater.quitAndInstall();
  }
}