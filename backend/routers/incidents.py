"""
UrbanFlow AI — Incidents & Dynamic Calamity Detection Router
Handles incident simulation, querying, resolution, and real-time route impact evaluation.
"""
from typing import List
from fastapi import APIRouter, HTTPException
from ..models import (
    Incident, IncidentCreate, IncidentEvaluationRequest, IncidentEvaluationResponse
)
from ..database import incidents_store
from ..agents.orchestrator import orchestrator


router = APIRouter(prefix="/api/incidents", tags=["Incidents & Rerouting"])


@router.get("", response_model=List[Incident])
def list_incidents():
    """List all active and resolved simulated road incidents."""
    return incidents_store.get_all()


@router.post("", response_model=Incident)
def create_incident(payload: IncidentCreate):
    """Create a new simulated road incident / calamity."""
    return incidents_store.create(payload)


@router.get("/{incident_id}", response_model=Incident)
def get_incident(incident_id: str):
    """Retrieve details for a specific incident."""
    inc = incidents_store.get(incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found.")
    return inc


@router.post("/{incident_id}/resolve", response_model=Incident)
def resolve_incident(incident_id: str):
    """Mark an incident as resolved."""
    inc = incidents_store.resolve(incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found.")
    return inc


@router.post("/evaluate", response_model=IncidentEvaluationResponse)
def evaluate_incident(eval_req: IncidentEvaluationRequest):
    """
    Evaluates whether an incident affects the active emergency route.
    If affected, triggers 7-Agent re-orchestration, recalculates bypass route
    to the same hospital, recalculates signal corridor, and updates the TMC request.
    """
    try:
        return orchestrator.evaluate_incident_and_reroute(eval_req)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Incident evaluation failed: {str(e)}")
