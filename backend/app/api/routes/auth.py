import secrets

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.security import create_access_token
from app.db.session import get_db
from app.models.models import User
from app.services import github_oauth, user_service

router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()

STATE_COOKIE = "oauth_state"
SESSION_COOKIE = "access_token"


@router.get("/github/login")
def github_login(response: Response) -> RedirectResponse:
    state = secrets.token_urlsafe(24)
    redirect = RedirectResponse(github_oauth.build_authorize_url(state))
    redirect.set_cookie(
        STATE_COOKIE,
        state,
        max_age=600,
        httponly=True,
        secure=settings.environment != "development",
        samesite="lax",
    )
    return redirect


@router.get("/github/callback")
async def github_callback(
    code: str,
    state: str,
    oauth_state: str | None = Cookie(default=None, alias=STATE_COOKIE),
    db: Session = Depends(get_db),
) -> RedirectResponse:
    if oauth_state is None or state != oauth_state:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid OAuth state")

    try:
        github_token = await github_oauth.exchange_code_for_token(code)
        github_profile = await github_oauth.fetch_github_user(github_token)
    except github_oauth.GithubOAuthError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(exc)) from exc

    user = user_service.get_or_create_user(db, github_profile, github_token)
    access_token = create_access_token(user.id)

    redirect = RedirectResponse(f"{settings.frontend_url}/dashboard")
    redirect.delete_cookie(STATE_COOKIE)
    redirect.set_cookie(
        SESSION_COOKIE,
        access_token,
        max_age=settings.jwt_expire_minutes * 60,
        httponly=True,
        secure=settings.environment != "development",
        samesite="lax",
    )
    return redirect


@router.get("/me")
def read_current_user(user: User = Depends(get_current_user)) -> dict:
    return {
        "id": str(user.id),
        "github_username": user.github_username,
        "avatar_url": user.avatar_url,
        "email": user.email,
    }


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie(SESSION_COOKIE)
    return {"status": "ok"}
