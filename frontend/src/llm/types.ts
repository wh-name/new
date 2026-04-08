export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMProviderStatus {
  ready: boolean;
  loading: boolean;
  error: string | null;
  progress: number; // 0-100, model download/init progress
  modelId: string;
}

export interface StreamCallbacks {
  onToken?: (token: string) => void;
  onDone?: (fullText: string) => void;
  onError?: (error: Error) => void;
}

export interface LLMProvider {
  readonly name: string;
  init(modelId: string, onProgress?: (p: number) => void): Promise<void>;
  chat(messages: ChatMessage[], callbacks?: StreamCallbacks): Promise<string>;
  abort(): void;
  destroy(): Promise<void>;
}
