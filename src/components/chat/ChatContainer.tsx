"use client";

import { useMemo, useState } from "react";
import { ChatInput } from "@/components/chat/ChatInput";
import { ErrorBanner } from "@/components/chat/ErrorBanner";
import { MessageList } from "@/components/chat/MessageList";
import { WelcomeState } from "@/components/chat/WelcomeState";
import { streamMessageToAgent } from "@/lib/api";
import { cleanAssistantAnswer } from "@/lib/sanitize";
import type { Message, SuggestedQuestion } from "@/lib/types";

const defaultQuestions: SuggestedQuestion[] = [
  { id: "q1", text: "活动有哪些？" },
  { id: "q2", text: "我怎么获得证书？" },
  { id: "q3", text: "Mentor 和 Mentee 有什么区别？" },
  { id: "q4", text: "最新通知在哪里看？" },
  { id: "q5", text: "报名和匹配流程是什么？" },
];

const createMessage = (role: Message["role"], content: string): Message => ({
  id: crypto.randomUUID(),
  role,
  content,
});

function mapErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "暂时无法获取回复，请稍后重试";

  if (error.message === "UPSTREAM_TIMEOUT") return "请求超时，请稍后再试";

  if (error.message === "NETWORK_ERROR") return "网络异常，请检查网络后重试";
  if (error.message === "TOO_MANY_REQUESTS") return "提问过于频繁，请稍后再试";
  if (error.message === "MESSAGE_TOO_LONG") return "问题内容过长，请精简到 2000 字以内";
  if (error.message === "INVALID_MESSAGE" || error.message === "EMPTY_MESSAGE") {
    return "请输入有效问题后再发送";
  }

  if (
    error.message === "DIFY_NON_200" ||
    error.message === "INVALID_DIFY_RESPONSE" ||
    error.message === "SERVICE_UNAVAILABLE" ||
    error.message === "INTERNAL_SERVER_ERROR" ||
    error.message === "INVALID_RESPONSE" ||
    error.message === "STREAM_INTERRUPTED"
  ) {
    return "回复中断，请稍后重试";
  }

  return "暂时无法获取回复，请稍后重试";
}

export function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [conversationId, setConversationId] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMessages = messages.length > 0;
  const latestQuestions = useMemo(() => defaultQuestions, []);

  const resetConversation = () => {
    if (isTyping) return;
    setMessages([]);
    setConversationId("");
    setInputValue("");
    setError(null);
  };

  const submit = async () => {
    const trimmed = inputValue.trim();

    if (!trimmed) {
      setError("请输入问题后再发送");
      return;
    }

    if (isTyping) {
      setError("正在生成回复，请稍后发送下一条");
      return;
    }

    const userMessage = createMessage("user", trimmed);
    const assistantPlaceholder = createMessage("assistant", "");

    setError(null);
    setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
    setInputValue("");
    setIsTyping(true);

    try {
      await streamMessageToAgent(
        {
          message: trimmed,
          conversationId,
        },
        {
          onChunk: (text) => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantPlaceholder.id
                  ? { ...item, content: cleanAssistantAnswer(item.content + text) }
                  : item
              )
            );
          },
          onDone: (nextConversationId) => {
            if (nextConversationId) {
              setConversationId(nextConversationId);
            }
          },
        }
      );
    } catch (err) {
      setError(mapErrorMessage(err));
      setMessages((prev) =>
        prev.map((item) =>
          item.id === assistantPlaceholder.id && !item.content.trim()
            ? { ...item, content: "抱歉，回复中断了，请重试一次。" }
            : item
        )
      );
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-4 pb-2 pt-3 sm:px-6 sm:pb-3 sm:pt-5">
        {hasMessages ? (
          <div className="mb-2 w-full">
            <button
              type="button"
              onClick={resetConversation}
              disabled={isTyping}
              className="h-10 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-4 text-sm text-[var(--color-muted)] transition hover:border-[#f1bf65] hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              新建对话
            </button>
          </div>
        ) : null}

        {!hasMessages ? (
          <div className="flex flex-1 items-center py-3 sm:py-5">
            <WelcomeState items={latestQuestions} onPickQuestion={setInputValue} />
          </div>
        ) : (
          <>
            {error ? <ErrorBanner message={error} /> : null}
            <MessageList messages={messages} isTyping={false} />
          </>
        )}
      </main>

      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSubmit={submit}
        disabled={isTyping}
      />
    </div>
  );
}
