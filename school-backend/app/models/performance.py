from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Performance(Base):
    __tablename__ = "performance"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id"), nullable=False)
    subject = Column(String, nullable=False)
    score = Column(Float, nullable=False)
    max_score = Column(Float, nullable=False, default=100.0)
    exam_type = Column(String, nullable=True)  # midterm, final, quiz, assignment
    date = Column(Date, nullable=True)
    remarks = Column(String, nullable=True)

    student = relationship("Student", back_populates="performances")
    class_ = relationship("Class", back_populates="performances")
