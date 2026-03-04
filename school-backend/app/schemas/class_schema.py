from pydantic import BaseModel
from typing import Optional


class ClassCreate(BaseModel):
    name: str
    section: Optional[str] = None
    room_number: Optional[str] = None
    teacher_id: Optional[int] = None


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    section: Optional[str] = None
    room_number: Optional[str] = None
    teacher_id: Optional[int] = None


class ClassResponse(BaseModel):
    id: int
    name: str
    section: Optional[str] = None
    room_number: Optional[str] = None
    teacher_id: Optional[int] = None
    teacher_name: Optional[str] = None
    student_count: int = 0

    class Config:
        from_attributes = True
