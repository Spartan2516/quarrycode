import json
import re
from collections.abc import AsyncGenerator

import anthropic
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.models import ChatMessage, ChatSession, CodeChunk, Repository

settings = get_settings()

CHAT_MODEL = "claude-opus-4-8"
MAX_TOKENS = 4096

CITATION_PATTERN = re.compile(r"\[([^\[\]:]+):(\d+)-(\d+)\]")

SYSTEM_PROMPT_TEMPLATE = """You are Quary, an AI assistant that answers questions about the \
GitHub repository "{repo_name}" by reasoning over retrieved source code.

Rules:
- Answer only using the code excerpts provided below. Do not invent APIs, files, or behavior \
that isn't shown.
- Cite every substantive claim with the excerpt it came from, using the exact format \
[file_path:start_line-end_line] inline in your answer (e.g. [lib/session.ts:8-21]).
- If the provided excerpts don't contain enough information to answer, say so plainly instead \
of guessing.
- Be concise and direct. Prefer short paragraphs and, where useful, short code snippets copied \
from the excerpts.

Retrieved code:
{context}
"""


def _build_context(chunks: list[CodeChunk]) -> str:
    blocks = []
    for chunk in chunks:
        header = f"### {chunk.file_path}:{chunk.start_line}-{chunk.end_line}"
        if chunk.symbol_name:
            header += f" ({chunk.symbol_name})"
        blocks.append(f"{header}\n```{chunk.language or ''}\n{chunk.content}\n```")
    return "\n\n".join(blocks)


def _parse_citations(text: str, chunks: list[CodeChunk]) -> list[dict]:
    chunk_lookup = {
        (chunk.file_path, chunk.start_line, chunk.end_line): str(chunk.id) for chunk in chunks
    }
    citations = []
    seen = set()
    for match in CITATION_PATTERN.finditer(text):
        file_path, start_line, end_line = match.group(1), int(match.group(2)), int(match.group(3))
        key = (file_path, start_line, end_line)
        if key in seen:
            continue
        seen.add(key)
        citations.append(
            {
                "file_path": file_path,
                "start_line": start_line,
                "end_line": end_line,
                "chunk_id": chunk_lookup.get(key),
            }
        )
    return citations


async def stream_chat_response(
    db: Session,
    chat_session: ChatSession,
    repository: Repository,
    retrieved_chunks: list[CodeChunk],
    history: list[ChatMessage],
    user_message: str,
) -> AsyncGenerator[str, None]:
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        repo_name=repository.full_name,
        context=_build_context(retrieved_chunks) or "(no relevant code found)",
    )

    messages = [{"role": m.role, "content": m.content} for m in history]
    messages.append({"role": "user", "content": user_message})

    # Persisted immediately, before calling Claude, so the user's message
    # survives a dropped connection or a failed generation.
    db.add(ChatMessage(session_id=chat_session.id, role="user", content=user_message))
    db.commit()

    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    full_text = ""

    try:
        async with client.messages.stream(
            model=CHAT_MODEL,
            max_tokens=MAX_TOKENS,
            system=system_prompt,
            messages=messages,
        ) as stream:
            async for text in stream.text_stream:
                full_text += text
                yield f"data: {json.dumps(text)}\n\n"
    except anthropic.APIError:
        yield f"event: error\ndata: {json.dumps('The AI provider request failed.')}\n\n"
        return

    citations = _parse_citations(full_text, retrieved_chunks)

    db.add(
        ChatMessage(
            session_id=chat_session.id,
            role="assistant",
            content=full_text,
            citations=citations,
        )
    )
    db.commit()

    yield f"event: done\ndata: {json.dumps({'citations': citations})}\n\n"
