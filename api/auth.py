"""
Authentication & Authorization Module

JWT-based authentication with:
- User registration and login
- Password hashing with bcrypt
- Access and refresh tokens
- Role-based access control (RBAC)
"""

from datetime import datetime, timedelta
from typing import Optional, Annotated
from uuid import UUID
import secrets

from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field

from config.settings import get_settings

settings = get_settings()


# ============================================================================
# Password Hashing
# ============================================================================

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password."""
    return pwd_context.hash(password)


# ============================================================================
# JWT Token Handling
# ============================================================================

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

SECRET_KEY = settings.security.secret_key
ALGORITHM = settings.security.algorithm
ACCESS_TOKEN_EXPIRE_MINUTES = settings.security.access_token_expire_minutes
REFRESH_TOKEN_EXPIRE_DAYS = settings.security.refresh_token_expire_days


class Token(BaseModel):
    """Token response model."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class TokenPayload(BaseModel):
    """Token payload model."""
    sub: str  # User ID
    email: str
    role: str
    exp: datetime
    type: str  # "access" or "refresh"


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a new access token."""
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(data: dict) -> str:
    """Create a new refresh token."""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> TokenPayload:
    """Decode and validate a JWT token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return TokenPayload(**payload)
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


def create_tokens(user_id: str, email: str, role: str) -> Token:
    """Create both access and refresh tokens for a user."""
    token_data = {"sub": user_id, "email": email, "role": role}
    
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)
    
    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


# ============================================================================
# User Models
# ============================================================================

class UserBase(BaseModel):
    """Base user model."""
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = None


class UserCreate(UserBase):
    """User registration model."""
    password: str = Field(..., min_length=8, max_length=100)


class UserLogin(BaseModel):
    """User login model."""
    email: EmailStr
    password: str


class UserResponse(UserBase):
    """User response model."""
    id: str
    role: str
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserInDB(UserResponse):
    """User model with hashed password (internal use)."""
    hashed_password: str


class PasswordChange(BaseModel):
    """Password change model."""
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=100)


class PasswordReset(BaseModel):
    """Password reset request model."""
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    """Password reset confirmation model."""
    token: str
    new_password: str = Field(..., min_length=8, max_length=100)


# ============================================================================
# In-Memory User Store (Replace with database in production)
# ============================================================================

# Simulated user database - replace with actual database queries
_users_db: dict[str, dict] = {}
_refresh_tokens: dict[str, str] = {}  # token -> user_id
_password_reset_tokens: dict[str, tuple[str, datetime]] = {}  # token -> (user_id, expiry)


def get_user_by_email(email: str) -> Optional[UserInDB]:
    """Get user by email address."""
    for user_data in _users_db.values():
        if user_data["email"] == email:
            return UserInDB(**user_data)
    return None


def get_user_by_id(user_id: str) -> Optional[UserInDB]:
    """Get user by ID."""
    if user_id in _users_db:
        return UserInDB(**_users_db[user_id])
    return None


