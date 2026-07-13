"use client";

import { use, useEffect, useRef, useState } from "react";
import { MessageInput } from "@/components/chat/message-input";
import { MessageList, type DisplayMessage } from "@/components/chat/message-list";
import { api } from "@/lib/api-client";
import { streamChatMessage } from "@/lib/chat-stream";

export default function ChatPage({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const { sessionId } = use(params);

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.listMessages(sessionId).then((history) => {
      setMessages(
        history.map((m) => ({ id: m.id, role: m.role, content: m.content }))
      );
      setLoaded(true);
    });
  }, [sessionId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function handleSend(content: string) {
    const userMessageId = `local-user-${Date.now()}`;
    const assistantMessageId = `local-assistant-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { id: userMessageId, role: "user", content },
      { id: assistantMessageId, role: "assistant", content: "", streaming: true },
    ]);
    setSending(true);

    streamChatMessage(sessionId, content, {
      onToken: (text) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId ? { ...m, content: m.content + text } : m
          )
        );
      },
      onDone: () => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMessageId ? { ...m, streaming: false } : m))
        );
        setSending(false);
      },
      onError: () => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  content: m.content || "Something went wrong generating a response.",
                  streaming: false,
                }
              : m
          )
        );
        setSending(false);
      },
    });
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-3xl flex-col px-6">
      <div className="flex-1 overflow-y-auto py-8">
        {loaded && messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Ask anything about this repository — how a feature works, where something is
            implemented, or whether there are security issues.
          </p>
        )}
        <MessageList messages={messages} />
        <div ref={scrollRef} />
      </div>

      <div className="sticky bottom-0 bg-background pb-6 pt-2">
        <MessageInput disabled={sending} onSend={handleSend} />
      </div>
    </div>
  );
}
