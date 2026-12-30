from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

REPOSITORY = Path(__file__).parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="MYLINK_", env_file=".env")

    database_url: str = "postgresql+psycopg://mylink:mylink@127.0.0.1:5432/mylink"
    cookie_secure: bool = False
    media_dir: Path = REPOSITORY / "var" / "media"
    timezone: str = "Asia/Almaty"  # decides which videos belong to "today"


settings = Settings()
