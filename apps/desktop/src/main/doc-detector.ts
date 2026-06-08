import { exec } from 'child_process';
import { promisify } from 'util';
import { platform } from 'os';
import type { TrayManager } from './tray-manager';
import type { WindowManager } from './window-manager';

const execAsync = promisify(exec);

interface DocDetectorOptions {
  trayManager: TrayManager;
  windowManager: WindowManager;
}

interface DetectedDocument {
  title: string;
  type: 'google-docs' | 'ms-word' | 'unknown';
  windowHandle?: string;
}

export class DocDetector {
  private trayManager: TrayManager;
  private windowManager: WindowManager;
  private pollInterval: ReturnType<typeof setInterval> | null = null;
  private currentDoc: DetectedDocument | null = null;
  private readonly POLL_MS = 2000;

  constructor(options: DocDetectorOptions) {
    this.trayManager = options.trayManager;
    this.windowManager = options.windowManager;
  }

  startPolling(): void {
    console.log('[DocDetector] Starting window title polling...');
    this.pollInterval = setInterval(() => this.poll(), this.POLL_MS);
  }

  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  private async poll(): Promise<void> {
    try {
      const doc = await this.detectActiveDocument();

      if (doc && doc.type !== 'unknown') {
        if (!this.currentDoc || this.currentDoc.title !== doc.title) {
          this.currentDoc = doc;
          console.log(`[DocDetector] Detected: ${doc.title} (${doc.type})`);
          this.trayManager.setState('active');
          this.windowManager.onDocumentDetected(doc);
        }
      } else {
        if (this.currentDoc) {
          console.log('[DocDetector] Document closed or switched away');
          this.currentDoc = null;
          this.trayManager.setState('idle');
          this.windowManager.onDocumentClosed();
        }
      }
    } catch (err) {
      console.error('[DocDetector] Poll error:', err);
    }
  }

  private async detectActiveDocument(): Promise<DetectedDocument | null> {
    const os = platform();

    try {
      let windowTitle: string | null = null;

      if (os === 'win32') {
        // Windows: Use PowerShell to get active window title
        const { stdout } = await execAsync(
          `powershell -Command "$a = Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Form]::ActiveForm.Text; (New-Object -ComObject 'Shell.Application').Windows() | Select-Object -First 1 | ForEach-Object { $_.Document.Title }"`,
        );
        windowTitle = stdout.trim();
        if (!windowTitle) {
          // Fallback: use PowerShell GetProcess
          const { stdout: ps } = await execAsync(
            `powershell -Command "Get-Process | Where-Object { $_.MainWindowTitle -ne '' } | Select-Object -ExpandProperty MainWindowTitle -First 1"`,
          );
          windowTitle = ps.trim();
        }
      } else if (os === 'darwin') {
        // macOS: Use AppleScript
        const { stdout } = await execAsync(
          `osascript -e 'tell application "System Events" to get name of first process whose frontmost is true'`,
        );
        const appName = stdout.trim();
        const { stdout: titleOut } = await execAsync(
          `osascript -e 'tell application "System Events" to get title of first window of first process whose frontmost is true'`,
        );
        windowTitle = titleOut.trim();
        // Combine for context
        if (windowTitle) {
          windowTitle = `${appName} - ${windowTitle}`;
        }
      } else if (os === 'linux') {
        // Linux: Use xdotool
        try {
          const { stdout } = await execAsync('xdotool getactivewindow getwindowname');
          windowTitle = stdout.trim();
        } catch {
          // Fallback: wmctrl
          const { stdout } = await execAsync(
            `wmctrl -l | head -1 | cut -d' ' -f4-`,
          );
          windowTitle = stdout.trim();
        }
      }

      return this.parseWindowTitle(windowTitle);
    } catch {
      return null;
    }
  }

  private parseWindowTitle(title: string | null): DetectedDocument | null {
    if (!title || title.trim() === '') return null;

    const lower = title.toLowerCase();

    // Google Docs detection
    if (lower.includes('- google docs') || lower.includes('google docs')) {
      // Extract document name from title (format: "Doc Name - Google Docs")
      const docName = title.replace(/\s*[-–]\s*Google\s*Docs\s*/i, '').trim();
      return {
        title: docName || title,
        type: 'google-docs',
      };
    }

    // Microsoft Word detection
    if (
      lower.includes('- word') ||
      lower.includes('microsoft word') ||
      lower.includes('- microsoft word')
    ) {
      const docName = title
        .replace(/\s*[-–]\s*(Microsoft\s*)?Word\s*/i, '')
        .trim();
      return {
        title: docName || title,
        type: 'ms-word',
      };
    }

    return { title, type: 'unknown' };
  }

  getCurrentDocument(): DetectedDocument | null {
    return this.currentDoc;
  }
}
