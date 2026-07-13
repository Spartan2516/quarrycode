import tempfile
from dataclasses import dataclass

import git


@dataclass
class ClonedRepo:
    path: str
    commit_sha: str


def clone_repository(clone_url: str, branch: str) -> ClonedRepo:
    workdir = tempfile.mkdtemp(prefix="quarry-clone-")
    repo = git.Repo.clone_from(clone_url, workdir, branch=branch, depth=1)
    commit_sha = repo.head.commit.hexsha
    return ClonedRepo(path=workdir, commit_sha=commit_sha)


def authenticated_clone_url(full_name: str, access_token: str) -> str:
    return f"https://x-access-token:{access_token}@github.com/{full_name}.git"
