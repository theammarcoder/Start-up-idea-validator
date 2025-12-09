from pydantic import BaseModel, EmailStr

class AdminLoginInput(BaseModel):
    email: EmailStr
    password: str
