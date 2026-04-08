import { useState, type FormEvent } from "react";

interface Props {
  onSend: (message: string) => void;
  onAbort: () => void;
  disabled: boolean;
  streaming: boolean;
}

export function ChatInput({ onSend, onAbort, disabled, streaming }: Props) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setInput("");
  };

  return (
    <form className="chat-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={disabled ? "Initialize a model first..." : "Type a message..."}
        disabled={disabled || streaming}
      />
      {streaming ? (
        <button type="button" className="abort-btn" onClick={onAbort}>
          Stop
        </button>
      ) : (
        <button type="submit" disabled={disabled || !input.trim()}>
          Send
        </button>
      )}
    </form>
  );
}
