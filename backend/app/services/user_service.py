from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.models import User


def get_or_create_user(db: Session, github_profile: dict, github_access_token: str) -> User:
    github_id = github_profile["id"]

    user = db.scalar(select(User).where(User.github_id == github_id))
    if user is not None:
        user.github_username = github_profile.get("login", user.github_username)
        user.github_access_token = github_access_token
        user.avatar_url = github_profile.get("avatar_url", user.avatar_url)
        user.email = github_profile.get("email") or user.email
        db.commit()
        db.refresh(user)
        return user

    user = User(
        github_id=github_id,
        github_username=github_profile.get("login", ""),
        github_access_token=github_access_token,
        avatar_url=github_profile.get("avatar_url"),
        email=github_profile.get("email"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
