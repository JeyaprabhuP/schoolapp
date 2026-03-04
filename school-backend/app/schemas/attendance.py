from pydantic import BaseModel
from datetime import date
from typing import Optional, List


class AttendanceCreate(BaseModel):
    student_id: int
    class_id: int
    date: date
    status: str  # present, absent, late


class AttendanceBulkCreate(BaseModel):
    class_id: int
    date: date
    records: List[AttendanceCreate]


class AttendanceResponse(BaseModel):
    id: int
    student_id: int
    class_id: int
    date: date
    status: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None

    class Config:
        from_attributes = True


class AttendanceStats(BaseModel):
    student_id: int
    student_name: str
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    attendance_percentage: float
