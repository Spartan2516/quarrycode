import httpx

GITHUB_API_BASE = "https://api.github.com"


class GithubApiError(Exception):
    pass


async def get_repo(access_token: str, full_name: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API_BASE}/repos/{full_name}",
            headers={
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json",
            },
        )

    if response.status_code == 404:
        raise GithubApiError(f"Repository '{full_name}' not found or not accessible")
    response.raise_for_status()
    return response.json()
