"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GithubIcon } from "@/components/marketing/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, ApiError, type Repository } from "@/lib/api-client";

export function ConnectRepoDialog({ onConnected }: { onConnected: (repo: Repository) => void }) {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmed = fullName.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(trimmed)) {
      setError("Enter a repository as owner/repo, e.g. facebook/react");
      return;
    }

    setSubmitting(true);
    try {
      const repo = await api.connectRepository(trimmed);
      onConnected(repo);
      setOpen(false);
      setFullName("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="group text-sm">
          <Plus className="size-4" />
          Connect a repo
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GithubIcon className="size-4" />
              Connect a repository
            </DialogTitle>
            <DialogDescription>
              Enter a public or private GitHub repository you have access to.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Input
              autoFocus
              placeholder="owner/repo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={error ? true : undefined}
            />
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="text-sm">
              {submitting ? "Connecting…" : "Connect"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
