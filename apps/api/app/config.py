from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="MYLINK_", env_file=".env")

    database_url: str = "postgresql+psycopg://mylink:mylink@127.0.0.1:5432/mylink"
    cookie_secure: bool = False


settings = Settings()
