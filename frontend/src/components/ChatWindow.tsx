import { useEffect, useRef } from "react";
import type { ChatMessage } from "../llm";

interface Props {
  messages: ChatMessage[];
  streaming: boolean;
}

export function ChatWindow({ messages, streaming }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="chat-window empty">
        <p>Send a message to start chatting with your local LLM.</p>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {messages.map((msg, i) => (
        <div key={i} className={`message ${msg.role}`}>
          <span className="role-badge">{msg.role}</span>
          <div className="content">
            {msg.content || (streaming && i === messages.length - 1 ? "..." : "")}
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
