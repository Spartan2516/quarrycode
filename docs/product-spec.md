# QuarryCode — Product Specification

## 1. Vision

QuarryCode is an AI-powered codebase intelligence platform. A developer connects a GitHub repository and QuarryCode builds a queryable knowledge layer over it — so instead of grepping, reading blame history, or pinging a teammate, they ask a question in plain English and get a grounded, cited answer.

Positioning: the "Cursor for understanding a codebase you didn't write." Not a code generator, not a linter — a comprehension tool.

## 2. Target user

- Engineers onboarding onto an unfamiliar repo (new hire, new team, OSS contributor).
- Engineers auditing a codebase for security/quality before a decision (due diligence, code review, incident response).
- Teams without up-to-date internal docs who want "ask the repo" instead of "ask the docs."

## 3. Core user flow

1. **Sign in** with GitHub OAuth.
2. **Connect a repository** — pick from the user's GitHub repos (or paste a public repo URL).
3. **Ingestion** — QuarryCode clones the repo, scans files, chunks code, generates embeddings, stores them in a vector index. User sees live progress (files scanned, chunks embedded).
4. **Chat** — once ingestion completes, the user lands in a chat interface scoped to that repository.
5. **Ask questions** — natural language queries answered with Claude, grounded in retrieved code chunks, with inline citations (file path + line range) that link back to the source.
6. **Iterate** — follow-up questions retain conversation context; citations let the user jump to exact code.

## 4. Example queries (must all work well in the MVP)

- "How does authentication work?"
- "Where is payment processing implemented?"
- "Explain this function." (with a pasted snippet or file:line reference)
- "Find security issues."
- "What happens when a user signs up?"

## 5. MVP feature scope

**In scope:**
- GitHub OAuth login
- Repo connection (user's own repos + public repos by URL)
- Ingestion pipeline: clone → scan → chunk → embed → index
- Ingestion progress UI
- Chat interface with streaming responses
- Retrieval-augmented answers with source citations (clickable, jump to file/line)
- Multi-turn conversation per repository
- Support for common languages: TypeScript/JavaScript, Python, Go, Rust, Java (extensible parser design)
- Re-sync a repo (pull latest commit, re-embed changed files)

**Explicitly out of scope for MVP:**
- Multi-repo cross-referencing in a single chat
- Inline IDE plugin / extension
- Team workspaces, seat-based billing, org-level permissions
- Autonomous code editing or PR generation
- Self-hosted/on-prem deployment

## 6. Success criteria

- Time-to-first-answer after connecting a repo: under 3 minutes for a mid-sized repo (~5k files).
- Answer groundedness: every substantive claim in a chat response is backed by a citation the user can click through to real code.
- The product's visual and interaction quality reads as a funded AI startup, not a hackathon project — this is a recruiter-facing artifact as much as a working tool.

## 7. Non-functional requirements

- Streaming responses (token-by-token), never a blocking spinner-then-dump.
- Ingestion must be resumable/observable — no black-box "processing..." with no feedback for minutes.
- Private repo code must never be used for anything beyond serving that user's own queries (no cross-tenant leakage, no training use).
- Vector search must be scoped per-repository, and DB rows scoped per-user via row-level security.
