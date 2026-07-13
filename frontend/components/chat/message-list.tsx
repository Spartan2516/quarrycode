import { Sparkles } from "lucide-react";
import { MessageContent } from "@/components/chat/message-content";

export interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

export function MessageList({ messages }: { messages: DisplayMessage[] }) {
  return (
    <div className="flex flex-col gap-6">
      {messages.map((message) =>
        message.role === "user" ? (
          <div key={message.id} className="flex items-start gap-3">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-foreground">
              You
            </div>
            <p className="pt-1 text-sm text-foreground">{message.content}</p>
          </div>
        ) : (
          <div key={message.id} className="flex items-start gap-3">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Sparkles className="size-3.5" />
            </div>
            <div className="flex-1 pt-1 text-sm leading-relaxed text-foreground">
              <MessageContent content={message.content} />
              {message.streaming && (
                <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-primary" />
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
