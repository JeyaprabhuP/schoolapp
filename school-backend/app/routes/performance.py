from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List

from app.database import get_db
from app.models.performance import Performance
from app.models.student import Student
from app.models.class_model import Class
from app.schemas.performance import PerformanceCreate, PerformanceUpdate, PerformanceResponse

router = APIRouter(prefix="/api/performance", tags=["performance"])


def make_response(p: Performance, student: Student = None, cls: Class = None) -> PerformanceResponse:
    return PerformanceResponse(
        id=p.id,
        student_id=p.student_id,
        class_id=p.class_id,
        subject=p.subject,
        score=p.score,
        max_score=p.max_score,
        exam_type=p.exam_type,
        date=p.date,
        remarks=p.remarks,
        student_name=f"{student.first_name} {student.last_name}" if student else None,
        class_name=cls.name if cls else None,
        percentage=round((p.score / p.max_score * 100) if p.max_score > 0 else 0, 2),
    )


@router.get("", response_model=List[PerformanceResponse])
async def list_performance(
    student_id: int | None = None,
    class_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Performance).options(
        selectinload(Performance.student), selectinload(Performance.class_)
    )
    if student_id is not None:
        query = query.where(Performance.student_id == student_id)
    if class_id is not None:
        query = query.where(Performance.class_id == class_id)

    result = await db.execute(query)
    records = result.scalars().all()
    return [make_response(p, p.student, p.class_) for p in records]


@router.post("", response_model=PerformanceResponse, status_code=201)
async def create_performance(perf: PerformanceCreate, db: AsyncSession = Depends(get_db)):
    # Validate student exists
    student_result = await db.execute(select(Student).where(Student.id == perf.student_id))
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    db_perf = Performance(**perf.model_dump())
    db.add(db_perf)
    await db.commit()
    await db.refresh(db_perf)

    cls_result = await db.execute(select(Class).where(Class.id == db_perf.class_id))
    cls = cls_result.scalar_one_or_none()

    return make_response(db_perf, student, cls)


@router.get("/student/{student_id}", response_model=List[PerformanceResponse])
async def get_student_performance(student_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Performance)
        .options(selectinload(Performance.student), selectinload(Performance.class_))
        .where(Performance.student_id == student_id)
        .order_by(Performance.date.desc())
    )
    records = result.scalars().all()
    return [make_response(p, p.student, p.class_) for p in records]


@router.get("/class/{class_id}", response_model=List[PerformanceResponse])
async def get_class_performance(class_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Performance)
        .options(selectinload(Performance.student), selectinload(Performance.class_))
        .where(Performance.class_id == class_id)
        .order_by(Performance.date.desc())
    )
    records = result.scalars().all()
    return [make_response(p, p.student, p.class_) for p in records]


@router.put("/{performance_id}", response_model=PerformanceResponse)
async def update_performance(
    performance_id: int, perf_update: PerformanceUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Performance).where(Performance.id == performance_id))
    perf = result.scalar_one_or_none()
    if not perf:
        raise HTTPException(status_code=404, detail="Performance record not found")

    update_data = perf_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(perf, key, value)

    await db.commit()
    await db.refresh(perf)

    student_result = await db.execute(select(Student).where(Student.id == perf.student_id))
    student = student_result.scalar_one_or_none()
    cls_result = await db.execute(select(Class).where(Class.id == perf.class_id))
    cls = cls_result.scalar_one_or_none()

    return make_response(perf, student, cls)


@router.delete("/{performance_id}")
async def delete_performance(performance_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Performance).where(Performance.id == performance_id))
    perf = result.scalar_one_or_none()
    if not perf:
        raise HTTPException(status_code=404, detail="Performance record not found")

    await db.delete(perf)
    await db.commit()
    return {"message": "Performance record deleted successfully"}
