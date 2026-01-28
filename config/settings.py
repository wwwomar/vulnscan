"""
Configuration Management

Loads settings from environment variables with sensible defaults.
"""

import os
from typing import Optional
from dataclasses import dataclass, field
from functools import lru_cache


@dataclass
class DatabaseConfig:
    """Database connection settings."""
    url: str = "postgresql+asyncpg://vulnscan:vulnscan@localhost:5432/vulnscan"
    pool_size: int = 10
    max_overflow: int = 20
    echo: bool = False


@dataclass
class RedisConfig:
    """Redis connection settings."""
    url: str = "redis://localhost:6379/0"
    

@dataclass
class ScannerConfig:
    """Default scanner settings."""
    default_port_range: str = "1-1000"
    default_timing: int = 3
    max_parallel_hosts: int = 50
    timeout_seconds: int = 300
    enable_service_detection: bool = True
    enable_os_detection: bool = False


@dataclass
class SecurityConfig:
    """Security and authentication settings."""
    secret_key: str = "change-this-in-production-please"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7


@dataclass
class ExternalAPIConfig:
    """External API settings."""
    nvd_api_key: Optional[str] = None
    nvd_api_url: str = "https://services.nvd.nist.gov/rest/json/cves/2.0"
    nvd_rate_limit: int = 5  # requests per 30 seconds without API key


@dataclass
class Settings:
    """Application settings."""
    app_name: str = "Vulnerability Management Platform"
    version: str = "1.0.0"
    debug: bool = False
    
    # Sub-configs
    database: DatabaseConfig = field(default_factory=DatabaseConfig)
    redis: RedisConfig = field(default_factory=RedisConfig)
    scanner: ScannerConfig = field(default_factory=ScannerConfig)
    security: SecurityConfig = field(default_factory=SecurityConfig)
    external_api: ExternalAPIConfig = field(default_factory=ExternalAPIConfig)
    
    @classmethod
    def from_env(cls) -> "Settings":
        """Load settings from environment variables."""
        return cls(
            app_name=os.getenv("APP_NAME", "Vulnerability Management Platform"),
            version=os.getenv("APP_VERSION", "1.0.0"),
            debug=os.getenv("DEBUG", "false").lower() == "true",
            
            database=DatabaseConfig(
                url=os.getenv("DATABASE_URL", "postgresql+asyncpg://vulnscan:vulnscan@localhost:5432/vulnscan"),
                pool_size=int(os.getenv("DB_POOL_SIZE", "10")),
                max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "20")),
                echo=os.getenv("DB_ECHO", "false").lower() == "true",
            ),
            
            redis=RedisConfig(
                url=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
            ),
            
            scanner=ScannerConfig(
                default_port_range=os.getenv("SCANNER_PORT_RANGE", "1-1000"),
                default_timing=int(os.getenv("SCANNER_TIMING", "3")),
                max_parallel_hosts=int(os.getenv("SCANNER_MAX_PARALLEL", "50")),
                timeout_seconds=int(os.getenv("SCANNER_TIMEOUT", "300")),
            ),
            
            security=SecurityConfig(
                secret_key=os.getenv("SECRET_KEY", "change-this-in-production-please"),
                algorithm=os.getenv("JWT_ALGORITHM", "HS256"),
                access_token_expire_minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")),
            ),
            
            external_api=ExternalAPIConfig(
                nvd_api_key=os.getenv("NVD_API_KEY"),
            ),
        )


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings.from_env()


# Environment file template
ENV_TEMPLATE = """
# Vulnerability Management Platform - Environment Configuration
# Copy this file to .env and update values as needed

# Application
APP_NAME="Vulnerability Management Platform"
APP_VERSION="1.0.0"
DEBUG=false

# Database (PostgreSQL)
DATABASE_URL=postgresql+asyncpg://vulnscan:vulnscan_secret@localhost:5432/vulnscan
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20

# Redis (for Celery task queue)
REDIS_URL=redis://localhost:6379/0

# Security
SECRET_KEY=change-this-to-a-random-string-in-production

# Scanner defaults
SCANNER_PORT_RANGE=1-1000
SCANNER_TIMING=3
SCANNER_MAX_PARALLEL=50
SCANNER_TIMEOUT=300

# External APIs
# Get a free API key from https://nvd.nist.gov/developers/request-an-api-key
NVD_API_KEY=
"""


def generate_env_file(path: str = ".env.example"):
    """Generate example environment file."""
    with open(path, "w") as f:
        f.write(ENV_TEMPLATE.strip())
    print(f"Generated {path}")


if __name__ == "__main__":
    generate_env_file()
