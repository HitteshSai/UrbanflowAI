"""
UrbanFlow AI — Emergency Workflow Router
"""
from fastapi import APIRouter, HTTPException
from ..models import EmergencyRequest, EmergencyAnalysisResponse
from ..agents.orchestrator import orchestrator


router = APIRouter(prefix="/api/emergency", tags=["Emergency Analysis"])


@router.post("/analyze", response_model=EmergencyAnalysisResponse)
def analyze_emergency(request: EmergencyRequest):
    try:
        return orchestrator.orchestrate(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI orchestration failed: {str(e)}")


@router.post("/request", response_model=EmergencyAnalysisResponse)
def request_emergency(request: EmergencyRequest):
    """Alias for /analyze to support standard naming conventions."""
    return analyze_emergency(request)
