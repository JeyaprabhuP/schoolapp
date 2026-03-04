from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import List

from app.database import get_db
from app.models.class_model import Class
from app.models.student import Student
from app.models.teacher import Teacher
from app.schemas.class_schema import ClassCreate, ClassUpdate, ClassResponse

router = APIRouter(prefix="/api/classes", tags=["classes"])


@router.get("", response_model=List[ClassResponse])
async def list_classes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Class).options(selectinload(Class.teacher), selectinload(Class.students))
    )
    classes = result.scalars().all()
    return [
        ClassResponse(
            id=c.id,
            name=c.name,
            section=c.section,
            room_number=c.room_number,
            teacher_id=c.teacher_id,
            teacher_name=f"{c.teacher.first_name} {c.teacher.last_name}" if c.teacher else None,
            student_count=len(c.students),
        )
        for c in classes
    ]


@router.post("", response_model=ClassResponse, status_code=201)
async def create_class(class_data: ClassCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Class).where(Class.name == class_data.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Class with this name already exists")

    if class_data.teacher_id:
        teacher_result = await db.execute(select(Teacher).where(Teacher.id == class_data.teacher_id))
        if not teacher_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Teacher not found")

    db_class = Class(**class_data.model_dump())
    db.add(db_class)
    await db.commit()
    await db.refresh(db_class)

    teacher_name = None
    if db_class.teacher_id:
        teacher_result = await db.execute(select(Teacher).where(Teacher.id == db_class.teacher_id))
        teacher = teacher_result.scalar_one_or_none()
        teacher_name = f"{teacher.first_name} {teacher.last_name}" if teacher else None

    return ClassResponse(
        id=db_class.id,
        name=db_class.name,
        section=db_class.section,
        room_number=db_class.room_number,
        teacher_id=db_class.teacher_id,
        teacher_name=teacher_name,
        student_count=0,
    )


@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(class_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Class).options(selectinload(Class.teacher), selectinload(Class.students)).where(Class.id == class_id)
    )
    cls = result.scalar_one_or_none()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return ClassResponse(
        id=cls.id,
        name=cls.name,
        section=cls.section,
        room_number=cls.room_number,
        teacher_id=cls.teacher_id,
        teacher_name=f"{cls.teacher.first_name} {cls.teacher.last_name}" if cls.teacher else None,
        student_count=len(cls.students),
    )


@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(class_id: int, class_update: ClassUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Class).options(selectinload(Class.teacher), selectinload(Class.students)).where(Class.id == class_id)
    )
    cls = result.scalar_one_or_none()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    update_data = class_update.model_dump(exclude_unset=True)

    if "teacher_id" in update_data and update_data["teacher_id"] is not None:
        teacher_result = await db.execute(select(Teacher).where(Teacher.id == update_data["teacher_id"]))
        if not teacher_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Teacher not found")

    for key, value in update_data.items():
        setattr(cls, key, value)

    await db.commit()
    await db.refresh(cls)

    # Reload relationships
    result = await db.execute(
        select(Class).options(selectinload(Class.teacher), selectinload(Class.students)).where(Class.id == class_id)
    )
    cls = result.scalar_one_or_none()

    return ClassResponse(
        id=cls.id,
        name=cls.name,
        section=cls.section,
        room_number=cls.room_number,
        teacher_id=cls.teacher_id,
        teacher_name=f"{cls.teacher.first_name} {cls.teacher.last_name}" if cls.teacher else None,
        student_count=len(cls.students),
    )


@router.delete("/{class_id}")
async def delete_class(class_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Class).where(Class.id == class_id))
    cls = result.scalar_one_or_none()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    await db.delete(cls)
    await db.commit()
    return {"message": "Class deleted successfully"}
