"""Authentication router (JWT + MySQL user verification)."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from jose import jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User
from app.schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    # Verify bcrypt password hash safely
    try:
        valid = pwd_context.verify(payload.password, user.password_hash)
    except ValueError:
        valid = False
    if not valid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    exp = datetime.now(timezone.utc) + timedelta(hours=12)
    token = jwt.encode(
        {"sub": str(user.id), "email": user.email, "role": user.role.name, "exp": exp},
        settings.SECRET_KEY,
        algorithm="HS256",
    )
    return TokenResponse(access_token=token, user_name=user.full_name, role=user.role.name)
