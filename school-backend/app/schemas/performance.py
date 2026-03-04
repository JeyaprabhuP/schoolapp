from pydantic import BaseModel
from datetime import date
from typing import Optional


class PerformanceCreate(BaseModel):
    student_id: int
    class_id: int
    subject: str
    score: float
    max_score: float = 100.0
    exam_type: Optional[str] = None
    date: Optional[date] = None
    remarks: Optional[str] = None


class PerformanceUpdate(BaseModel):
    subject: Optional[str] = None
    score: Optional[float] = None
    max_score: Optional[float] = None
    exam_type: Optional[str] = None
    date: Optional[date] = None
    remarks: Optional[str] = None


class PerformanceResponse(BaseModel):
    id: int
    student_id: int
    class_id: int
    subject: str
    score: float
    max_score: float
    exam_type: Optional[str] = None
    date: Optional[date] = None
    remarks: Optional[str] = None
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    percentage: float = 0.0

    class Config:
        from_attributes = True
