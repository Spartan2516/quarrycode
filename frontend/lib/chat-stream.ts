import { API_URL, ApiError, type Citation } from "./api-client";

interface StreamHandlers {
  onToken: (text: string) => void;
  onDone: (citations: Citation[]) => void;
  onError: (error: Error) => void;
}

function parseSseBlock(block: string): { event: string; data: string } | null {
  let event = "message";
  let data = "";

  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) {
      event = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      data = line.slice("data:".length).trim();
    }
  }

  return data ? { event, data } : null;
}

export async function streamChatMessage(
  sessionId: string,
  content: string,
  handlers: StreamHandlers
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/sessions/${sessionId}/messages`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
  } catch (err) {
    handlers.onError(err instanceof Error ? err : new Error("Network error"));
    return;
  }

  if (!response.ok || !response.body) {
    handlers.onError(new ApiError(response.status, response.statusText));
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        const parsed = parseSseBlock(block);
        if (!parsed) continue;

        if (parsed.event === "done") {
          const payload = JSON.parse(parsed.data) as { citations: Citation[] };
          handlers.onDone(payload.citations);
        } else {
          handlers.onToken(JSON.parse(parsed.data) as string);
        }
      }
    }
  } catch (err) {
    handlers.onError(err instanceof Error ? err : new Error("Stream error"));
  }
}
