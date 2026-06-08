import { createServer, InetSocketAddress, RequestListener } from 'http';
import type { AuthManager } from './auth-manager';
import type { SettingsManager } from './settings-manager';
import type { DetectedDocument } from './doc-detector';

interface HttpServerOptions {
  authManager: AuthManager;
  settingsManager: SettingsManager;
}

interface DetectionRequest {
  text: string;
  source: 'google' | 'word';
  documentId: string;
  authToken?: string;
}

interface DetectionResponse {
  overallScore: number;
  sentences: Array<{
    text: string;
    startIndex: number;
    endIndex: number;
    aiProb: number;
    label: 'low' | 'medium' | 'high' | 'very-high';
  }>;
  summary: {
    wordCount: number;
    sentenceCount: number;
    avgScore: number;
    processingTimeMs: number;
  };
}

export class LocalHttpServer {
  private server: ReturnType<typeof createServer> | null = null;
  private authManager: AuthManager;
  private settingsManager: SettingsManager;
  private readonly PORT = 49821;
  private readonly ALLOWED_ORIGINS = [
    'https://docs.google.com',
    'https://*.office.com',
  ];

  // Callback for when detection is requested — set by the app's main logic
  onDetectionRequest: ((text: string) => Promise<DetectionResponse>) | null = null;

  constructor(options: HttpServerOptions) {
    this.authManager = options.authManager;
    this.settingsManager = options.settingsManager;
  }

  async start(): Promise<void> {
    return new Promise((resolve) => {
      this.server = createServer(this.handleRequest.bind(this));
      // Bind to localhost only — not exposed to network
      this.server.listen(this.PORT, '127.0.0.1', () => {
        console.log(`[HTTPServer] Listening on http://127.0.0.1:${this.PORT}`);
        resolve();
      });
    });
  }

  stop(): void {
    if (this.server) {
      this.server.close();
      this.server = null;
      console.log('[HTTPServer] Stopped');
    }
  }

  private handleRequest: RequestListener = (req, res) => {
    // Set CORS headers
    const origin = req.headers['origin'] || '';
    if (this.isAllowedOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    // Handle preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Parse URL
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const path = url.pathname;

    // Route handling
    try {
      switch (path) {
        case '/health':
          this.handleHealth(req, res);
          break;
        case '/detect':
          this.handleDetect(req, res);
          break;
        case '/config':
          this.handleConfig(req, res);
          break;
        default:
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Not found' }));
      }
    } catch (err) {
      console.error('[HTTPServer] Error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal server error' }));
    }
  };

  private isAllowedOrigin(origin: string): boolean {
    return this.ALLOWED_ORIGINS.some(
      (allowed) =>
        origin === allowed ||
        (allowed.startsWith('https://*.') && origin.includes(allowed.replace('*', ''))),
    );
  }

  private async handleHealth(_req: any, res: any): Promise<void> {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        version: '0.1.0',
        modelLoaded: false, // Will be true once detection engine is integrated
      }),
    );
  }

  private async handleDetect(req: any, res: any): Promise<void> {
    // Only accept POST
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    // Parse body
    const body = await this.readBody(req);
    if (!body) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Request body required' }));
      return;
    }

    let requestData: DetectionRequest;
    try {
      requestData = JSON.parse(body);
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
      return;
    }

    // Validate text
    if (!requestData.text || requestData.text.trim().length === 0) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Text is required' }));
      return;
    }

    // Run detection (or return a mock for MVP)
    const startTime = Date.now();
    let result: DetectionResponse;

    if (this.onDetectionRequest) {
      result = await this.onDetectionRequest(requestData.text);
    } else {
      // MVP: Return mock detection results
      const sentences = requestData.text
        .split(/[.!?]+/)
        .filter((s) => s.trim().length > 0)
        .map((sentence, i) => {
          const startIndex = requestData.text.indexOf(sentence);
          const aiProb = 0.1 + (i % 10) * 0.09; // Vary scores for demo
          return {
            text: sentence.trim() + '.',
            startIndex,
            endIndex: startIndex + sentence.length,
            aiProb: Math.min(aiProb, 0.95),
            label: this.getLabel(aiProb),
          };
        });

      const avgScore = sentences.reduce((sum, s) => sum + s.aiProb, 0) / sentences.length;

      result = {
        overallScore: Math.round(avgScore * 100),
        sentences,
        summary: {
          wordCount: requestData.text.split(/\s+/).length,
          sentenceCount: sentences.length,
          avgScore: Math.round(avgScore * 100),
          processingTimeMs: Date.now() - startTime,
        },
      };
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
  }

  private async handleConfig(_req: any, res: any): Promise<void> {
    const settings = this.settingsManager.getAll();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        authToken: await this.authManager.getToken(),
        modelVersion: '0.1.0',
        modelSize: settings.modelSize || 'standard',
      }),
    );
  }

  private getLabel(aiProb: number): 'low' | 'medium' | 'high' | 'very-high' {
    if (aiProb < 0.3) return 'low';
    if (aiProb < 0.7) return 'medium';
    if (aiProb < 0.9) return 'high';
    return 'very-high';
  }

  private readBody(req: any): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => resolve(Buffer.concat(chunks).toString()));
      req.on('error', reject);
    });
  }
}