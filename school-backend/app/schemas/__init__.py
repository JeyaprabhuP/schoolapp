from app.schemas.student import StudentCreate, StudentUpdate, StudentResponse
from app.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherResponse
from app.schemas.class_schema import ClassCreate, ClassUpdate, ClassResponse
from app.schemas.attendance import AttendanceCreate, AttendanceBulkCreate, AttendanceResponse, AttendanceStats
from app.schemas.performance import PerformanceCreate, PerformanceUpdate, PerformanceResponse

__all__ = [
    "StudentCreate", "StudentUpdate", "StudentResponse",
    "TeacherCreate", "TeacherUpdate", "TeacherResponse",
    "ClassCreate", "ClassUpdate", "ClassResponse",
    "AttendanceCreate", "AttendanceBulkCreate", "AttendanceResponse", "AttendanceStats",
    "PerformanceCreate", "PerformanceUpdate", "PerformanceResponse",
]
