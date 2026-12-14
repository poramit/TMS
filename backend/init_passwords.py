"""One-time helper to set real bcrypt password hashes for seeded BNS Group users."""

from passlib.context import CryptContext

from app.database import SessionLocal
from app.models import User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def set_demo_passwords(default_password: str = "BnsDemo@2026") -> None:
    db = SessionLocal()
    try:
        hashed = pwd_context.hash(default_password)
        users = db.query(User).all()
        for u in users:
            u.password_hash = hashed
        db.commit()
        print(f"Updated password hash for {len(users)} BNS Group user(s).")
    finally:
        db.close()


if __name__ == "__main__":
    set_demo_passwords()
