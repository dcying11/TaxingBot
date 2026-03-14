import { useEffect, useRef } from "react";
import type { Message } from "@/lib/types";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { TypingIndicator } from "@/components/chat/TypingIndicator";

type MessageListProps = {
  messages: Message[];
  isTyping: boolean;
};

export function MessageList({ messages, isTyping }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        {isTyping ? (
          <div className="flex justify-start">
            <TypingIndicator />
          </div>
        ) : null}
        <div ref={endRef} />
      </div>
    </div>
  );
}
