import shutil
import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.db.session import get_engine
from app.models.models import CodeChunk, IngestionJob, Repository
from app.services import embeddings
from app.services.ingestion import git_service, scanner
from app.services.ingestion.chunker import Chunk, chunk_file


def _existing_chunk_keys(db: Session, repository_id: uuid.UUID) -> dict[tuple[str, str], uuid.UUID]:
    rows = db.execute(
        select(CodeChunk.id, CodeChunk.file_path, CodeChunk.content_hash).where(
            CodeChunk.repository_id == repository_id
        )
    ).all()
    return {(file_path, content_hash): chunk_id for chunk_id, file_path, content_hash in rows}


def _scan_and_chunk(repo_path: str) -> list[Chunk]:
    chunks: list[Chunk] = []
    for scanned_file in scanner.scan_repository(repo_path):
        with open(scanned_file.absolute_path, encoding="utf-8", errors="ignore") as f:
            source = f.read()
        chunks.extend(chunk_file(scanned_file.relative_path, scanned_file.language, source))
    return chunks


def run_ingestion(db: Session, job: IngestionJob, repository: Repository, access_token: str) -> None:
    job.status = "running"
    job.started_at = datetime.now(timezone.utc)
    repository.status = "cloning"
    db.commit()

    clone_path: str | None = None
    try:
        clone_url = git_service.authenticated_clone_url(repository.full_name, access_token)
        cloned = git_service.clone_repository(clone_url, repository.default_branch)
        clone_path = cloned.path

        repository.status = "scanning"
        db.commit()

        new_chunks = _scan_and_chunk(clone_path)
        job.files_total = len({c.file_path for c in new_chunks})
        db.commit()

        existing = _existing_chunk_keys(db, repository.id)
        new_keys = {(c.file_path, c.content_hash) for c in new_chunks}

        stale_ids = [chunk_id for key, chunk_id in existing.items() if key not in new_keys]
        if stale_ids:
            db.query(CodeChunk).filter(CodeChunk.id.in_(stale_ids)).delete(synchronize_session=False)
            db.commit()

        to_embed = [c for c in new_chunks if (c.file_path, c.content_hash) not in existing]

        repository.status = "embedding"
        db.commit()

        if to_embed:
            vectors = embeddings.embed_documents([c.content for c in to_embed])
            for chunk, vector in zip(to_embed, vectors, strict=True):
                db.add(
                    CodeChunk(
                        repository_id=repository.id,
                        file_path=chunk.file_path,
                        language=chunk.language,
                        start_line=chunk.start_line,
                        end_line=chunk.end_line,
                        content=chunk.content,
                        symbol_name=chunk.symbol_name,
                        embedding=vector,
                        content_hash=chunk.content_hash,
                    )
                )
            db.commit()

        job.files_processed = job.files_total
        job.chunks_created = len(to_embed)
        job.status = "completed"
        job.completed_at = datetime.now(timezone.utc)
        repository.status = "ready"
        repository.last_indexed_sha = cloned.commit_sha
        db.commit()

    except Exception as exc:
        db.rollback()
        job.status = "failed"
        job.error_message = str(exc)
        job.completed_at = datetime.now(timezone.utc)
        repository.status = "failed"
        db.commit()
        raise
    finally:
        if clone_path:
            shutil.rmtree(clone_path, ignore_errors=True)


def run_ingestion_for_job(repository_id: uuid.UUID, job_id: uuid.UUID, access_token: str) -> None:
    """Entry point for background-task execution with its own DB session."""
    session_factory = sessionmaker(bind=get_engine())
    db = session_factory()
    try:
        repository = db.get(Repository, repository_id)
        job = db.get(IngestionJob, job_id)
        if repository is None or job is None:
            return
        run_ingestion(db, job, repository, access_token)
    except Exception:
        pass  # already recorded on the job/repository by run_ingestion
    finally:
        db.close()
