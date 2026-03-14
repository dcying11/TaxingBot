import { cleanAssistantAnswer } from "@/lib/sanitize";
import type { ChatRequest } from "@/lib/types";

export type StreamCallbacks = {
  onChunk: (text: string) => void;
  onDone: (conversationId: string) => void;
};

function parseSseEvents(buffer: string) {
  const events: Array<{ event: string; data: Record<string, unknown> }> = [];
  let rest = buffer;

  let splitIndex = rest.indexOf("\n\n");
  while (splitIndex !== -1) {
    const rawEventBlock = rest.slice(0, splitIndex);
    rest = rest.slice(splitIndex + 2);

    const lines = rawEventBlock.split("\n");
    let eventType = "";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    const rawData = dataLines.join("\n");
    if (!rawData) {
      splitIndex = rest.indexOf("\n\n");
      continue;
    }

    try {
      const parsed = JSON.parse(rawData) as Record<string, unknown>;
      events.push({ event: eventType, data: parsed });
    } catch {
      // Ignore malformed event blocks.
    }

    splitIndex = rest.indexOf("\n\n");
  }

  return { events, rest };
}

export async function streamMessageToAgent(
  payload: ChatRequest,
  callbacks: StreamCallbacks
): Promise<void> {
  const requestId = crypto.randomUUID().slice(0, 8);
  const start = Date.now();

  let response: Response;

  try {
    console.info(`[client/chat][${requestId}] request_start`);
    response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-request-id": requestId,
      },
      body: JSON.stringify(payload),
    });
    console.info(
      `[client/chat][${requestId}] response_received status=${response.status} durationMs=${Date.now() - start}`
    );
  } catch (error) {
    console.error(`[client/chat][${requestId}] network_error durationMs=${Date.now() - start}`, error);
    throw new Error("NETWORK_ERROR");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errorMessage = typeof data?.error === "string" ? data.error : "API_ERROR";
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error("INVALID_RESPONSE");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let doneConversationId = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      callbacks.onDone(doneConversationId);
      return;
    }

    buffer += decoder.decode(value, { stream: true });
    const { events, rest } = parseSseEvents(buffer);
    buffer = rest;

    for (const evt of events) {
      if (evt.event === "chunk") {
        const text = typeof evt.data.text === "string" ? evt.data.text : "";
        if (text) callbacks.onChunk(cleanAssistantAnswer(text));
      } else if (evt.event === "done") {
        doneConversationId =
          typeof evt.data.conversationId === "string" ? evt.data.conversationId : "";
        callbacks.onDone(doneConversationId);
        return;
      } else if (evt.event === "error") {
        throw new Error(
          typeof evt.data.error === "string" ? evt.data.error : "STREAM_INTERRUPTED"
        );
      }
    }
  }
}
