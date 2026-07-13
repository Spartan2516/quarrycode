"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api, type IngestionJob } from "@/lib/api-client";

const POLL_INTERVAL_MS = 2000;

export function IngestionProgress({
  repositoryId,
  onReady,
}: {
  repositoryId: string;
  onReady?: () => void;
}) {
  const [job, setJob] = useState<IngestionJob | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const latest = await api.latestJob(repositoryId);
        if (cancelled) return;
        setJob(latest);

        if (latest.status === "queued" || latest.status === "running") {
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        } else if (latest.status === "completed") {
          onReady?.();
        }
      } catch {
        if (!cancelled) timer = setTimeout(poll, POLL_INTERVAL_MS);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [repositoryId, onReady]);

  if (!job) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3 animate-spin" />
        Starting…
      </span>
    );
  }

  if (job.status === "failed") {
    return (
      <span className="text-xs text-destructive">
        Ingestion failed{job.error_message ? `: ${job.error_message}` : ""}
      </span>
    );
  }

  if (job.status === "completed") {
    return (
      <span className="text-xs text-muted-foreground">{job.chunks_created} chunks indexed</span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Loader2 className="size-3 animate-spin" />
      {job.status === "queued"
        ? "Queued…"
        : `Indexing ${job.files_processed}/${job.files_total || "?"} files…`}
    </span>
  );
}
