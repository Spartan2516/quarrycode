# QuarryCode — Architecture

## 1. System overview

```
                         ┌─────────────────────┐
                         │   Next.js Frontend    │
                         │   (Vercel)             │
                         │  - Landing page         │
                         │  - Auth (GitHub OAuth)  │
                         │  - Repo dashboard        │
                         │  - Chat UI (SSE stream)  │
                         └──────────┬───────────┘
                                    │ HTTPS / REST + SSE
                                    ▼
                         ┌─────────────────────┐
                         │   FastAPI Backend      │
                         │   (Railway)             │
                         │  - Auth middleware       │
                         │  - Repository service    │
                         │  - Ingestion orchestrator│
                         │  - Chat / RAG endpoint   │
                         └───┬─────────────┬────┘
                             │             │
                 ┌───────────┘             └───────────┐
                 ▼                                      ▼
      ┌────────────────────┐               ┌─────────────────────┐
      │  Supabase Postgres   │               │   Anthropic Claude    │
      │  + pgvector           │◄─────────────┤   API                  │
      │  - users               │  embeddings   │  - chat completions    │
      │  - repositories         │  + retrieval │  - streaming responses │
      │  - code_chunks (vector) │               └─────────────────────┘
      │  - ingestion_jobs        │
      │  - chat_sessions/messages│
      └────────────────────┘
                 ▲
                 │ clone + scan
      ┌────────────────────┐
      │   GitHub               │
      │   (OAuth + repo clone) │
      └────────────────────┘
```

## 2. Component responsibilities

### Frontend (Next.js 15, App Router, TypeScript)
- Marketing/landing page (public, unauthenticated).
- GitHub OAuth login flow (delegates to backend for token exchange).
- Repository dashboard: list connected repos, connect new ones, view ingestion status.
- Chat interface: streams tokens via Server-Sent Events, renders citations as clickable chips that deep-link to a code viewer.
- All AI/data calls go through the FastAPI backend — the frontend never talks to Claude or Supabase directly with service credentials. Supabase client-side auth uses the anon/publishable key only, scoped by RLS.

### Backend (FastAPI, Python)
- Owns all secrets: GitHub OAuth client secret, Anthropic API key, Supabase service role key.
- `auth` module: GitHub OAuth callback, session/JWT issuance.
- `repositories` module: connect repo, kick off ingestion, re-sync.
- `ingestion` module: clone, scan, chunk, embed — runs as background task (async job, not blocking the request).
- `chat` module: retrieval-augmented generation endpoint, streams Claude's response back to the client.

### Database (Supabase Postgres + pgvector)
- Single source of truth for users, repos, chunks, jobs, and chat history.
- pgvector extension for similarity search over code embeddings.
- Row-Level Security (RLS) enforced so a user can only read their own repositories/chunks/chats.

