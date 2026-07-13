"use client";

import { useEffect, useState } from "react";
import { FolderGit2 } from "lucide-react";
import { ConnectRepoDialog } from "@/components/dashboard/connect-repo-dialog";
import { RepoCard } from "@/components/dashboard/repo-card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type Repository } from "@/lib/api-client";

export default function DashboardPage() {
  const [repos, setRepos] = useState<Repository[] | null>(null);

  useEffect(() => {
    api.listRepositories().then(setRepos);
  }, []);

  function handleConnected(repo: Repository) {
    setRepos((prev) => [repo, ...(prev ?? [])]);
  }

  function handleDeleted(id: string) {
    setRepos((prev) => (prev ?? []).filter((r) => r.id !== id));
  }

  function handleUpdated(repo: Repository) {
    setRepos((prev) => (prev ?? []).map((r) => (r.id === repo.id ? repo : r)));
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Repositories</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect a GitHub repository to start chatting with it.
          </p>
        </div>
        <ConnectRepoDialog onConnected={handleConnected} />
      </div>

      <div className="mt-8">
        {repos === null && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        )}

        {repos !== null && repos.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-20 text-center">
            <FolderGit2 className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No repositories connected yet. Connect one to get started.
            </p>
          </div>
        )}

        {repos !== null && repos.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {repos.map((repo) => (
              <RepoCard
                key={repo.id}
                repository={repo}
                onDeleted={handleDeleted}
                onUpdated={handleUpdated}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
