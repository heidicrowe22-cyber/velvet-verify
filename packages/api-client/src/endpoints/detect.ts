import { ApiClient } from '../client';

// Stub for detect endpoint-specific logic
export async function detectText(client: ApiClient, text: string, source: 'google' | 'word' | 'desktop') {
  return client.detect({
    text,
    source,
    documentId: crypto.randomUUID(),
  });
}
