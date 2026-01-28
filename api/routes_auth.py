"""
Authentication API Routes

Endpoints for:
- User registration
- Login/logout
- Token refresh
- Password management
- API key management
"""

from datetime import datetime
from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm

from api.auth import (
    UserCreate, UserResponse, UserLogin, UserInDB,
    Token, PasswordChange, PasswordReset, PasswordResetConfirm,
    APIKey,
    create_user, authenticate_user, get_user_by_email, get_user_by_id,
    create_tokens, decode_token, update_user_password,
    create_password_reset_token, verify_password_reset_token,
    invalidate_password_reset_token, verify_password,
    get_current_user, get_current_active_user, require_admin,
    create_api_key, _api_keys_db, _users_db
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


# ============================================================================
# Registration & Login
# ============================================================================

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user: UserCreate):
    """
    Register a new user account.
    
    New users are created with the 'viewer' role by default.
    Contact an administrator to upgrade permissions.
    """
    db_user = create_user(user, role="viewer")
    return UserResponse(
        id=db_user.id,
        email=db_user.email,
        username=db_user.username,
        full_name=db_user.full_name,
        role=db_user.role,
        is_active=db_user.is_active,
        created_at=db_user.created_at,
        last_login=db_user.last_login
    )


@router.post("/login", response_model=Token)
async def login(form_data: Annotated[OAuth2PasswordRequestForm, Depends()]):
    """
    Authenticate and receive access/refresh tokens.
    
    Use the access_token in the Authorization header for subsequent requests:
    `Authorization: Bearer <access_token>`
    """
    # OAuth2PasswordRequestForm uses 'username' field, but we accept email
    user = authenticate_user(form_data.username, form_data.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    return create_tokens(user.id, user.email, user.role)


@router.post("/login/json", response_model=Token)
async def login_json(credentials: UserLogin):
    """
    Alternative login endpoint accepting JSON body.
    """
    user = authenticate_user(credentials.email, credentials.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    return create_tokens(user.id, user.email, user.role)


@router.post("/refresh", response_model=Token)
async def refresh_token(refresh_token: str):
    """
    Get new access token using refresh token.
    """
    try:
        payload = decode_token(refresh_token)
        
        if payload.type != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
        
        user = get_user_by_id(payload.sub)
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive"
            )
        
        return create_tokens(user.id, user.email, user.role)
        
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )


# ============================================================================
# Current User
# ============================================================================

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: Annotated[UserInDB, Depends(get_current_active_user)]
):
    """Get current authenticated user's information."""
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        username=current_user.username,
        full_name=current_user.full_name,
        role=current_user.role,
        is_active=current_user.is_active,
        created_at=current_user.created_at,
        last_login=current_user.last_login
    )


@router.patch("/me", response_model=UserResponse)
async def update_current_user(
    current_user: Annotated[UserInDB, Depends(get_current_active_user)],
    full_name: str = None,
    username: str = None
):
    """Update current user's profile."""
    if current_user.id in _users_db:
        if full_name is not None:
            _users_db[current_user.id]["full_name"] = full_name
        if username is not None:
            # Check username uniqueness
            for uid, u in _users_db.items():
                if uid != current_user.id and u["username"] == username:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Username already taken"
                    )
            _users_db[current_user.id]["username"] = username
    
    updated_user = get_user_by_id(current_user.id)
    return UserResponse(
        id=updated_user.id,
        email=updated_user.email,
        username=updated_user.username,
        full_name=updated_user.full_name,
        role=updated_user.role,
        is_active=updated_user.is_active,
        created_at=updated_user.created_at,
        last_login=updated_user.last_login
    )


# ============================================================================
# Password Management
# ============================================================================

