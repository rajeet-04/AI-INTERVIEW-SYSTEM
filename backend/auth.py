from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
import bcrypt
import jwt
import os
from dotenv import load_dotenv
import re

load_dotenv()

router = APIRouter(prefix="/auth")
security = HTTPBearer()

JWT_SECRET = os.getenv(
    "JWT_SECRET", "your-secret-key-change-in-production-min-32-chars"
)
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))


class UserRegister(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class UserResponse(BaseModel):
    id: int
    email: str
    created_at: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: int, email: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.utcnow(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    token = credentials.credentials
    payload = decode_token(token)
    return {"user_id": int(payload["sub"]), "email": payload["email"]}


def validate_password_strength(password: str) -> tuple[bool, str]:
    if len(password) < 8:
        return False, "Password must be at least 8 characters"
    if not re.search(r"[A-Z]", password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r"[a-z]", password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r"\d", password):
        return False, "Password must contain at least one digit"
    return True, "Valid password"


@router.post("/register", response_model=TokenResponse)
async def register(user: UserRegister):
    from database import cursor, conn

    valid, msg = validate_password_strength(user.password)
    if not valid:
        raise HTTPException(status_code=400, detail=msg)

    cursor.execute("SELECT id FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already registered")

    password_hash = hash_password(user.password)
    cursor.execute(
        "INSERT INTO users (email, password_hash) VALUES (?, ?)",
        (user.email, password_hash),
    )
    conn.commit()

    cursor.execute(
        "SELECT id, email, created_at FROM users WHERE email = ?", (user.email,)
    )
    db_user = cursor.fetchone()

    token = create_access_token(db_user[0], db_user[1])

    return TokenResponse(
        access_token=token,
        user={"id": db_user[0], "email": db_user[1], "created_at": str(db_user[2])},
    )


@router.post("/login", response_model=TokenResponse)
async def login(user: UserLogin):
    from database import cursor

    cursor.execute(
        "SELECT id, email, password_hash, created_at FROM users WHERE email = ?",
        (user.email,),
    )
    db_user = cursor.fetchone()

    if not db_user or not verify_password(user.password, db_user[2]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(db_user[0], db_user[1])

    return TokenResponse(
        access_token=token,
        user={"id": db_user[0], "email": db_user[1], "created_at": str(db_user[3])},
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    from database import cursor

    cursor.execute(
        "SELECT id, email, created_at FROM users WHERE id = ?",
        (current_user["user_id"],),
    )
    db_user = cursor.fetchone()

    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    return UserResponse(id=db_user[0], email=db_user[1], created_at=str(db_user[2]))
