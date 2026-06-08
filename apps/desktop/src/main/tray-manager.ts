import { Tray, Menu, nativeImage, app } from 'electron';
import { join } from 'path';
import type { WindowManager } from './window-manager';
import type { SettingsManager } from './settings-manager';

export type TrayState = 'idle' | 'active' | 'scanning' | 'result';
export type ResultLevel = 'low' | 'medium' | 'high' | 'very-high';

interface TrayManagerOptions {
  windowManager: WindowManager;
  settingsManager: SettingsManager;
}

export class TrayManager {
  private tray: Tray | null = null;
  private state: TrayState = 'idle';
  private score: number | null = null;
  private windowManager: WindowManager;
  private settingsManager: SettingsManager;

  constructor(options: TrayManagerOptions) {
    this.windowManager = options.windowManager;
    this.settingsManager = options.settingsManager;
    this.createTray();
  }

  private createTray(): void {
    const icon = this.getIconForState('idle');
    this.tray = new Tray(icon);
    this.tray.setToolTip('VeriText - AI Detection');
    this.updateContextMenu();

    // Click opens dashboard / main panel
    this.tray.on('click', () => {
      this.windowManager.toggleMainWindow();
    });
  }

  private getIconForState(state: TrayState, score?: number): nativeImage {
    // Generate a 22x22 icon programmatically based on state
    // In production, these would be actual PNG files
    const size = 22;
    const canvas = Buffer.alloc(size * size * 4, 0);

    // For MVP, create colored dot icons programmatically
    let r = 128, g = 128, b = 128; // Gray (idle)

    switch (state) {
      case 'idle':
        r = 180; g = 180; b = 180; // Light gray
        break;
      case 'active':
        r = 99; g = 102; b = 241; // Indigo
        break;
      case 'scanning':
        r = 99; g = 102; b = 241; // Animated indigo (handled by caller)
        break;
      case 'result':
        if (score !== null) {
          if (score < 30) {
            r = 22; g = 163; b = 74; // Green
          } else if (score < 70) {
            r = 234; g = 179; b = 8; // Yellow
          } else {
            r = 59; g = 130; b = 246; // Blue (for high AI likelihood)
          }
        }
        break;
    }

    // Create simple colored square (will be replaced with proper icons)
    for (let y = 2; y < size - 2; y++) {
      for (let x = 2; x < size - 2; x++) {
        const idx = (y * size + x) * 4;
        canvas[idx] = r;
        canvas[idx + 1] = g;
        canvas[idx + 2] = b;
        canvas[idx + 3] = 255;
      }
    }

    return nativeImage.createFromBuffer(canvas, { width: size, height: size });
  }

  private updateContextMenu(): void {
    if (!this.tray) return;

    const menuItems: Electron.MenuItemConstructorOptions[] = [];

    // Show score if available
    if (this.state === 'result' && this.score !== null) {
      menuItems.push({
        label: `AI Likelihood: ${Math.round(this.score)}%`,
        enabled: false,
      });
      menuItems.push({ type: 'separator' });
    }

    menuItems.push(
      {
        label: 'Open Dashboard',
        click: () => this.windowManager.openDashboard(),
      },
      {
        label: 'Quick Scan',
        click: () => this.windowManager.openScanPanel(),
      },
      { type: 'separator' },
      {
        label: 'Settings',
        click: () => this.windowManager.openSettings(),
      },
      { type: 'separator' },
      {
        label: 'Quit VeriText',
        click: () => {
          this.destroy();
          app.quit();
        },
      },
    );

    this.tray.setContextMenu(Menu.buildFromTemplate(menuItems));
  }

  setState(state: TrayState, score?: number): void {
    this.state = state;
    if (score !== undefined) {
      this.score = score;
    }

    if (this.tray) {
      this.tray.setImage(this.getIconForState(state, this.score ?? undefined));

      // Update tooltip
      const tooltips: Record<TrayState, string> = {
        idle: 'VeriText - Ready',
        active: 'VeriText - Document detected',
        scanning: 'VeriText - Scanning...',
        result: `VeriText - AI Likelihood: ${this.score !== null ? Math.round(this.score) + '%' : 'Complete'}`,
      };
      this.tray.setToolTip(tooltips[state]);

      this.updateContextMenu();
    }
  }

  showNotification(title: string, body: string): void {
    if (this.tray) {
      // Use Electron's built-in notification via main process
      const { Notification } = require('electron');
      new Notification({ title, body }).show();
    }
  }

  destroy(): void {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}
