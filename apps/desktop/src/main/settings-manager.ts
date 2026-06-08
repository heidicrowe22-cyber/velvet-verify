import Store from 'electron-store';

interface AppSettings {
  autoLaunch: boolean;
  theme: 'light' | 'dark' | 'system';
  autoDetect: boolean;
  sensitivity: 'low' | 'standard' | 'high';
  panelPosition: 'left' | 'right';
  alwaysOnTop: boolean;
  panelWidth: number;
  modelSize: 'tiny' | 'standard' | 'full';
  hotkey: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  autoLaunch: false,
  theme: 'system',
  autoDetect: true,
  sensitivity: 'standard',
  panelPosition: 'right',
  alwaysOnTop: true,
  panelWidth: 320,
  modelSize: 'standard',
  hotkey: 'Ctrl+Shift+V',
};

export class SettingsManager {
  private store: Store<AppSettings>;

  constructor() {
    this.store = new Store<AppSettings>({
      name: 'veritext-settings',
      defaults: DEFAULT_SETTINGS,
      encryptionKey: 'veritext-settings-key', // In production, derive from machine ID
    });
  }

  get<K extends keyof AppSettings>(key: K): AppSettings[K] {
    return this.store.get(key);
  }

  set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    this.store.set(key, value);
  }

  getAll(): AppSettings {
    return this.store.store;
  }

  reset(): void {
    this.store.clear();
    this.store.store = { ...DEFAULT_SETTINGS };
  }
}