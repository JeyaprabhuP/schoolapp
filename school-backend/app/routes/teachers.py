from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.database import get_db
from app.models.teacher import Teacher
from app.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherResponse

router = APIRouter(prefix="/api/teachers", tags=["teachers"])


@router.get("", response_model=List[TeacherResponse])
async def list_teachers(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher))
    teachers = result.scalars().all()
    return teachers


@router.post("", response_model=TeacherResponse, status_code=201)
async def create_teacher(teacher: TeacherCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Teacher).where(Teacher.email == teacher.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Teacher with this email already exists")

    db_teacher = Teacher(**teacher.model_dump())
    db.add(db_teacher)
    await db.commit()
    await db.refresh(db_teacher)
    return db_teacher


@router.get("/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(teacher_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.put("/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(teacher_id: int, teacher_update: TeacherUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    update_data = teacher_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(teacher, key, value)

    await db.commit()
    await db.refresh(teacher)
    return teacher


@router.delete("/{teacher_id}")
async def delete_teacher(teacher_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    await db.delete(teacher)
    await db.commit()
    return {"message": "Teacher deleted successfully"}
