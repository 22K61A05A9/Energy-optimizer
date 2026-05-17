from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/energy_optimizer"
    JWT_SECRET: str = "changeme"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080  # 7 days
    GEMINI_API_KEY: str = "AIzaSyCpAmPXY3tmQQO5UkY-dwcVNXcnStguBGE"
    GROQ_API_KEY: str = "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"

    class Config:
        env_file = ".env"

settings = Settings()
