
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    secret_key: str
    algorithm: str
    access_token_expiry_mins: int
    database_url: str | None = None
    db_username: str | None = None
    db_password: str | None = None
    db_name: str | None = None
    db_port: str = "5432"
    db_hostname: str = "localhost"

    class Config:
        env_file = ".env"

settings = Settings()
