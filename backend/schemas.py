from pydantic import BaseModel
from typing import Optional

class UserLogin(BaseModel):
    email: str
    password: str

class UserRegister(BaseModel):
    email: str
    password: str
    name: str
    organization: str
    role: str = "authority"

class InvestigationCreate(BaseModel):
    title: str
    flight_id: str
    aircraft_type: str
    user_id: str

class InvestigationUpdate(BaseModel):
    title: Optional[str] = None

class MessageCreate(BaseModel):
    content: str
    sender_type: str = "user"
