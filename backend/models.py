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
    status: str = "PENDING"  # PENDING, APPROVED, MODIFIED, REJECTED, ROUTE_CHANGED
    coordinates: Optional[Dict[str, Any]] = None
    decisionReason: Optional[str] = None
    decisionTimestamp: Optional[str] = None
    activeIncidentId: Optional[str] = None
    previousRoute: Optional[str] = None


class TmcDecisionPayload(BaseModel):
    reason: Optional[str] = None
    modifiedTiming: Optional[Dict[str, Any]] = None


class TmcRouteUpdateRequest(BaseModel):
    incident_id: str
    previous_route: str
    new_route: str
    new_eta_minutes: int
    new_eta: str
    time_saved: Optional[str] = "5 min"
    distance: Optional[str] = "6.8 km"
    reason: str
    intersections: List[str]
    signalsCount: int
    waypoints: Optional[List[List[float]]] = None


class IncidentCreate(BaseModel):
    incident_id: Optional[str] = None
    type: str = Field(default="MAJOR_ACCIDENT", description="MAJOR_ACCIDENT, ROAD_BLOCKAGE, FLOOD, FIRE, STRUCTURAL_COLLAPSE, HAZMAT, SEVERE_CONGESTION")
    severity: str = Field(default="CRITICAL", description="CRITICAL, HIGH, MODERATE")
    road_id: str = Field(default="road_B", description="road_B, road_S, road_A, road_P, anna_salai")
    location: Dict[str, float] = Field(default_factory=lambda: {"lat": 13.1100, "lng": 80.2610})
    description: str = Field(default="Major accident blocking emergency corridor")
    status: str = Field(default="ACTIVE", description="ACTIVE, RESOLVED")
    created_at: Optional[str] = None


class Incident(BaseModel):
    incident_id: str
    type: str
    severity: str
    road_id: str
    location: Dict[str, float]
    description: str
    status: str
    created_at: str


class IncidentEvaluationRequest(BaseModel):
    incident: IncidentCreate
    current_request_id: Optional[str] = "TMC-REQ-1042"
    current_route_id: Optional[str] = "road_B"
    destination_hospital_id: Optional[str] = "cgh"
    vehicle_id: Optional[str] = "AMB-042"


class IncidentEvaluationResponse(BaseModel):
    incident: Incident
    affects_active_route: bool
    reason: str
    rerouted: bool = False
    previous_route: Optional[str] = None
    new_route: Optional[str] = None
    new_route_name: Optional[str] = None
    new_eta_minutes: Optional[int] = None
    new_eta: Optional[str] = None
    time_saved: Optional[str] = None
    distance: Optional[str] = None
    destination_hospital: Optional[HospitalInfo] = None
    agent_steps: Optional[List[AgentStepResult]] = None
    hazards: Optional[List[Dict[str, Any]]] = None
    new_intersections: Optional[List[IntersectionInfo]] = None
    new_waypoints: Optional[List[List[float]]] = None
    old_waypoints: Optional[List[List[float]]] = None
    tmc_request_id: Optional[str] = None
