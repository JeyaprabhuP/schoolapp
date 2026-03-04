from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional


class StudentCreate(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    class_id: Optional[int] = None
    enrollment_date: Optional[date] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    class_id: Optional[int] = None
    enrollment_date: Optional[date] = None


class StudentResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    class_id: Optional[int] = None
    enrollment_date: Optional[date] = None
    class_name: Optional[str] = None

    class Config:
        from_attributes = True
