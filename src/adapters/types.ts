export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  size?: string;
  description?: string;
}

export interface ChatOptions {
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMProvider {
  readonly name: string;

  chat(
    messages: Message[],
    options: ChatOptions,
    onToken: (token: string) => void,
    signal?: AbortSignal,
  ): Promise<void>;

  listModels(): Promise<ModelInfo[]>;

  isAvailable(): Promise<boolean>;
}

export type ProviderType = 'ollama' | 'webllm' | 'openai-compat';
