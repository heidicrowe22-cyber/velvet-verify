import { contextBridge, ipcRenderer } from 'electron';
import type { IpcChannels } from './types';

// Expose a safe API to the renderer process
const api = {
  // App status
  getStatus: (): Promise<unknown> => ipcRenderer.invoke('app:get-status'),

  // Settings
  getSettings: (key: string): Promise<unknown> =>
    ipcRenderer.invoke('settings:get', key),
  setSettings: (key: string, value: unknown): Promise<void> =>
    ipcRenderer.invoke('settings:set', key, value),
  getAllSettings: (): Promise<unknown> =>
    ipcRenderer.invoke('settings:get-all'),

  // Windows
  toggleMainWindow: (): void => ipcRenderer.send('window:toggle-main'),
  openSettings: (): void => ipcRenderer.send('window:open-settings'),
  openDashboard: (): void => ipcRenderer.send('window:open-dashboard'),

  // Notifications
  showNotification: (title: string, body: string): void =>
    ipcRenderer.send('tray:show-notification', title, body),

  // Detection
  scanText: (text: string): Promise<unknown> =>
    ipcRenderer.invoke('detect:scan-text', text),

  // Listen for updates
  onUpdateReady: (callback: () => void): void => {
    ipcRenderer.on('app:update-ready', callback);
  },
};

contextBridge.exposeInMainWorld('veritext', api);