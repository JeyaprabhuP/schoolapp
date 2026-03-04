from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Class(Base):
    __tablename__ = "classes"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False, unique=True)
    section = Column(String, nullable=True)
    room_number = Column(String, nullable=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=True)

    teacher = relationship("Teacher", back_populates="classes")
    students = relationship("Student", back_populates="class_")
    attendances = relationship("Attendance", back_populates="class_")
    performances = relationship("Performance", back_populates="class_")
