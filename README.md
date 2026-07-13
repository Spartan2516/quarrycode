# QuarryCode

AI-powered codebase intelligence. Connect a GitHub repository, and QuarryCode clones it, understands it, and lets you chat with it — grounded, cited answers instead of grepping.

See [`docs/product-spec.md`](docs/product-spec.md), [`docs/architecture.md`](docs/architecture.md), and [`docs/development-plan.md`](docs/development-plan.md) for the full design.

## Structure

```
quarrycode/
  frontend/   Next.js 15 + TypeScript + Tailwind + shadcn/ui
  backend/    FastAPI + Python
  docs/       Product spec, architecture, development plan
```

## Local development

### Frontend
```bash
cd frontend
cp .env.local.example .env.local   # fill in values
npm install
npm run dev                        # http://localhost:3000
```

### Backend
```bash
cd backend
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env               # fill in values
uvicorn app.main:app --reload --port 8000   # http://localhost:8000
```

## Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Lucide icons
- **Backend**: FastAPI, Python
- **Database**: Supabase Postgres + pgvector
- **AI**: Anthropic Claude, embeddings, RAG
- **Auth**: GitHub OAuth
- **Deployment**: Vercel (frontend), Railway (backend)
