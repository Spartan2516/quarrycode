import os
from dataclasses import dataclass

import pathspec

MAX_FILE_SIZE_BYTES = 512 * 1024  # 512 KB

LANGUAGE_BY_EXTENSION = {
    ".ts": "typescript",
    ".tsx": "typescript",
    ".js": "javascript",
    ".jsx": "javascript",
    ".mjs": "javascript",
    ".py": "python",
    ".go": "go",
    ".rs": "rust",
    ".java": "java",
    ".rb": "ruby",
    ".c": "c",
    ".h": "c",
    ".cpp": "cpp",
    ".hpp": "cpp",
    ".cs": "csharp",
    ".php": "php",
    ".swift": "swift",
    ".kt": "kotlin",
}

ALWAYS_IGNORED_DIRS = {
    ".git",
    "node_modules",
    "vendor",
    "dist",
    "build",
    "out",
    ".next",
    "venv",
    ".venv",
    "__pycache__",
    ".mypy_cache",
    ".pytest_cache",
    "target",
    "coverage",
}

IGNORED_FILENAMES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "Cargo.lock",
    "Gemfile.lock",
    "go.sum",
}


@dataclass
class ScannedFile:
    absolute_path: str
    relative_path: str
    language: str | None


def _load_gitignore(repo_path: str) -> pathspec.PathSpec:
    gitignore_path = os.path.join(repo_path, ".gitignore")
    lines: list[str] = []
    if os.path.exists(gitignore_path):
        with open(gitignore_path, encoding="utf-8", errors="ignore") as f:
            lines = f.readlines()
    return pathspec.PathSpec.from_lines("gitwildmatch", lines)


def scan_repository(repo_path: str) -> list[ScannedFile]:
    spec = _load_gitignore(repo_path)
    results: list[ScannedFile] = []

    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in ALWAYS_IGNORED_DIRS and not d.startswith(".")]

        for filename in files:
            if filename in IGNORED_FILENAMES or filename.startswith('.'):
                continue

            extension = os.path.splitext(filename)[1]
            language = LANGUAGE_BY_EXTENSION.get(extension)
            if language is None:
                continue

            absolute_path = os.path.join(root, filename)
            if os.path.islink(absolute_path):
                continue
            relative_path = os.path.relpath(absolute_path, repo_path)

            if spec.match_file(relative_path):
                continue

            try:
                if os.path.getsize(absolute_path) > MAX_FILE_SIZE_BYTES:
                    continue
            except OSError:
                continue

            results.append(
                ScannedFile(
                    absolute_path=absolute_path,
                    relative_path=relative_path,
                    language=language,
                )
            )

    return results
