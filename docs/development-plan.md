# QuarryCode — Development Plan

Execution proceeds phase by phase. Each phase produces working, reviewable output before the next begins. This mirrors the phases in the founding brief.

## Phase 0 — Product & architecture definition (this phase)
- [x] `docs/product-spec.md`
- [x] `docs/architecture.md`
- [x] `docs/development-plan.md`

## Phase 1 — Repository initialization
- Scaffold `quarrycode/frontend` (Next.js 15 + TypeScript + Tailwind + shadcn/ui)
- Scaffold `quarrycode/backend` (FastAPI + Python project structure)
- Root-level config: `.gitignore`, `README.md`, env var templates for both apps
- Install baseline dependencies for both apps
- Verify both apps boot locally (`npm run dev`, `uvicorn` dev server)

## Phase 2 — Frontend: landing page
- Design tokens: dark theme (`#09090B` background, `#111113` cards, `#4FD1C5` accent), Geist typography
- Components: Navbar, Hero, Repository visualization, AI response animation, Features grid, Footer
- Framer Motion micro-interactions, Lucide icons
- Fully responsive, no placeholder/lorem-ipsum content — real product copy

## Phase 3 — Backend foundation
- FastAPI app factory, settings/config module (pydantic-settings)
- Supabase Postgres connection (via SQLAlchemy or supabase-py, RLS-aware)
- GitHub OAuth flow (login redirect, callback, session issuance)
- Repository service layer (CRUD for connected repos)
- Health check + error handling middleware

## Phase 4 — AI system
- Repo cloning + file scanner (gitignore-aware, extension/size filtering)
- Code chunker (tree-sitter based where available, line-window fallback)
- Embeddings service (batched, content-hash de-duped)
- pgvector retrieval service (cosine similarity, top-K, scoped by repository)
- Chat endpoint: RAG prompt assembly + Claude streaming response + citation parsing

## Phase 5 — Integration
- Repository connect UI wired to backend `/api/repositories`
- Ingestion progress UI polling/streaming job status
- Chat UI wired to `/api/sessions/{id}/messages` with SSE streaming
- Citation chips that deep-link to a code viewer panel
- End-to-end manual test: connect a real public repo → ask all 5 example queries from the product spec → verify grounded, cited answers

## Phase 6 — Quality pass
- Security review: secret handling, RLS coverage, input validation on all endpoints, SSRF risk on repo URL input, rate limiting on ingestion/chat
- Architecture review: remove dead code, tighten module boundaries
- Performance: ingestion batching/concurrency, embedding request batching, DB index verification
- Dependency audit: remove anything unused, pin versions
- Final pass on UI polish (loading states, error states, empty states)

## Sequencing notes
- Frontend and backend scaffolding (Phase 1) happen together since the frontend needs a real API contract to build against, even if mocked initially.
- Phase 2 (landing page) can proceed in parallel with Phase 3 (backend foundation) since they don't share surface area yet — integration happens in Phase 5.
- Phase 4 (AI system) is the highest-risk phase technically; it's built and tested against a real public repo before wiring into the UI.
