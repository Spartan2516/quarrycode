import uuid
from datetime import datetime

from pydantic import BaseModel


class RepositoryCreate(BaseModel):
    full_name: str  # "owner/repo"


class RepositoryRead(BaseModel):
    id: uuid.UUID
    full_name: str
    default_branch: str
    is_private: bool
    status: str
    last_indexed_sha: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class IngestionJobRead(BaseModel):
    id: uuid.UUID
    status: str
    files_total: int
    files_processed: int
    chunks_created: int
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
