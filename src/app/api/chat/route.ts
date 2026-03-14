import { NextResponse } from "next/server";
import { cleanAssistantAnswer } from "@/lib/sanitize";
import type { ChatRequest } from "@/lib/types";

const DIFY_BASE_URL = process.env.DIFY_BASE_URL;
const DIFY_API_KEY = process.env.DIFY_API_KEY;
const DIFY_TIMEOUT_MS = 180_000;
const MAX_MESSAGE_LENGTH = 2000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

type RateBucket = {
  count: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateBucket>();

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const existing = rateLimitStore.get(ip);

  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(ip, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  existing.count += 1;
  return existing.count > RATE_LIMIT_MAX_REQUESTS;
}

function pruneRateLimitStore() {
  const now = Date.now();
  for (const [key, value] of rateLimitStore.entries()) {
    if (value.resetAt < now) {
      rateLimitStore.delete(key);
    }
  }
}

function cleanAssistantAnswerPartial(text: string): string {
  return text
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, "")
    .replace(/<thinking>[\s\S]*?(<\/thinking>|$)/gi, "")
    .trimStart();
}

function sseEvent(event: string, data: Record<string, unknown>): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: Request) {
  const start = Date.now();
  const startedAt = new Date(start).toISOString();
  const requestId = crypto.randomUUID().slice(0, 8);
  const clientRequestId = req.headers.get("x-client-request-id") ?? "none";

  try {
    pruneRateLimitStore();
    const ip = getClientIp(req);
    console.info(
      `[api/chat][${requestId}] request_start at=${startedAt} ip=${ip} clientRequestId=${clientRequestId}`
    );

    if (isRateLimited(ip)) {
      return NextResponse.json({ error: "TOO_MANY_REQUESTS" }, { status: 429 });
    }

    const body = (await req.json()) as Partial<ChatRequest>;
    const { message, conversationId } = body;

    if (typeof message !== "string") {
      return NextResponse.json({ error: "INVALID_MESSAGE" }, { status: 400 });
    }

    const normalizedMessage = message.trim();

    if (!normalizedMessage) {
      return NextResponse.json({ error: "EMPTY_MESSAGE" }, { status: 400 });
    }

    if (normalizedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: "MESSAGE_TOO_LONG" }, { status: 400 });
    }

    if (!DIFY_BASE_URL || !DIFY_API_KEY) {
      console.error(`[api/chat][${requestId}] config_error missing Dify env vars`);
      return NextResponse.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }

    let difyRes: Response;
    try {
      console.info(
        `[api/chat][${requestId}] dify_request_start baseUrl=${DIFY_BASE_URL} timeoutMs=${DIFY_TIMEOUT_MS}`
      );
      difyRes = await fetchWithTimeout(
        `${DIFY_BASE_URL}/chat-messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${DIFY_API_KEY}`,
          },
          body: JSON.stringify({
            inputs: {},
            query: normalizedMessage,
            response_mode: "streaming",
            conversation_id: typeof conversationId === "string" ? conversationId : "",
            user: "web-user",
          }),
          cache: "no-store",
        },
        DIFY_TIMEOUT_MS
      );
      console.info(`[api/chat][${requestId}] dify_response status=${difyRes.status}`);
    } catch (error) {
      const duration = Date.now() - start;
      if (error instanceof DOMException && error.name === "AbortError") {
        console.error(`[api/chat][${requestId}] timeout durationMs=${duration}`, error);
        return NextResponse.json({ error: "UPSTREAM_TIMEOUT" }, { status: 504 });
      }
      console.error(`[api/chat][${requestId}] network_error durationMs=${duration}`, error);
      return NextResponse.json({ error: "NETWORK_ERROR" }, { status: 502 });
    }

    if (!difyRes.ok) {
      const duration = Date.now() - start;
      const responseText = await difyRes.text().catch(() => "");
      console.error(
        `[api/chat][${requestId}] dify_non_200 status=${difyRes.status} durationMs=${duration} body=${responseText.slice(0, 500)}`
      );
      return NextResponse.json({ error: "DIFY_NON_200" }, { status: 502 });
    }

    if (!difyRes.body) {
      console.error(`[api/chat][${requestId}] missing_stream_body`);
      return NextResponse.json({ error: "INVALID_DIFY_RESPONSE" }, { status: 502 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = difyRes.body.getReader();
    let conversationIdFromStream = "";
    let sseBuffer = "";
    let rawAssistant = "";
    let emittedAssistant = "";

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(sseEvent("meta", { requestId, startedAt, timeoutMs: DIFY_TIMEOUT_MS }))
        );
      },
      async pull(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              const finalAnswer = cleanAssistantAnswer(rawAssistant);
              if (finalAnswer.length > emittedAssistant.length) {
                const delta = finalAnswer.slice(emittedAssistant.length);
                controller.enqueue(encoder.encode(sseEvent("chunk", { text: delta })));
              }
              controller.enqueue(
                encoder.encode(
                  sseEvent("done", {
                    conversationId: conversationIdFromStream,
                  })
                )
              );
              controller.close();
              return;
            }

            sseBuffer += decoder.decode(value, { stream: true });

            let splitIndex = sseBuffer.indexOf("\n\n");
            while (splitIndex !== -1) {
              const rawEventBlock = sseBuffer.slice(0, splitIndex);
              sseBuffer = sseBuffer.slice(splitIndex + 2);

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
              if (!rawData || rawData === "[DONE]") {
                splitIndex = sseBuffer.indexOf("\n\n");
                continue;
              }

              let parsed: Record<string, unknown>;
              try {
                parsed = JSON.parse(rawData) as Record<string, unknown>;
              } catch {
                splitIndex = sseBuffer.indexOf("\n\n");
                continue;
              }

              const evt = eventType || (typeof parsed.event === "string" ? parsed.event : "");
              const conversationIdValue =
                typeof parsed.conversation_id === "string" ? parsed.conversation_id : "";
              if (conversationIdValue) conversationIdFromStream = conversationIdValue;

              if (evt === "error") {
                controller.enqueue(encoder.encode(sseEvent("error", { error: "UPSTREAM_FAILURE" })));
                controller.close();
                return;
              }

              const token =
                typeof parsed.answer === "string"
                  ? parsed.answer
                  : typeof parsed.text === "string"
                    ? parsed.text
                    : "";

              if (token) {
                rawAssistant += token;
                const cleaned = cleanAssistantAnswerPartial(rawAssistant);
                const delta = cleaned.slice(emittedAssistant.length);

                if (delta) {
                  emittedAssistant = cleaned;
                  controller.enqueue(encoder.encode(sseEvent("chunk", { text: delta })));
                }
              }

              if (evt === "message_end") {
                controller.enqueue(
                  encoder.encode(
                    sseEvent("done", {
                      conversationId: conversationIdFromStream,
                    })
                  )
                );
                controller.close();
                return;
              }

              splitIndex = sseBuffer.indexOf("\n\n");
            }
          }
        } catch (error) {
          console.error(`[api/chat][${requestId}] stream_parse_error`, error);
          controller.enqueue(encoder.encode(sseEvent("error", { error: "STREAM_INTERRUPTED" })));
          controller.close();
        }
      },
      cancel(reason) {
        console.warn(`[api/chat][${requestId}] client_cancelled_stream`, reason);
      },
    });

    const duration = Date.now() - start;
    console.info(`[api/chat][${requestId}] stream_ready durationMs=${duration}`);

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const duration = Date.now() - start;
    console.error(`[api/chat][${requestId}] unexpected_error durationMs=${duration}`, error);
    return NextResponse.json({ error: "INTERNAL_SERVER_ERROR" }, { status: 500 });
  } finally {
    const total = Date.now() - start;
    console.info(`[api/chat][${requestId}] request_end totalDurationMs=${total}`);
  }
}
