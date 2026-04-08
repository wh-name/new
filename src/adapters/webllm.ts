import type { LLMProvider, Message, ChatOptions, ModelInfo } from './types';

/**
 * WebLLM provider runs models directly in the browser via WebGPU.
 *
 * This is a lazy-loading adapter: the heavy @mlc-ai/web-llm package is
 * only imported when the user actually selects this provider. This keeps
 * the initial bundle small.
 *
 * To enable this provider, install the optional dependency:
 *   npm install @mlc-ai/web-llm
 */

type WebLLMEngine = {
  reload: (model: string) => Promise<void>;
  chat: {
    completions: {
      create: (params: Record<string, unknown>) => Promise<AsyncIterable<Record<string, unknown>>>;
    };
  };
  unload: () => Promise<void>;
};

const AVAILABLE_MODELS: ModelInfo[] = [
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', name: 'Qwen2.5 1.5B (量化)', size: '~1 GB', description: '轻量中文模型，适合浏览器端' },
  { id: 'Llama-3.1-8B-Instruct-q4f16_1-MLC', name: 'Llama 3.1 8B (量化)', size: '~4 GB', description: '高质量英文模型' },
  { id: 'SmolLM2-360M-Instruct-q4f16_1-MLC', name: 'SmolLM2 360M', size: '~200 MB', description: '极轻量模型，快速启动' },
  { id: 'gemma-2-2b-it-q4f16_1-MLC', name: 'Gemma 2 2B', size: '~1.3 GB', description: 'Google 轻量模型' },
];

let engineInstance: WebLLMEngine | null = null;
let loadedModel: string | null = null;

export class WebLLMProvider implements LLMProvider {
  readonly name = 'WebLLM (浏览器端)';

  private onProgress?: (progress: number, text: string) => void;

  constructor(onProgress?: (progress: number, text: string) => void) {
    this.onProgress = onProgress;
  }

  private async getEngine(model: string): Promise<WebLLMEngine> {
    if (engineInstance && loadedModel === model) return engineInstance;

    const webllm = await import('@mlc-ai/web-llm');

    if (engineInstance) {
      await engineInstance.unload();
    }

    const engine = await (webllm as Record<string, unknown> as {
      CreateMLCEngine: (model: string, opts: Record<string, unknown>) => Promise<WebLLMEngine>;
    }).CreateMLCEngine(model, {
      initProgressCallback: (report: { progress: number; text: string }) => {
        this.onProgress?.(report.progress, report.text);
      },
    });

    engineInstance = engine;
    loadedModel = model;
    return engine;
  }

  async chat(
    messages: Message[],
    options: ChatOptions,
    onToken: (token: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const engine = await this.getEngine(options.model);

    const stream = await engine.chat.completions.create({
      messages,
      model: options.model,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
      stream: true,
    });

    for await (const chunk of stream as AsyncIterable<{
      choices: Array<{ delta: { content?: string } }>;
    }>) {
      if (signal?.aborted) break;
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) onToken(delta);
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    return AVAILABLE_MODELS;
  }

  async isAvailable(): Promise<boolean> {
    if (typeof navigator === 'undefined') return false;
    try {
      const gpu = (navigator as Navigator & { gpu?: unknown }).gpu;
      return !!gpu;
    } catch {
      return false;
    }
  }
}
