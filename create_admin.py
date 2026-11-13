
from getpass import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.exc import IntegrityError

from auth.security import hash_password
from database.connection import SessionLocal
from models.user import User


def create_admin():
    print("\n================================")
    print("       NIORYX ADMIN SETUP")
    print("================================\n")

    email_input = input("Administrator email: ").strip()

    try:
        email = TypeAdapter(EmailStr).validate_python(email_input)
        email = str(email).strip().lower()
    except ValidationError:
        print("\nERROR: Please enter a valid email address.")
        return

    password = getpass("Create administrator password: ")

    if len(password) < 12:
        print("\nERROR: Password must contain at least 12 characters.")
        return

    if len(password) > 128:
        print("\nERROR: Password cannot exceed 128 characters.")
        return

    confirm_password = getpass("Confirm administrator password: ")

    if password != confirm_password:
        print("\nERROR: Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_admin = (
            db.query(User)
            .filter(User.role == "admin")
            .first()
        )

        if existing_admin:
            print("\nERROR: An administrator already exists.")
            print("Use the existing administrator account.")
            return

        existing_user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        if existing_user:
            print("\nERROR: This email is already registered.")
            return

        admin = User(
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nSUCCESS: Administrator account created.")
        print("Email:", admin.email)
        print("Role:", admin.role)
        print("User ID:", admin.user_id)
        print("\nKeep your credentials private.")

    except IntegrityError:
        db.rollback()
        print("\nERROR: Account creation failed due to a database conflict.")

    except Exception:
        db.rollback()
        print("\nERROR: Administrator setup failed.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
