from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "SentinelAI-ML-Service"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # Calibration & Fusion Weights
    DEFAULT_TAU: float = 0.99
    WEIGHT_RULE: float = 0.3
    WEIGHT_IF: float = 0.4
    WEIGHT_RF: float = 0.3

    # Severity Thresholds
    THRESH_LOW: float = 40.0
    THRESH_MEDIUM: float = 70.0
    THRESH_CRITICAL: float = 90.0


settings = Settings()