def create_user(user: UserCreate, role: str = "analyst") -> UserInDB:
    """Create a new user."""
    import uuid
    
    # Check if email already exists
    if get_user_by_email(user.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if username already exists
    for existing in _users_db.values():
        if existing["username"] == user.username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_data = {
        "id": user_id,
        "email": user.email,
        "username": user.username,
        "full_name": user.full_name,
        "hashed_password": get_password_hash(user.password),
        "role": role,
        "is_active": True,
        "created_at": now,
        "last_login": None
    }
    
    _users_db[user_id] = user_data
    return UserInDB(**user_data)


def authenticate_user(email: str, password: str) -> Optional[UserInDB]:
    """Authenticate a user by email and password."""
    user = get_user_by_email(email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    
    # Update last login
    _users_db[user.id]["last_login"] = datetime.utcnow()
    
    return user


def update_user_password(user_id: str, new_password: str) -> bool:
    """Update a user's password."""
    if user_id not in _users_db:
        return False
    _users_db[user_id]["hashed_password"] = get_password_hash(new_password)
    return True


def create_password_reset_token(user_id: str) -> str:
    """Create a password reset token."""
    token = secrets.token_urlsafe(32)
    expiry = datetime.utcnow() + timedelta(hours=1)
    _password_reset_tokens[token] = (user_id, expiry)
    return token


def verify_password_reset_token(token: str) -> Optional[str]:
    """Verify a password reset token and return user_id if valid."""
    if token not in _password_reset_tokens:
        return None
    
    user_id, expiry = _password_reset_tokens[token]
    if datetime.utcnow() > expiry:
        del _password_reset_tokens[token]
        return None
    
    return user_id


def invalidate_password_reset_token(token: str):
    """Invalidate a password reset token after use."""
    if token in _password_reset_tokens:
        del _password_reset_tokens[token]


# ============================================================================
# Dependencies
# ============================================================================

async def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> UserInDB:
    """Get the current authenticated user from JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = decode_token(token)
        
        if payload.type != "access":
            raise credentials_exception
        
        user_id = payload.sub
        if user_id is None:
            raise credentials_exception
            
    except JWTError:
        raise credentials_exception
    
    user = get_user_by_id(user_id)
    if user is None:
        raise credentials_exception
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    return user


async def get_current_active_user(
    current_user: Annotated[UserInDB, Depends(get_current_user)]
) -> UserInDB:
    """Get current active user."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    return current_user


def require_role(allowed_roles: list[str]):
    """Dependency to require specific roles."""
    async def role_checker(
        current_user: Annotated[UserInDB, Depends(get_current_user)]
    ) -> UserInDB:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return role_checker


# Role-based dependencies
require_admin = require_role(["admin"])
require_analyst = require_role(["admin", "analyst"])
require_viewer = require_role(["admin", "analyst", "viewer"])


# ============================================================================
# API Key Authentication (for API access)
# ============================================================================

class APIKey(BaseModel):
    """API Key model."""
    id: str
    name: str
    key_prefix: str  # First 8 chars for identification
    user_id: str
    created_at: datetime
    last_used: Optional[datetime] = None
    is_active: bool = True


_api_keys_db: dict[str, dict] = {}  # key_hash -> APIKey data


def create_api_key(user_id: str, name: str) -> tuple[str, APIKey]:
    """Create a new API key for a user."""
    import uuid
    import hashlib
    
    # Generate random API key
    raw_key = secrets.token_urlsafe(32)
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    
    key_data = {
        "id": str(uuid.uuid4()),
        "name": name,
        "key_prefix": raw_key[:8],
        "user_id": user_id,
        "created_at": datetime.utcnow(),
        "last_used": None,
        "is_active": True
    }
    
    _api_keys_db[key_hash] = key_data
    
    # Return the raw key (only shown once) and the key metadata
    return raw_key, APIKey(**key_data)


def verify_api_key(api_key: str) -> Optional[UserInDB]:
    """Verify an API key and return the associated user."""
    import hashlib
    
    key_hash = hashlib.sha256(api_key.encode()).hexdigest()
    
    if key_hash not in _api_keys_db:
        return None
    
    key_data = _api_keys_db[key_hash]
    
    if not key_data["is_active"]:
        return None
    
    # Update last used
    _api_keys_db[key_hash]["last_used"] = datetime.utcnow()
    
    return get_user_by_id(key_data["user_id"])


async def get_api_key_user(request: Request) -> Optional[UserInDB]:
    """Extract and verify API key from request header."""
    api_key = request.headers.get("X-API-Key")
    if not api_key:
        return None
    return verify_api_key(api_key)


# ============================================================================
# Combined Authentication (JWT or API Key)
# ============================================================================

async def get_current_user_or_api_key(
    request: Request,
    token: Annotated[Optional[str], Depends(oauth2_scheme)] = None
) -> UserInDB:
    """Authenticate via JWT token or API key."""
    
    # Try API key first
    api_key_user = await get_api_key_user(request)
    if api_key_user:
        return api_key_user
    
    # Fall back to JWT
    if token:
        return await get_current_user(token)
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required",
        headers={"WWW-Authenticate": "Bearer"},
    )


# ============================================================================
# Initialize Default Admin User
# ============================================================================

def init_default_admin():
    """Create default admin user if no users exist."""
    if not _users_db:
        admin_user = UserCreate(
            email="admin@vulnscan.local",
            username="admin",
            full_name="System Administrator",
            password="changeme123"  # Change this immediately!
        )
        create_user(admin_user, role="admin")
        print("Created default admin user: admin@vulnscan.local / changeme123")
        print("WARNING: Change the default password immediately!")


# Initialize on module load
init_default_admin()
