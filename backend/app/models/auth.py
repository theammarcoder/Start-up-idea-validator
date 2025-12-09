from pydantic import BaseModel, EmailStr, Field, validator
import re

def validate_password(v: str) -> str:
    if len(v) < 8:
        raise ValueError('Password must be at least 8 characters long')
    if not re.search(r"[A-Z]", v):
        raise ValueError('Password must contain at least one uppercase letter')
    if not re.search(r"[a-z]", v):
        raise ValueError('Password must contain at least one lowercase letter')
    if not re.search(r"\d", v):
        raise ValueError('Password must contain at least one number')
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
        raise ValueError('Password must contain at least one special character')
    return v

class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    name: str = Field(min_length=1)

    @validator('password')
    def password_complexity(cls, v):
        return validate_password(v)

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordInput(BaseModel):
    email: EmailStr

class ResetPasswordInput(BaseModel):
    token: str
    password: str = Field(min_length=8)

    @validator('password')
    def password_complexity(cls, v):
        return validate_password(v)