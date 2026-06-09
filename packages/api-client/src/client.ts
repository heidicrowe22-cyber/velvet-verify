import type { ApiResponse, DetectionResult, DetectionRequest } from '@veritext/types';

const DEFAULT_BASE_URL = 'http://localhost:49821';
const CLOUD_API_URL = import.meta.env.VITE_CLOUD_API_URL || 'https://api.veritext.app';

interface ApiClientOptions {
  baseUrl?: string;
  authToken?: string;
}

export class ApiClient {
  private baseUrl: string;
  private authToken?: string;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl || DEFAULT_BASE_URL;
    this.authToken = options.authToken;
  }

  setAuthToken(token: string): void {
    this.authToken = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.text();
        return { success: false, error };
      }

      const data = await response.json();
      return { success: true, data };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }
  }

  async detect(request: DetectionRequest): Promise<ApiResponse<DetectionResult>> {
    return this.request<DetectionResult>('/detect', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async health(): Promise<ApiResponse<{ status: string; version: string }>> {
    return this.request('/health');
  }
}

export { DEFAULT_BASE_URL, CLOUD_API_URL };
