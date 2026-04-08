"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { ModelSelector } from "./ModelSelector";
import { Sidebar } from "./Sidebar";
import { generateId, generateTitle } from "@/lib/utils";
import type { Conversation, Message } from "@/types";
import { Settings2, BotMessageSquare } from "lucide-react";

const STORAGE_KEY = "llm_chat_conversations";

function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveConversations(convs: Conversation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(convs));
}

function newConversation(model: string): Conversation {
  return {
    id: generateId(),
    title: "新对话",
    model,
    messages: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export function ChatWindow() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [model, setModel] = useState("llama3");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [showSettings, setShowSettings] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Hydrate from localStorage
  useEffect(() => {
    const saved = loadConversations();
    setConversations(saved);
    if (saved.length > 0) setActiveId(saved[0].id);
  }, []);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  // Auto-scroll when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.messages]);

  const updateConversations = useCallback((updated: Conversation[]) => {
    setConversations(updated);
    saveConversations(updated);
  }, []);

  function createNew() {
    const conv = newConversation(model);
    const updated = [conv, ...conversations];
    updateConversations(updated);
    setActiveId(conv.id);
    setInput("");
  }

  function deleteConversation(id: string) {
    const updated = conversations.filter((c) => c.id !== id);
    updateConversations(updated);
    if (activeId === id) setActiveId(updated[0]?.id ?? null);
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return;

    let conv = active;
    if (!conv) {
      conv = newConversation(model);
      const updated = [conv, ...conversations];
      updateConversations(updated);
      setActiveId(conv.id);
    }

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      content: input.trim(),
      createdAt: new Date(),
    };

    const assistantMsg: Message = {
      id: generateId(),
      role: "assistant",
      content: "",
      createdAt: new Date(),
    };

    const updatedMessages = [...conv.messages, userMsg, assistantMsg];
    const updatedConv: Conversation = {
      ...conv,
      model,
      messages: updatedMessages,
      title:
        conv.messages.length === 0
          ? generateTitle(userMsg.content)
          : conv.title,
      updatedAt: new Date(),
    };

    const updatedConvs = conversations.map((c) =>
      c.id === updatedConv.id ? updatedConv : c
    );
    // If this is a brand-new conversation not yet in the list, prepend it
    if (!conversations.find((c) => c.id === updatedConv.id)) {
      updatedConvs.unshift(updatedConv);
    }
    updateConversations(updatedConvs);
    setInput("");

    // --- Streaming fetch ---
    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          model,
          temperature,
          messages: updatedConv.messages
            .filter((m) => m.role !== "assistant" || m.content)
            .slice(0, -1) // exclude the empty assistant placeholder
            .map(({ role, content }) => ({ role, content })),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      if (!res.body) throw new Error("Empty response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });

        // Update assistant message in place
        setConversations((prev) => {
          const copy = prev.map((c) => {
            if (c.id !== updatedConv.id) return c;
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsg.id
                  ? { ...m, content: accumulated }
                  : m
              ),
            };
          });
          saveConversations(copy);
          return copy;
        });
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === "AbortError") return;
      const errText =
        err instanceof Error ? err.message : "未知错误，请检查 Ollama 是否已启动";
      setConversations((prev) => {
        const copy = prev.map((c) => {
          if (c.id !== updatedConv.id) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: `❌ 错误：${errText}` }
                : m
            ),
          };
        });
        saveConversations(copy);
        return copy;
      });
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function stopGeneration() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  return (
    <div className="flex h-screen bg-surface text-white">
      {/* Sidebar */}
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={createNew}
        onDelete={deleteConversation}
      />

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Toolbar */}
        <header className="flex items-center justify-between border-b border-surface-300 bg-surface-100 px-4 py-3">
          <ModelSelector
            selected={model}
            onChange={(m) => {
              setModel(m);
              if (active) {
                const updated = conversations.map((c) =>
                  c.id === active.id ? { ...c, model: m } : c
                );
                updateConversations(updated);
              }
            }}
          />

          <button
            onClick={() => setShowSettings((v) => !v)}
            className="rounded-lg p-2 text-white/40 transition-colors hover:bg-surface-300 hover:text-white"
            title="参数设置"
          >
            <Settings2 size={16} />
          </button>
        </header>

        {/* Settings panel */}
        {showSettings && (
          <div className="border-b border-surface-300 bg-surface-100 px-4 py-3 text-sm text-white/70">
            <label className="flex items-center gap-3">
              <span className="w-24 shrink-0">温度 (temperature)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="flex-1 accent-accent"
              />
              <span className="w-8 text-right">{temperature.toFixed(2)}</span>
            </label>
            <p className="mt-1 text-xs text-white/30">
              数值越低输出越确定，越高越有创意
            </p>
          </div>
        )}

        {/* Messages */}
        <main className="flex-1 overflow-y-auto">
          {!active || active.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-white/20">
              <BotMessageSquare size={56} strokeWidth={1} />
              <p className="text-sm">选择或新建一个对话开始聊天</p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-4">
              {active.messages.map((msg, i) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  streaming={
                    streaming &&
                    i === active.messages.length - 1 &&
                    msg.role === "assistant"
                  }
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {/* Input */}
        <footer className="border-t border-surface-300 bg-surface-100 px-4 py-4">
          <div className="mx-auto max-w-3xl">
            <ChatInput
              value={input}
              onChange={setInput}
              onSend={sendMessage}
              onStop={stopGeneration}
              loading={streaming}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}
