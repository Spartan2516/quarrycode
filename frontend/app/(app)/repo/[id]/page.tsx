"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IngestionProgress } from "@/components/dashboard/ingestion-progress";
import { api, type ChatSession, type Repository } from "@/lib/api-client";

export default function RepoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [repository, setRepository] = useState<Repository | null>(null);
  const [sessions, setSessions] = useState<ChatSession[] | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.getRepository(id).then(setRepository);
  }, [id]);

  useEffect(() => {
    if (repository?.status === "ready") {
      api.listSessions(id).then(setSessions);
    }
  }, [id, repository?.status]);

  async function startNewChat() {
    setStarting(true);
    try {
      const session = await api.createSession(id);
      router.push(`/repo/${id}/chat/${session.id}`);
    } finally {
      setStarting(false);
    }
  }

  if (!repository) {
    return null;
  }

  if (repository.status !== "ready") {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
        <h1 className="text-xl font-semibold tracking-tight">{repository.full_name}</h1>
        <p className="mt-4">
          <IngestionProgress
            repositoryId={id}
            onReady={() => setRepository({ ...repository, status: "ready" })}
          />
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">{repository.full_name}</h1>
        <Button size="sm" disabled={starting} onClick={startNewChat} className="text-sm">
          <MessageSquarePlus className="size-4" />
          New chat
        </Button>
      </div>

      <div className="mt-6 space-y-2">
        {sessions === null && (
          <p className="text-sm text-muted-foreground">Loading conversations…</p>
        )}
        {sessions?.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No conversations yet. Start a new chat to ask something about this repository.
          </p>
        )}
        {sessions?.map((session) => (
          <button
            key={session.id}
            onClick={() => router.push(`/repo/${id}/chat/${session.id}`)}
            className="block w-full rounded-lg border border-border bg-card px-4 py-3 text-left text-sm text-foreground transition-colors hover:border-primary/40"
          >
            {session.title ?? "Untitled conversation"}
            <span className="block text-xs text-muted-foreground">
              {new Date(session.created_at).toLocaleString()}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