@router.post("/change-password")
async def change_password(
    current_user: Annotated[UserInDB, Depends(get_current_active_user)],
    password_change: PasswordChange
):
    """Change current user's password."""
    # Verify current password
    if not verify_password(password_change.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Update password
    update_user_password(current_user.id, password_change.new_password)
    
    return {"message": "Password updated successfully"}


@router.post("/forgot-password")
async def forgot_password(
    password_reset: PasswordReset,
    background_tasks: BackgroundTasks
):
    """
    Request a password reset email.
    
    If the email exists, a reset link will be sent.
    For security, this endpoint always returns success.
    """
    user = get_user_by_email(password_reset.email)
    
    if user:
        token = create_password_reset_token(user.id)
        # In production, send email with reset link
        # background_tasks.add_task(send_password_reset_email, user.email, token)
        print(f"Password reset token for {user.email}: {token}")  # Dev only
    
    # Always return success to prevent email enumeration
    return {"message": "If the email exists, a password reset link has been sent"}


@router.post("/reset-password")
async def reset_password(reset_confirm: PasswordResetConfirm):
    """
    Reset password using token from email.
    """
    user_id = verify_password_reset_token(reset_confirm.token)
    
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    update_user_password(user_id, reset_confirm.new_password)
    invalidate_password_reset_token(reset_confirm.token)
    
    return {"message": "Password has been reset successfully"}


# ============================================================================
# API Key Management
# ============================================================================

@router.get("/api-keys", response_model=List[APIKey])
async def list_api_keys(
    current_user: Annotated[UserInDB, Depends(get_current_active_user)]
):
    """List all API keys for the current user."""
    user_keys = [
        APIKey(**key_data) 
        for key_data in _api_keys_db.values() 
        if key_data["user_id"] == current_user.id
    ]
    return user_keys


@router.post("/api-keys")
async def create_new_api_key(
    current_user: Annotated[UserInDB, Depends(get_current_active_user)],
    name: str
):
    """
    Create a new API key.
    
    **Important**: The full API key is only shown once. Store it securely.
    """
    raw_key, key_info = create_api_key(current_user.id, name)
    
    return {
        "api_key": raw_key,  # Only shown once!
        "key_info": key_info,
        "warning": "Store this API key securely. It will not be shown again."
    }


@router.delete("/api-keys/{key_id}")
async def revoke_api_key(
    key_id: str,
    current_user: Annotated[UserInDB, Depends(get_current_active_user)]
):
    """Revoke an API key."""
    for key_hash, key_data in _api_keys_db.items():
        if key_data["id"] == key_id:
            if key_data["user_id"] != current_user.id and current_user.role != "admin":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cannot revoke another user's API key"
                )
            _api_keys_db[key_hash]["is_active"] = False
            return {"message": "API key revoked"}
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="API key not found"
    )


# ============================================================================
# Admin User Management
# ============================================================================

@router.get("/users", response_model=List[UserResponse])
async def list_users(
    current_user: Annotated[UserInDB, Depends(require_admin)]
):
    """List all users (admin only)."""
    return [
        UserResponse(
            id=u["id"],
            email=u["email"],
            username=u["username"],
            full_name=u["full_name"],
            role=u["role"],
            is_active=u["is_active"],
            created_at=u["created_at"],
            last_login=u["last_login"]
        )
        for u in _users_db.values()
    ]


@router.patch("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    role: str,
    current_user: Annotated[UserInDB, Depends(require_admin)]
):
    """Update a user's role (admin only)."""
    if role not in ["admin", "analyst", "viewer"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Must be: admin, analyst, or viewer"
        )
    
    if user_id not in _users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent removing last admin
    if _users_db[user_id]["role"] == "admin" and role != "admin":
        admin_count = sum(1 for u in _users_db.values() if u["role"] == "admin")
        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot remove the last admin user"
            )
    
    _users_db[user_id]["role"] = role
    return {"message": f"User role updated to {role}"}


@router.patch("/users/{user_id}/status")
async def update_user_status(
    user_id: str,
    is_active: bool,
    current_user: Annotated[UserInDB, Depends(require_admin)]
):
    """Enable or disable a user account (admin only)."""
    if user_id not in _users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent disabling self
    if user_id == current_user.id and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot disable your own account"
        )
    
    _users_db[user_id]["is_active"] = is_active
    status_text = "enabled" if is_active else "disabled"
    return {"message": f"User account {status_text}"}


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: Annotated[UserInDB, Depends(require_admin)]
):
    """Delete a user account (admin only)."""
    if user_id not in _users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent deleting self
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )
    
    # Prevent deleting last admin
    if _users_db[user_id]["role"] == "admin":
        admin_count = sum(1 for u in _users_db.values() if u["role"] == "admin")
        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete the last admin user"
            )
    
    del _users_db[user_id]
    return {"message": "User deleted"}
