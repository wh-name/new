"use client";

import { useRef, KeyboardEvent } from "react";
import { SendHorizontal, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  loading: boolean;
  disabled?: boolean;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  loading,
  disabled,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!loading && value.trim()) onSend();
    }
  }

  function autoResize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }

  return (
    <div className="flex items-end gap-2 rounded-2xl border border-surface-300 bg-surface-200 px-4 py-3 shadow-lg transition-colors focus-within:border-accent/60">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        disabled={disabled || loading}
        onChange={(e) => {
          onChange(e.target.value);
          autoResize();
        }}
        onKeyDown={handleKeyDown}
        placeholder="发送消息… (Enter 发送，Shift+Enter 换行)"
        className={cn(
          "flex-1 resize-none bg-transparent text-sm text-white placeholder-white/30 outline-none",
          "min-h-[24px] max-h-[200px]"
        )}
      />

      <button
        onClick={loading ? onStop : onSend}
        disabled={disabled || (!loading && !value.trim())}
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
          loading
            ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
            : "bg-accent text-white hover:bg-accent-hover disabled:opacity-30"
        )}
      >
        {loading ? <Square size={14} /> : <SendHorizontal size={14} />}
      </button>
    </div>
  );
}
