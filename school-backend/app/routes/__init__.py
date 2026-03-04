from app.routes.students import router as students_router
from app.routes.teachers import router as teachers_router
from app.routes.classes import router as classes_router
from app.routes.attendance import router as attendance_router
from app.routes.performance import router as performance_router

__all__ = [
    "students_router",
    "teachers_router",
    "classes_router",
    "attendance_router",
    "performance_router",
]
