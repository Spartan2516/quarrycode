const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const body = await response.json();
      message = body.detail ?? message;
    } catch {
      // response had no JSON body
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export interface User {
  id: string;
  github_username: string;
  avatar_url: string | null;
  email: string | null;
}

export interface Repository {
  id: string;
  full_name: string;
  default_branch: string;
  is_private: boolean;
  status: "pending" | "cloning" | "scanning" | "embedding" | "ready" | "failed";
  last_indexed_sha: string | null;
  created_at: string;
}

export interface IngestionJob {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  files_total: number;
  files_processed: number;
  chunks_created: number;
  error_message: string | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  repository_id: string;
  title: string | null;
  created_at: string;
}

export interface Citation {
  file_path: string;
  start_line: number;
  end_line: number;
  chunk_id: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[] | null;
  created_at: string;
}

export const api = {
  githubLoginUrl: () => `${API_URL}/api/auth/github/login`,

  me: () => apiFetch<User>("/api/auth/me"),
  logout: () => apiFetch<{ status: string }>("/api/auth/logout", { method: "POST" }),

  listRepositories: () => apiFetch<Repository[]>("/api/repositories"),
  connectRepository: (fullName: string) =>
    apiFetch<Repository>("/api/repositories", {
      method: "POST",
      body: JSON.stringify({ full_name: fullName }),
    }),
  getRepository: (id: string) => apiFetch<Repository>(`/api/repositories/${id}`),
  deleteRepository: (id: string) =>
    apiFetch<void>(`/api/repositories/${id}`, { method: "DELETE" }),
  resyncRepository: (id: string) =>
    apiFetch<IngestionJob>(`/api/repositories/${id}/resync`, { method: "POST" }),
  latestJob: (repositoryId: string) =>
    apiFetch<IngestionJob>(`/api/repositories/${repositoryId}/jobs/latest`),

  listSessions: (repositoryId: string) =>
    apiFetch<ChatSession[]>(`/api/repositories/${repositoryId}/sessions`),
  createSession: (repositoryId: string, title?: string) =>
    apiFetch<ChatSession>(`/api/repositories/${repositoryId}/sessions`, {
      method: "POST",
      body: JSON.stringify({ title: title ?? null }),
    }),
  listMessages: (sessionId: string) =>
    apiFetch<ChatMessage[]>(`/api/sessions/${sessionId}/messages`),
};

export { API_URL };
