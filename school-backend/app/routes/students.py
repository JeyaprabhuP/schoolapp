from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List

from app.database import get_db
from app.models.student import Student
from app.models.class_model import Class
from app.schemas.student import StudentCreate, StudentUpdate, StudentResponse

router = APIRouter(prefix="/api/students", tags=["students"])


@router.get("", response_model=List[StudentResponse])
async def list_students(class_id: int | None = None, db: AsyncSession = Depends(get_db)):
    query = select(Student).options(selectinload(Student.class_))
    if class_id is not None:
        query = query.where(Student.class_id == class_id)
    result = await db.execute(query)
    students = result.scalars().all()
    return [
        StudentResponse(
            id=s.id,
            first_name=s.first_name,
            last_name=s.last_name,
            email=s.email,
            phone=s.phone,
            date_of_birth=s.date_of_birth,
            address=s.address,
            class_id=s.class_id,
            enrollment_date=s.enrollment_date,
            class_name=s.class_.name if s.class_ else None,
        )
        for s in students
    ]


@router.post("", response_model=StudentResponse, status_code=201)
async def create_student(student: StudentCreate, db: AsyncSession = Depends(get_db)):
    # Check for duplicate email
    existing = await db.execute(select(Student).where(Student.email == student.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Student with this email already exists")

    db_student = Student(**student.model_dump())
    db.add(db_student)
    await db.commit()
    await db.refresh(db_student)

    # Load class relationship
    if db_student.class_id:
        result = await db.execute(select(Class).where(Class.id == db_student.class_id))
        class_obj = result.scalar_one_or_none()
        class_name = class_obj.name if class_obj else None
    else:
        class_name = None

    return StudentResponse(
        id=db_student.id,
        first_name=db_student.first_name,
        last_name=db_student.last_name,
        email=db_student.email,
        phone=db_student.phone,
        date_of_birth=db_student.date_of_birth,
        address=db_student.address,
        class_id=db_student.class_id,
        enrollment_date=db_student.enrollment_date,
        class_name=class_name,
    )


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(student_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Student).options(selectinload(Student.class_)).where(Student.id == student_id)
    )
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return StudentResponse(
        id=student.id,
        first_name=student.first_name,
        last_name=student.last_name,
        email=student.email,
        phone=student.phone,
        date_of_birth=student.date_of_birth,
        address=student.address,
        class_id=student.class_id,
        enrollment_date=student.enrollment_date,
        class_name=student.class_.name if student.class_ else None,
    )


@router.put("/{student_id}", response_model=StudentResponse)
async def update_student(student_id: int, student_update: StudentUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    update_data = student_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(student, key, value)

    await db.commit()
    await db.refresh(student)

    if student.class_id:
        cls_result = await db.execute(select(Class).where(Class.id == student.class_id))
        class_obj = cls_result.scalar_one_or_none()
        class_name = class_obj.name if class_obj else None
    else:
        class_name = None

    return StudentResponse(
        id=student.id,
        first_name=student.first_name,
        last_name=student.last_name,
        email=student.email,
        phone=student.phone,
        date_of_birth=student.date_of_birth,
        address=student.address,
        class_id=student.class_id,
        enrollment_date=student.enrollment_date,
        class_name=class_name,
    )


@router.delete("/{student_id}")
async def delete_student(student_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    await db.delete(student)
    await db.commit()
    return {"message": "Student deleted successfully"}
