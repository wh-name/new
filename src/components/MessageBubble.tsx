import type { Message } from '../adapters';

interface Props {
  message: Message;
  isStreaming?: boolean;
}

export function MessageBubble({ message, isStreaming }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={`message ${isUser ? 'message-user' : 'message-assistant'}`}>
      <div className="message-avatar">
        {isUser ? '👤' : '🤖'}
      </div>
      <div className="message-content">
        <div className="message-role">{isUser ? '你' : 'AI'}</div>
        <div className="message-text">
          {message.content || (isStreaming ? <span className="cursor-blink">▊</span> : null)}
        </div>
      </div>
    </div>
  );
}
