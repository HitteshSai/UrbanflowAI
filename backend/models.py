"""
UrbanFlow AI — Pydantic Data Models & Schemas
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class EmergencyRequest(BaseModel):
    vehicleId: str = Field(default="AMB-042", description="Emergency vehicle identifier")
    vehicleType: str = Field(default="Advanced Life Support Ambulance", description="Vehicle classification")
    emergencyType: str = Field(default="Severe Trauma", description="Emergency category / incident type")
    origin: str = Field(default="Madhavaram", description="Incident / pickup location")
    patientCondition: str = Field(default="Critical trauma / unconscious", description="Clinical details or incident notes")
    patientCount: int = Field(default=1, description="Number of patients affected")
    hospitalMode: str = Field(default="AUTO", description="AUTO or MANUAL")
    selectedHospitalKey: Optional[str] = Field(default="cgh", description="Hospital key if MANUAL")


class AgentStepResult(BaseModel):
    id: str
    agent: str
    name: str
    status: str = "COMPLETE"
    statusText: str = "✓ COMPLETE"
    resultText: str
    log: str
    data: Optional[Dict[str, Any]] = None


class IntersectionInfo(BaseModel):
    name: str
    lat: float
    lng: float
    preemptionTime: Optional[str] = "45s"
    status: Optional[str] = "PRE-EMPTION READY"


class HospitalInfo(BaseModel):
    id: str
    name: str
    shortName: str
    coords: List[float]
    distance: str
    eta: str
    origEta: str
    timeSaved: str
    icu: str
    trauma: str
    capacity: str
    routeName: str
    signalsCount: int
    intersections: List[IntersectionInfo]
    waypoints: List[List[float]]


class EmergencyAnalysisResponse(BaseModel):
    requestId: str
    vehicleId: str
    vehicleType: str
    emergencyType: str
    origin: str
    hospitalMode: str
    severityScore: int
    priorityCode: str
    priorityClass: str
    vitalRisk: str
    publicRisk: str
    destinationHospital: HospitalInfo
    agentSteps: List[AgentStepResult]
    optimizedRoute: Dict[str, Any]
    intersections: List[IntersectionInfo]
    signalsCount: int
    timeSaved: str
    optEta: str


class TmcRequestCreate(BaseModel):
    id: Optional[str] = None
    vehicleId: str
    vehicleType: str
    emergencyType: str
    origin: str
    destination: str
    priorityCode: str
    priorityClass: str
    signalsCount: int
    timeAgo: Optional[str] = "Just now"
    optEta: str
    timeSaved: str
    distance: str
    route: str
    severityJustification: str
    safetyProof: str
    hospitalMatch: str
    intersections: List[str]
    coordinates: Optional[Dict[str, Any]] = None


class TmcRequest(BaseModel):
    id: str
    vehicleId: str
    vehicleType: str
    emergencyType: str
    origin: str
    destination: str
    priorityCode: str
    priorityClass: str
    signalsCount: int
    timeAgo: str
    optEta: str
    timeSaved: str
    distance: str
    route: str
    severityJustification: str
    safetyProof: str
    hospitalMatch: str
    intersections: List[str]
    status: str = "PENDING"  # PENDING, APPROVED, MODIFIED, REJECTED
    coordinates: Optional[Dict[str, Any]] = None
    decisionReason: Optional[str] = None
    decisionTimestamp: Optional[str] = None


class TmcDecisionPayload(BaseModel):
    reason: Optional[str] = None
    modifiedTiming: Optional[Dict[str, Any]] = None
