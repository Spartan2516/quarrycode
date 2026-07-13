import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.models import ChatMessage, ChatSession, Repository, User


def create_session(db: Session, user: User, repository: Repository, title: str | None) -> ChatSession:
    session = ChatSession(repository_id=repository.id, user_id=user.id, title=title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def list_sessions(db: Session, user: User, repository_id: uuid.UUID) -> list[ChatSession]:
    stmt = (
        select(ChatSession)
        .where(ChatSession.repository_id == repository_id, ChatSession.user_id == user.id)
        .order_by(ChatSession.created_at.desc())
    )
    return list(db.scalars(stmt))


def get_session(db: Session, user: User, session_id: uuid.UUID) -> ChatSession | None:
    return db.scalar(
        select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == user.id)
    )


def list_messages(db: Session, session_id: uuid.UUID) -> list[ChatMessage]:
    stmt = (
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return list(db.scalars(stmt))
