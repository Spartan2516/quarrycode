import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import User
from app.schemas.repository import IngestionJobRead, RepositoryCreate, RepositoryRead
from app.services import repository_service
from app.services.github_api import GithubApiError
from app.services.ingestion.pipeline import run_ingestion_for_job

router = APIRouter(prefix="/repositories", tags=["repositories"])


@router.get("", response_model=list[RepositoryRead])
def list_repositories(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RepositoryRead]:
    return repository_service.list_repositories(db, user)


@router.post("", response_model=RepositoryRead, status_code=status.HTTP_201_CREATED)
async def connect_repository(
    body: RepositoryCreate,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RepositoryRead:
    try:
        repository = await repository_service.connect_repository(db, user, body.full_name)
    except GithubApiError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc

    job = repository_service.latest_ingestion_job(db, repository.id)
    if job is not None and job.status == "queued":
        background_tasks.add_task(
            run_ingestion_for_job, repository.id, job.id, user.github_access_token
        )
    return repository


@router.get("/{repository_id}", response_model=RepositoryRead)
def get_repository(
    repository_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RepositoryRead:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")
    return repository


@router.delete("/{repository_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_repository(
    repository_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")
    repository_service.delete_repository(db, repository)


@router.post("/{repository_id}/resync", response_model=IngestionJobRead)
def resync_repository(
    repository_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> IngestionJobRead:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")

    job = repository_service.queue_ingestion_job(db, repository)
    background_tasks.add_task(
        run_ingestion_for_job, repository.id, job.id, user.github_access_token
    )
    return job


@router.get("/{repository_id}/jobs/latest", response_model=IngestionJobRead)
def latest_job(
    repository_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> IngestionJobRead:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")

    job = repository_service.latest_ingestion_job(db, repository_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No ingestion jobs for this repository")
    return job
