import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/startup_validator")
    MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", "startup_validator")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET", "change-me")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=int(os.environ.get("JWT_ACCESS_EXPIRES", "20")))
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=int(os.environ.get("JWT_REFRESH_EXPIRES", "7")))
    CORS_ORIGIN = os.environ.get("CORS_ORIGIN", "http://localhost:3000,http://localhost:3001")
    RATE_LIMIT_DEFAULT = os.environ.get("RATE_LIMIT_DEFAULT", "100 per hour")
    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")