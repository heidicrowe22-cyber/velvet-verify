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

// Module instances
let trayManager: TrayManager;
let docDetector: DocDetector;
let windowManager: WindowManager;
let httpServer: LocalHttpServer;
let protocolHandler: ProtocolHandler;
let authManager: AuthManager;
let settingsManager: SettingsManager;
let updateManager: UpdateManager;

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

    // Start local HTTP server (for add-in communication)
    httpServer = new LocalHttpServer({ authManager, settingsManager });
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
  });

  app.on('window-all-closed', () => {
    // Don't quit — app lives in system tray
  });
}
