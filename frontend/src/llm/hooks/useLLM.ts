import { useState, useCallback, useRef } from "react";
import type { ChatMessage, LLMProvider, LLMProviderStatus } from "../types";
import { createProvider, type ProviderType, PROVIDER_CONFIGS } from "../factory";

export interface UseLLMReturn {
  status: LLMProviderStatus;
  messages: ChatMessage[];
  init: (providerType: ProviderType, modelId?: string) => Promise<void>;
  send: (userMessage: string) => Promise<void>;
  abort: () => void;
  reset: () => void;
  streaming: boolean;
}

export function useLLM(): UseLLMReturn {
  const [status, setStatus] = useState<LLMProviderStatus>({
    ready: false,
    loading: false,
    error: null,
    progress: 0,
    modelId: "",
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const providerRef = useRef<LLMProvider | null>(null);

  const init = useCallback(async (providerType: ProviderType, modelId?: string) => {
    const resolvedModel =
      modelId ?? PROVIDER_CONFIGS.find((c) => c.type === providerType)!.defaultModel;

    setStatus({
      ready: false,
      loading: true,
      error: null,
      progress: 0,
      modelId: resolvedModel,
    });

    try {
      if (providerRef.current) {
        await providerRef.current.destroy();
      }

      const provider = createProvider(providerType);
      providerRef.current = provider;

      await provider.init(resolvedModel, (progress) => {
        setStatus((prev) => ({ ...prev, progress }));
      });

      setStatus({
        ready: true,
        loading: false,
        error: null,
        progress: 100,
        modelId: resolvedModel,
      });
    } catch (err) {
      setStatus({
        ready: false,
        loading: false,
        error: err instanceof Error ? err.message : String(err),
        progress: 0,
        modelId: resolvedModel,
      });
    }
  }, []);

  const send = useCallback(async (userMessage: string) => {
    if (!providerRef.current) throw new Error("Provider not initialized");

    const userMsg: ChatMessage = { role: "user", content: userMessage };

    setMessages((prev) => [...prev, userMsg]);
    setStreaming(true);

    const assistantMsg: ChatMessage = { role: "assistant", content: "" };
    setMessages((prev) => [...prev, assistantMsg]);

    try {
      const currentMessages = [...messages, userMsg];
      await providerRef.current.chat(currentMessages, {
        onToken: (token) => {
          assistantMsg.content += token;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { ...assistantMsg };
            return updated;
          });
        },
        onDone: () => {
          setStreaming(false);
        },
        onError: (error) => {
          setStreaming(false);
          setStatus((prev) => ({ ...prev, error: error.message }));
        },
      });
    } catch {
      setStreaming(false);
    }
  }, [messages]);

  const abort = useCallback(() => {
    providerRef.current?.abort();
    setStreaming(false);
  }, []);

  const reset = useCallback(() => {
    setMessages([]);
    setStreaming(false);
    setStatus((prev) => ({ ...prev, error: null }));
  }, []);

  return { status, messages, init, send, abort, reset, streaming };
}