### AI layer (Anthropic Claude + Voyage AI embeddings)
- Anthropic has no first-party embeddings endpoint; Voyage AI (Anthropic's recommended embeddings partner) generates vectors per code chunk at ingestion time via `voyage-code-3` (1024 dimensions, code-optimized).
- Claude (`claude-opus-4-8`) generates the final chat answer, given the user's question + top-K retrieved chunks as context, with instructions to cite file paths/line ranges. Responses stream via SSE.

## 3. Database design

```sql
-- users: mirrors GitHub identity
users (
  id                uuid primary key default gen_random_uuid(),
  github_id         bigint unique not null,
  github_username   text not null,
  avatar_url        text,
  email             text,
  created_at        timestamptz default now()
)

-- repositories: one row per connected repo
repositories (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references users(id) on delete cascade,
  github_repo_id    bigint not null,
  full_name         text not null,          -- "owner/repo"
  default_branch    text not null,
  is_private        boolean not null,
  last_indexed_sha  text,                    -- commit sha of last successful ingestion
  status            text not null default 'pending', -- pending | cloning | scanning | embedding | ready | failed
  created_at        timestamptz default now(),
  unique (user_id, github_repo_id)
)

-- ingestion_jobs: tracks progress of a single ingestion run
ingestion_jobs (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid references repositories(id) on delete cascade,
  status            text not null default 'queued', -- queued | running | completed | failed
  files_total        int default 0,
  files_processed     int default 0,
  chunks_created      int default 0,
  error_message       text,
  started_at          timestamptz,
  completed_at         timestamptz,
  created_at            timestamptz default now()
)

-- code_chunks: the vector-indexed unit of retrieval
code_chunks (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid references repositories(id) on delete cascade,
  file_path         text not null,
  language          text,
  start_line        int not null,
  end_line          int not null,
  content           text not null,
  symbol_name       text,               -- function/class name if applicable
  embedding         vector(1024),       -- pgvector column (voyage-code-3)
  content_hash      text not null,      -- for incremental re-sync (skip unchanged chunks)
  created_at        timestamptz default now()
)
create index on code_chunks using ivfflat (embedding vector_cosine_ops);
create index on code_chunks (repository_id);

-- chat_sessions: one per repo per conversation thread
chat_sessions (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid references repositories(id) on delete cascade,
  user_id           uuid references users(id) on delete cascade,
  title             text,
  created_at        timestamptz default now()
)

-- chat_messages
chat_messages (
  id                uuid primary key default gen_random_uuid(),
  session_id        uuid references chat_sessions(id) on delete cascade,
  role              text not null,       -- user | assistant
  content           text not null,
  citations         jsonb,               -- [{file_path, start_line, end_line, chunk_id}]
  created_at        timestamptz default now()
)
```

RLS policy pattern: every table with a `user_id` (directly or via `repository_id` join) restricts `select/insert/update/delete` to `auth.uid() = user_id`.

## 4. AI pipeline (ingestion)

```
GitHub repo URL
   │
   ▼
1. Clone (shallow, default branch, temp dir, deleted after processing)
   │
   ▼
2. File scanner
   - Walk tree, respect .gitignore
   - Filter to supported extensions
   - Skip binaries, lockfiles, vendored/minified code, files > size threshold
   │
   ▼
3. Code chunker
   - Language-aware: parse into functions/classes/top-level blocks where possible
     (tree-sitter based), fall back to sliding-window line chunks for unsupported languages
   - Each chunk carries file_path, line range, symbol name
   │
   ▼
4. Embeddings service
   - Batch chunks, call embedding model, get vector per chunk
   - content_hash used to skip unchanged chunks on re-sync
   │
   ▼
5. Vector store (pgvector)
   - Upsert chunks + embeddings, tagged by repository_id
   │
   ▼
6. Ready for retrieval
```

Re-sync flow: fetch latest commit, diff changed files against `content_hash`, only re-chunk/re-embed the delta.

## 5. AI pipeline (chat / retrieval)

```
User question
   │
   ▼
1. Embed the question (same embedding model as ingestion)
   │
   ▼
2. Vector similarity search (pgvector cosine distance) scoped to repository_id
   → top-K code chunks
   │
   ▼
3. Assemble context: system prompt + retrieved chunks (with file/line metadata)
   + prior conversation turns
   │
   ▼
4. Claude generates response, instructed to:
   - answer only from provided context
   - cite file_path + line range for every claim
   - say when the answer isn't in the retrieved context
   │
   ▼
5. Stream tokens to frontend via SSE
   │
   ▼
6. Persist assistant message + parsed citations to chat_messages
```

## 6. API structure (FastAPI)

```
/api/auth/github/login          GET   → redirect to GitHub OAuth
/api/auth/github/callback       GET   → exchange code, create session, redirect to app
/api/auth/me                    GET   → current user
/api/auth/logout                POST

/api/repositories                GET   → list connected repos (current user)
/api/repositories                POST  → connect a repo (triggers ingestion)
/api/repositories/{id}            GET   → repo detail + status
/api/repositories/{id}            DELETE
/api/repositories/{id}/resync     POST  → re-run ingestion on latest commit
/api/repositories/{id}/jobs/latest GET  → ingestion job progress (polled or SSE)

/api/repositories/{id}/sessions    GET   → list chat sessions for repo
/api/repositories/{id}/sessions    POST  → create new chat session
/api/sessions/{id}/messages         GET   → message history
/api/sessions/{id}/messages          POST  → send message → SSE stream of assistant response
```

## 7. Frontend structure (Next.js App Router)

```
frontend/
  app/
    (marketing)/
      page.tsx                 # landing page
      layout.tsx
    (app)/
      dashboard/page.tsx        # repo list + connect
      repo/[id]/page.tsx        # ingestion status → redirects to chat when ready
      repo/[id]/chat/[sessionId]/page.tsx
      layout.tsx                # authenticated shell (sidebar, nav)
    api/auth/callback/route.ts  # NextAuth-style handoff if needed
  components/
    marketing/ (navbar, hero, repo-visualization, ai-demo, features, footer)
    chat/ (message-list, message-input, citation-chip, streaming-cursor)
    dashboard/ (repo-card, connect-repo-dialog, ingestion-progress)
    ui/ (shadcn primitives)
  lib/
    api-client.ts               # typed fetch wrapper to FastAPI backend
    supabase-client.ts          # browser client, anon key only
  styles/
    globals.css
```

## 8. Deployment topology

- **Frontend**: Vercel, connected to `frontend/`, preview deploys per branch.
- **Backend**: Railway, connected to `backend/`, runs FastAPI via uvicorn/gunicorn; background ingestion jobs run as async tasks within the same service for MVP (move to a dedicated worker/queue if ingestion volume demands it later).
- **Database**: Supabase-hosted Postgres with pgvector extension enabled.
- **Secrets**: GitHub OAuth app credentials, Anthropic API key, Supabase service role key — all backend-only env vars, never shipped to the client.
