import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Config:
    # ── Core ──────────────────────────────────────
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-change-me')
    DEBUG = False
    TESTING = False

    # ── Database ──────────────────────────────────
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///app.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }

    # ── JWT ───────────────────────────────────────
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-secret-change-me')
    JWT_ACCESS_TOKEN_EXPIRES  = timedelta(
        minutes=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES_MINUTES', 60))
    )
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv('JWT_REFRESH_TOKEN_EXPIRES_DAYS', 30))
    )
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME    = 'Authorization'
    JWT_HEADER_TYPE    = 'Bearer'

    # ── CORS ──────────────────────────────────────
    FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173')

    # ── Mail ──────────────────────────────────────
    MAIL_SERVER       = os.getenv('SMTP_HOST', 'smtp.gmail.com')
    MAIL_PORT         = int(os.getenv('SMTP_PORT', 587))
    MAIL_USE_TLS      = os.getenv('SMTP_USE_TLS', 'true').lower() == 'true'
    MAIL_USERNAME     = os.getenv('SMTP_USER', '')
    MAIL_PASSWORD     = os.getenv('SMTP_PASS', '')
    MAIL_DEFAULT_SENDER = (
        os.getenv('SENDER_NAME', 'Connecting Aspirants'),
        os.getenv('SENDER_EMAIL', 'noreply@connectingaspirants.com'),
    )
    DEV_EMAIL_MODE = os.getenv('DEV_EMAIL_MODE', 'true').lower() == 'true'

    # ── File storage ──────────────────────────────
    UPLOAD_FOLDER    = os.getenv('UPLOAD_FOLDER', 'instance/uploads')
    PDF_FOLDER       = os.getenv('PDF_FOLDER', 'instance/pdfs')
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_UPLOAD_SIZE_MB', 10)) * 1024 * 1024

    # ── Seed admin ────────────────────────────────
    ADMIN_EMAIL    = os.getenv('ADMIN_EMAIL', 'admin@connectingaspirants.com')
    ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'changeme123')


class DevelopmentConfig(Config):
    DEBUG = True


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=5)
    DEV_EMAIL_MODE = True


class ProductionConfig(Config):
    DEBUG = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_size': 10,
        'max_overflow': 20,
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }


config_map = {
    'development': DevelopmentConfig,
    'testing':     TestingConfig,
    'production':  ProductionConfig,
}


def get_config():
    env = os.getenv('FLASK_ENV', 'development')
    return config_map.get(env, DevelopmentConfig)
