-- Quarry initial schema
-- Mirrors docs/architecture.md section 3.

create extension if not exists vector;
create extension if not exists pgcrypto;

create table users (
  id                    uuid primary key default gen_random_uuid(),
  github_id             bigint unique not null,
  github_username       text not null,
  github_access_token   text not null,
  avatar_url            text,
  email                 text,
  created_at            timestamptz not null default now()
);

create table repositories (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id) on delete cascade,
  github_repo_id    bigint not null,
  full_name         text not null,
  default_branch    text not null,
  is_private        boolean not null,
  last_indexed_sha  text,
  status            text not null default 'pending'
                       check (status in ('pending', 'cloning', 'scanning', 'embedding', 'ready', 'failed')),
  created_at        timestamptz not null default now(),
  unique (user_id, github_repo_id)
);
create index idx_repositories_user_id on repositories (user_id);

create table ingestion_jobs (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid not null references repositories(id) on delete cascade,
  status            text not null default 'queued'
                       check (status in ('queued', 'running', 'completed', 'failed')),
  files_total       int not null default 0,
  files_processed   int not null default 0,
  chunks_created    int not null default 0,
  error_message     text,
  started_at        timestamptz,
  completed_at      timestamptz,
  created_at        timestamptz not null default now()
);
create index idx_ingestion_jobs_repository_id on ingestion_jobs (repository_id);

create table code_chunks (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid not null references repositories(id) on delete cascade,
  file_path         text not null,
  language          text,
  start_line        int not null,
  end_line          int not null,
  content           text not null,
  symbol_name       text,
  embedding         vector(1536),
  content_hash      text not null,
  created_at        timestamptz not null default now()
);
create index idx_code_chunks_repository_id on code_chunks (repository_id);
create index idx_code_chunks_embedding on code_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

create table chat_sessions (
  id                uuid primary key default gen_random_uuid(),
  repository_id     uuid not null references repositories(id) on delete cascade,
  user_id           uuid not null references users(id) on delete cascade,
  title             text,
  created_at        timestamptz not null default now()
);
create index idx_chat_sessions_repository_id on chat_sessions (repository_id);

create table chat_messages (
  id                uuid primary key default gen_random_uuid(),
  session_id        uuid not null references chat_sessions(id) on delete cascade,
  role              text not null check (role in ('user', 'assistant')),
  content           text not null,
  citations         jsonb,
  created_at        timestamptz not null default now()
);
create index idx_chat_messages_session_id on chat_messages (session_id);

-- Row-Level Security
-- The backend connects with the service role and enforces user scoping in
-- application code; these policies are defense-in-depth for any future
-- direct client access via the anon/publishable key with a Supabase-issued JWT.

alter table users enable row level security;
alter table repositories enable row level security;
alter table ingestion_jobs enable row level security;
alter table code_chunks enable row level security;
alter table chat_sessions enable row level security;
alter table chat_messages enable row level security;

create policy "users_select_self" on users
  for select using (auth.uid() = id);

create policy "repositories_owner_all" on repositories
  for all using (auth.uid() = user_id);

create policy "ingestion_jobs_owner_select" on ingestion_jobs
  for select using (
    exists (
      select 1 from repositories r
      where r.id = ingestion_jobs.repository_id and r.user_id = auth.uid()
    )
  );

create policy "code_chunks_owner_select" on code_chunks
  for select using (
    exists (
      select 1 from repositories r
      where r.id = code_chunks.repository_id and r.user_id = auth.uid()
    )
  );

create policy "chat_sessions_owner_all" on chat_sessions
  for all using (auth.uid() = user_id);

create policy "chat_messages_owner_all" on chat_messages
  for all using (
    exists (
      select 1 from chat_sessions s
      where s.id = chat_messages.session_id and s.user_id = auth.uid()
    )
  );
