import type { LLMProvider, Message, ChatOptions, ModelInfo } from './types';

/**
 * OpenAI-compatible API adapter.
 *
 * Works with any server that implements the OpenAI chat completions API:
 * - vLLM
 * - LM Studio
 * - text-generation-webui (with --api flag)
 * - LocalAI
 * - any custom FastAPI / Express wrapper
 */
export class OpenAICompatProvider implements LLMProvider {
  readonly name = 'OpenAI Compatible';
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey = '') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  async chat(
    messages: Message[],
    options: ChatOptions,
    onToken: (token: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: options.model,
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 2048,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`API error (${response.status}): ${text}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response stream');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const payload = trimmed.slice(6);
        if (payload === '[DONE]') return;

        try {
          const data = JSON.parse(payload);
          const delta = data.choices?.[0]?.delta?.content;
          if (delta) onToken(delta);
        } catch {
          // skip malformed SSE
        }
      }
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    const headers: Record<string, string> = {};
    if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;

    const response = await fetch(`${this.baseUrl}/v1/models`, { headers });
    if (!response.ok) throw new Error('Failed to list models');

    const data = await response.json();
    return (data.data ?? []).map((m: Record<string, unknown>) => ({
      id: m.id as string,
      name: m.id as string,
    }));
  }

  async isAvailable(): Promise<boolean> {
    try {
      const headers: Record<string, string> = {};
      if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;
      const resp = await fetch(`${this.baseUrl}/v1/models`, {
        headers,
        signal: AbortSignal.timeout(3000),
      });
      return resp.ok;
    } catch {
      return false;
    }
  }
}
