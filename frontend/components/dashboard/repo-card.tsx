"use client";

import Link from "next/link";
import { Lock, MoreVertical, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IngestionProgress } from "@/components/dashboard/ingestion-progress";
import { api, type Repository } from "@/lib/api-client";

const STATUS_LABEL: Record<Repository["status"], string> = {
  pending: "Queued",
  cloning: "Cloning",
  scanning: "Scanning",
  embedding: "Embedding",
  ready: "Ready",
  failed: "Failed",
};

export function RepoCard({
  repository,
  onDeleted,
  onUpdated,
}: {
  repository: Repository;
  onDeleted: (id: string) => void;
  onUpdated: (repo: Repository) => void;
}) {
  const isReady = repository.status === "ready";
  const isWorking = !isReady && repository.status !== "failed";

  async function handleDelete() {
    await api.deleteRepository(repository.id);
    onDeleted(repository.id);
  }

  async function handleResync() {
    await api.resyncRepository(repository.id);
    onUpdated({ ...repository, status: "pending" });
  }

  const card = (
    <div className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            {repository.is_private && <Lock className="size-3.5 text-muted-foreground" />}
            {repository.full_name}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100"
                onClick={(e) => e.preventDefault()}
                aria-label="Repository actions"
              >
                <MoreVertical className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={!isReady}
                onSelect={(e) => {
                  e.preventDefault();
                  handleResync();
                }}
              >
                <RefreshCw className="size-4" />
                Re-sync
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={(e) => {
                  e.preventDefault();
                  handleDelete();
                }}
              >
                <Trash2 className="size-4" />
                Disconnect
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3">
          {isWorking ? (
            <IngestionProgress
              repositoryId={repository.id}
              onReady={() => onUpdated({ ...repository, status: "ready" })}
            />
          ) : (
            <Badge
              variant={repository.status === "failed" ? "destructive" : "secondary"}
              className="text-[11px]"
            >
              {STATUS_LABEL[repository.status]}
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-6 text-xs text-muted-foreground">
        {repository.default_branch}
        {repository.last_indexed_sha && ` · ${repository.last_indexed_sha.slice(0, 7)}`}
      </div>
    </div>
  );

  if (!isReady) {
    return <div className="cursor-default">{card}</div>;
  }

  return (
    <Link href={`/repo/${repository.id}`} className="block">
      {card}
    </Link>
  );
}
