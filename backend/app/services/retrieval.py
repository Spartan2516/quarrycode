import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.models import CodeChunk
from app.services.embeddings import embed_query

TOP_K = 8


def retrieve_relevant_chunks(db: Session, repository_id: uuid.UUID, query: str) -> list[CodeChunk]:
    query_vector = embed_query(query)

    stmt = (
        select(CodeChunk)
        .where(CodeChunk.repository_id == repository_id)
        .order_by(CodeChunk.embedding.cosine_distance(query_vector))
        .limit(TOP_K)
    )
    return list(db.scalars(stmt))
