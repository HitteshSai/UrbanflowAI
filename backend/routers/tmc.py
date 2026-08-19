"""
UrbanFlow AI — Traffic Management Centre (TMC) Priority Router
Handles incoming signal priority corridor requests, reviews, operator decisions, and route update synchronization.
"""
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from ..models import TmcRequest, TmcRequestCreate, TmcDecisionPayload, TmcRouteUpdateRequest
from ..database import tmc_store


router = APIRouter(prefix="/api/tmc", tags=["TMC Corridor Pre-emption"])


@router.get("/requests", response_model=List[TmcRequest])
def get_incoming_requests():
    """Retrieve all incoming corridor signal pre-emption requests."""
    return tmc_store.get_all()


@router.post("/requests", response_model=TmcRequest)
def create_priority_request(payload: TmcRequestCreate):
    """Emergency Services creates a new corridor signal priority request for TMC review."""
    return tmc_store.create_or_update(payload)


@router.get("/requests/{request_id}", response_model=TmcRequest)
def get_request_details(request_id: str):
    """TMC operator inspects specific request details and AI justifications."""
    req = tmc_store.get(request_id)
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req


@router.post("/requests/{request_id}/approve", response_model=TmcRequest)
def approve_request(request_id: str, decision: Optional[TmcDecisionPayload] = None):
    """TMC operator authorizes the emergency corridor green wave."""
    reason = decision.reason if decision else None
    req = tmc_store.approve(request_id, reason)
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req


@router.post("/requests/{request_id}/modify", response_model=TmcRequest)
def modify_request(request_id: str, decision: Optional[TmcDecisionPayload] = None):
    """TMC operator adjusts signal timings for balanced traffic flow."""
    reason = decision.reason if decision else None
    timing = decision.modifiedTiming if decision else None
    req = tmc_store.modify(request_id, reason, timing)
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req


@router.post("/requests/{request_id}/reject", response_model=TmcRequest)
def reject_request(request_id: str, decision: Optional[TmcDecisionPayload] = None):
    """TMC operator rejects corridor request with operational justification."""
    reason = decision.reason if decision else "Manual override / heavy conflicting arterial load."
    req = tmc_store.reject(request_id, reason)
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req


@router.post("/requests/{request_id}/update-route", response_model=TmcRequest)
def update_corridor_route(request_id: str, update: TmcRouteUpdateRequest):
    """Updates TMC request when emergency corridor is rerouted due to an active incident."""
    req = tmc_store.update_route(request_id, update)
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req
