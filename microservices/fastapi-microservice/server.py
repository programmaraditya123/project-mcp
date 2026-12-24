"""Native and Zoho Catalyst AppSail Uvicorn entrypoint for fastapi-microservice."""
from __future__ import annotations

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
import uvicorn

DEFAULT_PORT = 8000


def resolve_listen_port() -> int:
    """Resolve listening port preferring X_ZOHO_CATALYST_LISTEN_PORT over PORT."""
    raw_port = (
        os.environ.get("X_ZOHO_CATALYST_LISTEN_PORT")
        or os.environ.get("PORT")
        or str(DEFAULT_PORT)
    )
    try:
        port = int(raw_port)
    except ValueError as exc:
        raise RuntimeError("Listening port must be an integer between 1 and 65535") from exc
    if not 1 <= port <= 65535:
        raise RuntimeError("Listening port must be between 1 and 65535")
    return port


def configure_logging(level_name: str) -> None:
    """Configure root Python logging format and level."""
    level = getattr(logging, level_name.upper(), logging.INFO)
    logging.basicConfig(
        level=level,
        format="%(asctime)s %(levelname)s %(name)s - %(message)s",
    )


def main() -> None:
    """Load optional local .env and launch Uvicorn on the resolved host and port."""
    env_file = Path(__file__).resolve().parent / ".env"
    if env_file.exists():
        load_dotenv(env_file)

    log_level = os.environ.get("LOG_LEVEL", "info")
    configure_logging(log_level)
    port = resolve_listen_port()

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        log_level=log_level.lower(),
    )


if __name__ == "__main__":
    main()
