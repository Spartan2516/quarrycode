# QuarryCode

**Repository-aware AI assistant for navigating and understanding unfamiliar codebases.**

QuarryCode connects a GitHub repository, indexes source code, and retrieves relevant excerpts to generate answers with file and line-range citations. The project explores retrieval-augmented generation (RAG) for software engineering workflows.

## What it does

- GitHub OAuth and a dashboard for connecting repositories.
- Background ingestion: clone, scan, chunk and embed source files.
- Syntax-aware chunking with Tree-sitter and a line-window fallback.
- Incremental re-indexing using content hashes to avoid embedding unchanged chunks.
- Repository-scoped vector retrieval with PostgreSQL and pgvector.
- Streaming chat responses via server-sent events (SSE), with persisted conversation history and parsed source citations.

## Architecture

```mermaid
flowchart TD
    U[Developer] --> F[Next.js frontend]
    F -->|REST and SSE| B[FastAPI backend]
    B --> G[GitHub OAuth and repository clone]
    G --> C[Scan and chunk source]
    C --> V[Voyage AI embeddings]
    V --> D[(PostgreSQL / pgvector)]
    B -->|Question| R[Vector retrieval]
    R --> D
    R --> A[Claude generation]
    A -->|Stream answer| B
```

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| API | Python, FastAPI, SQLAlchemy |
| Data | Supabase PostgreSQL, pgvector |
| AI | Anthropic Claude, Voyage AI |
| Parsing | Tree-sitter |
| Deployment architecture | Vercel frontend, Railway backend |

## Repository layout

```text
frontend/                 Web app, dashboard and chat UI
backend/app/api/          Auth, repository, chat and health routes
backend/app/services/     Ingestion, retrieval and AI services
backend/migrations/       Database schema
docs/                     Product and architecture notes
```

## Run locally

Prerequisites: Python 3.11, Node.js 22, Git, a PostgreSQL database with pgvector, a GitHub OAuth app and AI provider credentials.

1. Apply [the initial database migration](backend/migrations/0001_init.sql) to your development database.
2. Start the backend:

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Configure database, GitHub OAuth, AI keys and JWT secret.
# Set FRONTEND_URL=http://localhost:3020
uvicorn app.main:app --reload --port 8000
```

On Windows, activate the environment with `venv\Scripts\activate`.

3. In a second terminal, start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at http://localhost:3020. The API defaults to http://localhost:8000; override it with `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if needed. Configure the GitHub OAuth callback as http://localhost:8000/api/auth/github/callback.

API documentation is available at http://localhost:8000/docs, and the health endpoint is `GET /api/health`.

## Engineering decisions and limitations

- Content hashing reduces repeated embedding work during re-indexing. It is not a measured performance guarantee.
- Retrieval is limited to the connected repository and currently uses the top eight chunks.
- Answers depend on the available retrieved context; citations are not a guarantee of factual correctness.
- Full end-to-end operation requires configured external services. Production-scale load testing, retrieval benchmarks and security validation are still needed.
- Do not index repositories containing confidential material without permission. Source excerpts are sent to external AI providers.

## Further reading

[Architecture](docs/architecture.md) · [Product specification](docs/product-spec.md) · [Development plan](docs/development-plan.md)

This is an evolving engineering project; the design documents may describe planned functionality as well as implemented features.
