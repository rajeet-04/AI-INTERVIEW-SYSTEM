from fastapi import APIRouter
from pydantic import BaseModel
from database import cursor, conn

router = APIRouter()


class User(BaseModel):
    username: str
    password: str


@router.post("/signup")
def signup(user: User):
    cursor.execute(
        "INSERT INTO users (username,password) VALUES (?,?)",
        (user.username, user.password),
    )

    conn.commit()

    return {"message": "User created successfully"}


@router.post("/login")
def login(user: User):
    cursor.execute(
        "SELECT * FROM users WHERE username=? AND password=?",
        (user.username, user.password),
    )

    data = cursor.fetchone()

    if data:
        return {"message": "Login successful"}

    return {"message": "Invalid credentials"}
