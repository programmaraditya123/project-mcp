"""Native and Zoho Catalyst AppSail Uvicorn entrypoint for fastapi-microservice."""
from __future__ import annotations

import logging
from pathlib import Path

from dotenv import load_dotenv
import uvicorn

from app.core.config import get_settings, resolve_listen_port


def configure_logging(level_name: str) -> None:
    """Configure root Python logging format and level."""
    level = getattr(logging, level_name.upper(), logging.INFO)
    logging.basicConfig(
        level=level,
        format="%(asctime)s %(levelname)s %(name)s - %(message)s",
    )


def main() -> None:
    """Load optional local .env and launch Uvicorn on the resolved host/port."""
    env_file = Path(__file__).resolve().parent / ".env"
    if env_file.exists():
        load_dotenv(env_file)

    settings = get_settings()
    configure_logging(settings.log_level)
    port = resolve_listen_port()

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        log_level=settings.log_level.lower(),
    )


if __name__ == "__main__":
    main()
