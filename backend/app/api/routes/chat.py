import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import User
from app.schemas.chat import ChatMessageCreate, ChatMessageRead, ChatSessionCreate, ChatSessionRead
from app.services import chat_service, chat_session_service, repository_service
from app.services.retrieval import retrieve_relevant_chunks

router = APIRouter(tags=["chat"])


@router.get("/repositories/{repository_id}/sessions", response_model=list[ChatSessionRead])
def list_sessions(
    repository_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChatSessionRead]:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")
    return chat_session_service.list_sessions(db, user, repository_id)


@router.post(
    "/repositories/{repository_id}/sessions",
    response_model=ChatSessionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    repository_id: uuid.UUID,
    body: ChatSessionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatSessionRead:
    repository = repository_service.get_repository(db, user, repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")
    return chat_session_service.create_session(db, user, repository, body.title)


@router.get("/sessions/{session_id}/messages", response_model=list[ChatMessageRead])
def list_messages(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChatMessageRead]:
    chat_session = chat_session_service.get_session(db, user, session_id)
    if chat_session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Chat session not found")
    return chat_session_service.list_messages(db, session_id)


@router.post("/sessions/{session_id}/messages")
def send_message(
    session_id: uuid.UUID,
    body: ChatMessageCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    chat_session = chat_session_service.get_session(db, user, session_id)
    if chat_session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Chat session not found")

    repository = repository_service.get_repository(db, user, chat_session.repository_id)
    if repository is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Repository not found")
    if repository.status != "ready":
        raise HTTPException(status.HTTP_409_CONFLICT, "Repository is not finished indexing yet")

    history = chat_session_service.list_messages(db, session_id)
    retrieved_chunks = retrieve_relevant_chunks(db, repository.id, body.content)

    return StreamingResponse(
        chat_service.stream_chat_response(
            db, chat_session, repository, retrieved_chunks, history, body.content
        ),
        media_type="text/event-stream",
    )
