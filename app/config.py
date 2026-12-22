from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    secret_key: str
    algorithm: str
    access_token_expiry_mins: int
    db_username: str
    db_password: str
    db_name: str
    db_port: str
    db_hostname: str

    class Config:
        env_file = ".env"

settings = Settings()