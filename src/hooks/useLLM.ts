import { useState, useRef, useCallback, useMemo } from 'react';
import type { LLMProvider, Message, ModelInfo, ProviderType } from '../adapters';
import { OllamaProvider, WebLLMProvider, OpenAICompatProvider } from '../adapters';

export interface LLMConfig {
  provider: ProviderType;
  model: string;
  temperature: number;
  maxTokens: number;
  ollamaUrl: string;
  openaiUrl: string;
  openaiKey: string;
}

const DEFAULT_CONFIG: LLMConfig = {
  provider: 'ollama',
  model: '',
  temperature: 0.7,
  maxTokens: 2048,
  ollamaUrl: '/ollama',
  openaiUrl: 'http://localhost:8000',
  openaiKey: '',
};

export function useLLM() {
  const [config, setConfig] = useState<LLMConfig>(() => {
    try {
      const saved = localStorage.getItem('llm-config');
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loadingProgress, setLoadingProgress] = useState<{ progress: number; text: string } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const updateConfig = useCallback((patch: Partial<LLMConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...patch };
      localStorage.setItem('llm-config', JSON.stringify(next));
      return next;
    });
  }, []);

  const provider = useMemo<LLMProvider>(() => {
    switch (config.provider) {
      case 'webllm':
        return new WebLLMProvider((progress, text) => {
          setLoadingProgress({ progress, text });
        });
      case 'openai-compat':
        return new OpenAICompatProvider(config.openaiUrl, config.openaiKey);
      case 'ollama':
      default:
        return new OllamaProvider(config.ollamaUrl);
    }
  }, [config.provider, config.ollamaUrl, config.openaiUrl, config.openaiKey]);

  const refreshModels = useCallback(async () => {
    try {
      const list = await provider.listModels();
      setModels(list);
      if (list.length > 0 && !config.model) {
        updateConfig({ model: list[0].id });
      }
    } catch (err) {
      setError(`获取模型列表失败: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [provider, config.model, updateConfig]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;
    if (!config.model) {
      setError('请先选择一个模型');
      return;
    }

    const userMsg: Message = { role: 'user', content };
    const assistantMsg: Message = { role: 'assistant', content: '' };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    setError(null);
    setLoadingProgress(null);

    const abortController = new AbortController();
    abortRef.current = abortController;

    try {
      const allMessages = [...messages, userMsg];

      await provider.chat(
        allMessages,
        {
          model: config.model,
          temperature: config.temperature,
          maxTokens: config.maxTokens,
        },
        (token) => {
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, content: last.content + token };
            }
            return updated;
          });
        },
        abortController.signal,
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(`生成失败: ${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      setIsStreaming(false);
      setLoadingProgress(null);
      abortRef.current = null;
    }
  }, [messages, isStreaming, config, provider]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  return {
    config,
    updateConfig,
    messages,
    isStreaming,
    error,
    models,
    loadingProgress,
    sendMessage,
    stopGeneration,
    clearMessages,
    refreshModels,
    provider,
  };
}
