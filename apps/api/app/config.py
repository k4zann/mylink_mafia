from datetime import datetime
from pathlib import Path
from typing import Annotated

from pydantic import AwareDatetime, BeforeValidator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPOSITORY = Path(__file__).parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="MYLINK_", env_file=".env")

    database_url: str = "postgresql+psycopg://mylink:mylink@127.0.0.1:5432/mylink"
    cookie_secure: bool = False
    media_dir: Path = REPOSITORY / "var" / "media"
    production_dir: Path = REPOSITORY / "var" / "production"  # working files of AI videos
    models_dir: Path = REPOSITORY / "var" / "models"
    timezone: str = "Asia/Almaty"  # decides which videos belong to "today"
    # Where the salary demo clock starts; it then runs in real time. Empty: the real clock.
    salary_demo_now: Annotated[AwareDatetime | None, BeforeValidator(lambda v: v or None)] = (
        datetime.fromisoformat("2026-12-22T14:20:00+05:00")
    )
    # The presenter's controls in MyCity. Anyone signed in can use them, so turn off for real use.
    city_demo: bool = True


settings = Settings()
