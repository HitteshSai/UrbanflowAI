"""
UrbanFlow AI — Hospitals Registry Router
"""
from typing import List
from fastapi import APIRouter, HTTPException
from ..models import HospitalInfo
from ..database import HOSPITALS_DB


router = APIRouter(prefix="/api/hospitals", tags=["Hospitals Registry"])


@router.get("", response_model=List[HospitalInfo])
def list_hospitals():
    return list(HOSPITALS_DB.values())


@router.get("/{hospital_id}", response_model=HospitalInfo)
def get_hospital(hospital_id: str):
    if hospital_id in HOSPITALS_DB:
        return HOSPITALS_DB[hospital_id]
    raise HTTPException(status_code=404, detail=f"Hospital '{hospital_id}' not found.")
