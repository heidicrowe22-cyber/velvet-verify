import { BrowserWindow, screen } from 'electron';
import { join } from 'path';
import { is } from '@electron-toolkit/utils';
import type { SettingsManager } from './settings-manager';
import type { AuthManager } from './auth-manager';
import type { DetectedDocument } from './doc-detector';

interface WindowManagerOptions {
  settingsManager: SettingsManager;
  authManager: AuthManager;
}

export class WindowManager {
  private settingsManager: SettingsManager;
  private authManager: AuthManager;
  private mainWindow: BrowserWindow | null = null;
  private sidePanelWindow: BrowserWindow | null = null;
  private settingsWindow: BrowserWindow | null = null;
  private dashboardWindow: BrowserWindow | null = null;
  private activeDoc: DetectedDocument | null = null;

  constructor(options: WindowManagerOptions) {
    this.settingsManager = options.settingsManager;
    this.authManager = options.authManager;
  }

  private createBaseWindow(options: Partial<Electron.BrowserWindowConstructorOptions>): BrowserWindow {
    return new BrowserWindow({
      width: 320,
      height: 600,
      show: false,
      frame: true,
      resizable: true,
      title: 'VeriText',
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: false,
        contextIsolation: true,
        nodeIntegration: false,
      },
      ...options,
    });
  }

  private loadRenderer(win: BrowserWindow, hash?: string): void {
    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      const url = process.env['ELECTRON_RENDERER_URL'];
      win.loadURL(hash ? `${url}#${hash}` : url);
    } else {
      win.loadFile(join(__dirname, '../renderer/index.html'), {
        hash: hash || '',
      });
    }
  }

  /**
   * Opens/closes the main application window
   */
  toggleMainWindow(): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      if (this.mainWindow.isVisible()) {
        this.mainWindow.hide();
      } else {
        this.mainWindow.show();
        this.mainWindow.focus();
      }
    } else {
      this.mainWindow = this.createBaseWindow({
        width: 400,
        height: 500,
        title: 'VeriText',
      });
      this.loadRenderer(this.mainWindow, '/');
      this.mainWindow.on('close', (e) => {
        if (!this.mainWindow?.isDestroyed()) {
          e.preventDefault();
          this.mainWindow?.hide();
        }
      });
      this.mainWindow.show();
    }
  }

  focusMainWindow(): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.show();
      this.mainWindow.focus();
    }
  }

  /**
   * Called when DocDetector finds a supported document
   */
  onDocumentDetected(doc: DetectedDocument): void {
    this.activeDoc = doc;
    this.showSidePanel();
  }

  onDocumentClosed(): void {
    this.activeDoc = null;
    this.hideSidePanel();
  }

  private showSidePanel(): void {
    if (this.sidePanelWindow && !this.sidePanelWindow.isDestroyed()) {
      this.sidePanelWindow.show();
      this.sidePanelWindow.focus();
      return;
    }

    // Create a frameless side panel, positioned on the right side
    const displays = screen.getAllDisplays();
    const primaryDisplay = displays[0] || screen.getPrimaryDisplay();
    const { width: screenW, height: screenH } = primaryDisplay.workAreaSize;

    this.sidePanelWindow = this.createBaseWindow({
      width: 320,
      height: Math.min(screenH, 800),
      x: screenW - 320,
      y: 50,
      frame: false,
      resizable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      title: 'VeriText Scanner',
    });

    this.loadRenderer(this.sidePanelWindow, '/scan');

    this.sidePanelWindow.on('close', (e) => {
      if (!this.sidePanelWindow?.isDestroyed()) {
        e.preventDefault();
        this.sidePanelWindow?.hide();
      }
    });

    this.sidePanelWindow.show();
  }

  private hideSidePanel(): void {
    if (this.sidePanelWindow && !this.sidePanelWindow.isDestroyed()) {
      this.sidePanelWindow.hide();
    }
  }

  /**
   * Open scan panel (from tray "Quick Scan")
   */
  openScanPanel(): void {
    this.showSidePanel();
  }

  /**
   * Open settings window
   */
  openSettings(): void {
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.show();
      this.settingsWindow.focus();
      return;
    }

    this.settingsWindow = this.createBaseWindow({
      width: 500,
      height: 400,
      title: 'VeriText Settings',
    });

    this.loadRenderer(this.settingsWindow, '/settings');
    this.settingsWindow.show();
  }

  /**
   * Open dashboard window
   */
  openDashboard(): void {
    if (this.dashboardWindow && !this.dashboardWindow.isDestroyed()) {
      this.dashboardWindow.show();
      this.dashboardWindow.focus();
      return;
    }

    this.dashboardWindow = this.createBaseWindow({
      width: 800,
      height: 600,
      title: 'VeriText Dashboard',
    });

    this.loadRenderer(this.dashboardWindow, '/dashboard');
    this.dashboardWindow.show();
  }

  getActiveDocument(): DetectedDocument | null {
    return this.activeDoc;
  }

  destroyAll(): void {
    [this.mainWindow, this.sidePanelWindow, this.settingsWindow, this.dashboardWindow].forEach((win) => {
      if (win && !win.isDestroyed()) {
        win.destroy();
      }
    });
  }
}
