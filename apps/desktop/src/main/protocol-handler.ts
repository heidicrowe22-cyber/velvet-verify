import { app, protocol } from 'electron';

export class ProtocolHandler {
  private readonly PROTOCOL = 'veritext';

  /**
   * Register the veritext:// protocol handler
   */
  register(): void {
    // Register the protocol
    if (!app.isDefaultProtocolClient(this.PROTOCOL)) {
      app.setAsDefaultProtocolClient(this.PROTOCOL);
    }

    console.log('[ProtocolHandler] Registered veritext:// protocol');
  }

  /**
   * Handle an incoming veritext:// URL
   * Supported paths:
   *   veritext://auth?token=<shared-secret>
   *   veritext://scan?url=<doc-url>
   */
  handleUrl(url: string): void {
    try {
      const parsed = new URL(url);
      const path = parsed.hostname + parsed.pathname;
      const params = parsed.searchParams;

      console.log(`[ProtocolHandler] Received: ${path}`);

      if (path === 'auth' || path === '/auth') {
        const token = params.get('token');
        if (token) {
          console.log('[ProtocolHandler] Auth token received from add-in');
          // Token is handled by AuthManager
        }
      } else if (path === 'scan' || path === '/scan') {
        const docUrl = params.get('url');
        if (docUrl) {
          console.log(`[ProtocolHandler] Scan requested for: ${docUrl}`);
          // Trigger scan — handled by the app
        }
      }
    } catch (err) {
      console.error('[ProtocolHandler] Error handling URL:', err);
    }
  }
}