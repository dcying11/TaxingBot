import { MarkdownMessage } from "@/components/chat/MarkdownMessage";
import type { Message } from "@/lib/types";

type MessageBubbleProps = {
  message: Message;
};

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-[0_2px_8px_rgba(0,0,0,0.03)] sm:max-w-[80%]",
          isUser
            ? "rounded-br-md bg-[#febd59] text-[#4f3c1b]"
            : "rounded-bl-md border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text)]",
        ].join(" ")}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          message.content.trim() ? (
            <MarkdownMessage content={message.content} />
          ) : (
            <p className="text-xs text-[var(--color-muted)]">正在生成回复，请稍候…</p>
          )
        )}
      </div>
    </div>
  );
}
