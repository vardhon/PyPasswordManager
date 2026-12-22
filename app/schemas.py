from pydantic import BaseModel, EmailStr
from typing import Optional

class Users(BaseModel):
    email: EmailStr
    password: str

class Passwords(BaseModel):
    title: str
    email: EmailStr
    password: str
    website_url: str
    master_password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    id: Optional[int] = None


class GetPassRequest(BaseModel):
    master_password: str

class GetPassResponse(BaseModel):
    id: int
    title: str
    email: str
    website_url: str
    class Config:
        from_attributes = True

class GetPassResponseOne(GetPassResponse):
    password: str