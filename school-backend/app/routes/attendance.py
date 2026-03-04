from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from typing import List, Optional
from datetime import date

from app.database import get_db
from app.models.attendance import Attendance
from app.models.student import Student
from app.models.class_model import Class
from app.schemas.attendance import AttendanceCreate, AttendanceBulkCreate, AttendanceResponse, AttendanceStats

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


@router.get("", response_model=List[AttendanceResponse])
async def list_attendance(
    class_id: Optional[int] = None,
    attendance_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Attendance).options(
        selectinload(Attendance.student), selectinload(Attendance.class_)
    )
    if class_id is not None:
        query = query.where(Attendance.class_id == class_id)
    if attendance_date is not None:
        query = query.where(Attendance.date == attendance_date)

    result = await db.execute(query)
    records = result.scalars().all()
    return [
        AttendanceResponse(
            id=r.id,
            student_id=r.student_id,
            class_id=r.class_id,
            date=r.date,
            status=r.status,
            student_name=f"{r.student.first_name} {r.student.last_name}" if r.student else None,
            class_name=r.class_.name if r.class_ else None,
        )
        for r in records
    ]


@router.post("", response_model=List[AttendanceResponse], status_code=201)
async def mark_attendance(bulk: AttendanceBulkCreate, db: AsyncSession = Depends(get_db)):
    created = []
    for record in bulk.records:
        # Check if attendance already exists for this student on this date
        existing = await db.execute(
            select(Attendance).where(
                and_(
                    Attendance.student_id == record.student_id,
                    Attendance.class_id == bulk.class_id,
                    Attendance.date == bulk.date,
                )
            )
        )
        existing_record = existing.scalar_one_or_none()
        if existing_record:
            # Update existing
            existing_record.status = record.status
            await db.commit()
            await db.refresh(existing_record)
            created.append(existing_record)
        else:
            # Create new
            db_attendance = Attendance(
                student_id=record.student_id,
                class_id=bulk.class_id,
                date=bulk.date,
                status=record.status,
            )
            db.add(db_attendance)
            await db.commit()
            await db.refresh(db_attendance)
            created.append(db_attendance)

    # Load relationships
    responses = []
    for a in created:
        student_result = await db.execute(select(Student).where(Student.id == a.student_id))
        student = student_result.scalar_one_or_none()
        class_result = await db.execute(select(Class).where(Class.id == a.class_id))
        cls = class_result.scalar_one_or_none()
        responses.append(
            AttendanceResponse(
                id=a.id,
                student_id=a.student_id,
                class_id=a.class_id,
                date=a.date,
                status=a.status,
                student_name=f"{student.first_name} {student.last_name}" if student else None,
                class_name=cls.name if cls else None,
            )
        )
    return responses


@router.get("/student/{student_id}", response_model=List[AttendanceResponse])
async def get_student_attendance(student_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Attendance)
        .options(selectinload(Attendance.student), selectinload(Attendance.class_))
        .where(Attendance.student_id == student_id)
        .order_by(Attendance.date.desc())
    )
    records = result.scalars().all()
    return [
        AttendanceResponse(
            id=r.id,
            student_id=r.student_id,
            class_id=r.class_id,
            date=r.date,
            status=r.status,
            student_name=f"{r.student.first_name} {r.student.last_name}" if r.student else None,
            class_name=r.class_.name if r.class_ else None,
        )
        for r in records
    ]


@router.get("/stats/{student_id}", response_model=AttendanceStats)
async def get_attendance_stats(student_id: int, db: AsyncSession = Depends(get_db)):
    student_result = await db.execute(select(Student).where(Student.id == student_id))
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    result = await db.execute(
        select(Attendance).where(Attendance.student_id == student_id)
    )
    records = result.scalars().all()

    total = len(records)
    present = sum(1 for r in records if r.status == "present")
    absent = sum(1 for r in records if r.status == "absent")
    late = sum(1 for r in records if r.status == "late")
    percentage = (present / total * 100) if total > 0 else 0.0

    return AttendanceStats(
        student_id=student_id,
        student_name=f"{student.first_name} {student.last_name}",
        total_days=total,
        present_days=present,
        absent_days=absent,
        late_days=late,
        attendance_percentage=round(percentage, 2),
    )
