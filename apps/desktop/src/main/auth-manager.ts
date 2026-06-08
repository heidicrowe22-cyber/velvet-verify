import { safeStorage } from 'electron';
import { randomBytes } from 'crypto';

interface AuthState {
  isAuthenticated: boolean;
  userId?: string;
  email?: string;
  token?: string;
}

export class AuthManager {
  private authState: AuthState = {
    isAuthenticated: false,
  };

  constructor() {
    this.loadAuthState();
  }

  private loadAuthState(): void {
    try {
      if (safeStorage.isEncryptionAvailable()) {
        // In a real implementation, load encrypted token from electron-store
        console.log('[AuthManager] OS-level encryption is available');
      }
    } catch {
      console.warn('[AuthManager] safeStorage not available, using fallback');
    }
  }

  /**
   * Generate a shared secret for add-in authentication
   */
  async generateSharedSecret(): Promise<string> {
    const secret = randomBytes(32).toString('hex');
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(secret);
      // Store encrypted secret
      return secret;
    }
    return secret;
  }

  /**
   * Get the current auth token
   */
  async getToken(): Promise<string | null> {
    return this.authState.token || null;
  }

  /**
   * Set authentication state after OAuth flow
   */
  setAuthenticated(userId: string, email: string, token: string): void {
    this.authState = {
      isAuthenticated: true,
      userId,
      email,
      token,
    };
    console.log(`[AuthManager] Authenticated as ${email}`);
  }

  /**
   * Clear authentication state
   */
  clearAuth(): void {
    this.authState = { isAuthenticated: false };
    console.log('[AuthManager] Authentication cleared');
  }

  isAuthenticated(): boolean {
    return this.authState.isAuthenticated;
  }
}