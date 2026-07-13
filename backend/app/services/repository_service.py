import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.models import IngestionJob, Repository, User
from app.services import github_api


async def connect_repository(db: Session, user: User, full_name: str) -> Repository:
    existing = db.scalar(
        select(Repository).where(
            Repository.user_id == user.id,
            Repository.full_name == full_name,
        )
    )
    if existing is not None:
        return existing

    repo_data = await github_api.get_repo(user.github_access_token, full_name)

    repository = Repository(
        user_id=user.id,
        github_repo_id=repo_data["id"],
        full_name=repo_data["full_name"],
        default_branch=repo_data["default_branch"],
        is_private=repo_data["private"],
        status="pending",
    )
    db.add(repository)
    db.commit()
    db.refresh(repository)

    queue_ingestion_job(db, repository)
    return repository


def queue_ingestion_job(db: Session, repository: Repository) -> IngestionJob:
    job = IngestionJob(repository_id=repository.id, status="queued")
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def list_repositories(db: Session, user: User) -> list[Repository]:
    return list(db.scalars(select(Repository).where(Repository.user_id == user.id)))


def get_repository(db: Session, user: User, repository_id: uuid.UUID) -> Repository | None:
    return db.scalar(
        select(Repository).where(
            Repository.id == repository_id,
            Repository.user_id == user.id,
        )
    )


def delete_repository(db: Session, repository: Repository) -> None:
    db.delete(repository)
    db.commit()


def latest_ingestion_job(db: Session, repository_id: uuid.UUID) -> IngestionJob | None:
    return db.scalar(
        select(IngestionJob)
        .where(IngestionJob.repository_id == repository_id)
        .order_by(IngestionJob.created_at.desc())
        .limit(1)
    )
