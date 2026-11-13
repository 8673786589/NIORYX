
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --------------------------------------------------
# REGISTRATION
# --------------------------------------------------

class UserRegister(BaseModel):
    email: EmailStr = Field(max_length=320)

    password: str = Field(
        min_length=12,
        max_length=128
    )


class RegistrationResponse(BaseModel):
    message: str
    email: EmailStr
    email_verification_required: bool = True


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

class UserLogin(BaseModel):
    email: EmailStr = Field(max_length=320)

    password: str = Field(
        min_length=1,
        max_length=128
    )


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


# --------------------------------------------------
# USER ACCOUNT
# --------------------------------------------------

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: str
    email: EmailStr
    role: str
    is_active: bool
    email_verified: bool
    created_at: datetime


# --------------------------------------------------
# EMAIL VERIFICATION
# --------------------------------------------------

class EmailVerificationRequest(BaseModel):
    token: str = Field(
        min_length=32,
        max_length=256
    )


class ResendVerificationRequest(BaseModel):
    email: EmailStr = Field(max_length=320)


# --------------------------------------------------
# PASSWORD RECOVERY
# --------------------------------------------------

class ForgotPasswordRequest(BaseModel):
    email: EmailStr = Field(max_length=320)


class ResetPasswordRequest(BaseModel):
    token: str = Field(
        min_length=32,
        max_length=256
    )

    new_password: str = Field(
        min_length=12,
        max_length=128
    )


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(
        min_length=1,
        max_length=128
    )

    new_password: str = Field(
        min_length=12,
        max_length=128
    )


# --------------------------------------------------
# GENERIC ACCOUNT SECURITY RESPONSE
# --------------------------------------------------

class AccountMessageResponse(BaseModel):
    message: str
