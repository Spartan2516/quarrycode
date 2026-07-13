import hashlib
from dataclasses import dataclass

from tree_sitter_language_pack import get_parser

WINDOW_SIZE_LINES = 100
MAX_CHUNK_LINES = 200

BOUNDARY_NODE_MARKERS = (
    "function",
    "method",
    "class",
    "struct",
    "interface",
    "impl",
    "enum",
)

NAME_FIELD_CANDIDATES = ("name", "identifier")


@dataclass
class Chunk:
    file_path: str
    language: str | None
    start_line: int
    end_line: int
    content: str
    symbol_name: str | None
    content_hash: str


def _hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def _extract_name(node) -> str | None:
    for field in NAME_FIELD_CANDIDATES:
        child = node.child_by_field_name(field)
        if child is not None:
            return child.text.decode("utf-8", errors="ignore")
    return None


def _is_boundary_node(node) -> bool:
    return any(marker in node.type for marker in BOUNDARY_NODE_MARKERS)


def _sliding_window_chunks(file_path: str, language: str | None, source: str) -> list[Chunk]:
    lines = source.splitlines()
    chunks: list[Chunk] = []

    for start in range(0, len(lines), WINDOW_SIZE_LINES):
        window_lines = lines[start : start + WINDOW_SIZE_LINES]
        if not any(line.strip() for line in window_lines):
            continue
        content = "\n".join(window_lines)
        chunks.append(
            Chunk(
                file_path=file_path,
                language=language,
                start_line=start + 1,
                end_line=start + len(window_lines),
                content=content,
                symbol_name=None,
                content_hash=_hash(content),
            )
        )

    return chunks


def _tree_sitter_chunks(file_path: str, language: str, source: str) -> list[Chunk] | None:
    try:
        parser = get_parser(language)
    except LookupError:
        return None

    try:
        tree = parser.parse(source.encode("utf-8"))
    except Exception:
        return None

    source_lines = source.splitlines()
    chunks: list[Chunk] = []

    def visit(node, depth: int) -> None:
        if depth > 2:
            return

        if _is_boundary_node(node):
            start_line = node.start_point[0] + 1
            end_line = node.end_point[0] + 1

            if end_line - start_line + 1 > MAX_CHUNK_LINES:
                for sub in _sliding_window_chunks(
                    file_path,
                    language,
                    "\n".join(source_lines[start_line - 1 : end_line]),
                ):
                    sub.start_line += start_line - 1
                    sub.end_line += start_line - 1
                    chunks.append(sub)
                return

            content = "\n".join(source_lines[start_line - 1 : end_line])
            if not content.strip():
                return

            chunks.append(
                Chunk(
                    file_path=file_path,
                    language=language,
                    start_line=start_line,
                    end_line=end_line,
                    content=content,
                    symbol_name=_extract_name(node),
                    content_hash=_hash(content),
                )
            )
            return

        for child in node.children:
            visit(child, depth + 1)

    for child in tree.root_node.children:
        visit(child, 0)

    return chunks


def chunk_file(file_path: str, language: str | None, source: str) -> list[Chunk]:
    if not source.strip():
        return []

    if language:
        chunks = _tree_sitter_chunks(file_path, language, source)
        if chunks:
            return chunks

    return _sliding_window_chunks(file_path, language, source)
