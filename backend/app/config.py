from pydantic import AwareDatetime
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_ignore_empty=True)

    database_url: str = "postgresql+psycopg://salary:salary@127.0.0.1:5433/salary"
    employee_header: str = "MY-EMPLOYEE"
    demo_now: AwareDatetime | None = None


settings = Settings()
