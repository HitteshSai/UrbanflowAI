"""
UrbanFlow AI — Database & In-Memory Store
Manages Hospital Registry, TMC Priority Requests, and Active Incidents
"""
import threading
from datetime import datetime
from typing import Dict, List, Optional
from .models import (
    HospitalInfo, IntersectionInfo, TmcRequest, TmcRequestCreate,
    TmcRouteUpdateRequest, Incident, IncidentCreate
)


HOSPITALS_DB: Dict[str, HospitalInfo] = {
    "cgh": HospitalInfo(
        id="cgh",
        name="Chennai General Hospital (RGGGH)",
        shortName="Chennai General",
        coords=[13.0805, 80.2785],
        distance="5.8 km",
        eta="12 min",
        origEta="16 min",
        timeSaved="4 min",
        icu="Available (4 beds)",
        trauma="Level 1 Trauma Available",
        capacity="68%",
        routeName="Route B — Perambur Arterial Corridor",
        signalsCount=4,
        intersections=[
            IntersectionInfo(name="Jct. 3 — Perambur West", lat=13.1250, lng=80.2520, preemptionTime="45s"),
            IntersectionInfo(name="Jct. 5 — Vysarpadi Main", lat=13.1100, lng=80.2610, preemptionTime="60s"),
            IntersectionInfo(name="Jct. 7 — Central Approach", lat=13.0950, lng=80.2700, preemptionTime="50s"),
            IntersectionInfo(name="Jct. 9 — General Hospital Gate", lat=13.0820, lng=80.2760, preemptionTime="35s"),
        ],
        waypoints=[
            [13.1488, 80.2306],
            [13.1380, 80.2380],
            [13.1250, 80.2520],
            [13.1100, 80.2610],
            [13.0950, 80.2700],
            [13.0805, 80.2785]
        ]
    ),
    "stanley": HospitalInfo(
        id="stanley",
        name="Stanley Government Hospital",
        shortName="Stanley Govt",
        coords=[13.1060, 80.2870],
        distance="4.2 km",
        eta="10 min",
        origEta="14 min",
        timeSaved="4 min",
        icu="Limited (1 bed)",
        trauma="Level 2 Trauma Available",
        capacity="91%",
        routeName="Route S — North Arterial Link",
        signalsCount=3,
        intersections=[
            IntersectionInfo(name="Jct. 11 — Tollgate North", lat=13.1350, lng=80.2500, preemptionTime="40s"),
            IntersectionInfo(name="Jct. 13 — Old Jail Road", lat=13.1200, lng=80.2700, preemptionTime="45s"),
            IntersectionInfo(name="Jct. 15 — Stanley Gate", lat=13.1080, lng=80.2840, preemptionTime="30s"),
        ],
        waypoints=[
            [13.1488, 80.2306],
            [13.1350, 80.2500],
            [13.1200, 80.2700],
            [13.1080, 80.2840],
            [13.1060, 80.2870]
        ]
    ),
    "apollo": HospitalInfo(
        id="apollo",
        name="Apollo Hospital (Greams Road)",
        shortName="Apollo Greams",
        coords=[13.0560, 80.2505],
        distance="7.1 km",
        eta="16 min",
        origEta="21 min",
        timeSaved="5 min",
        icu="Available (8 beds)",
        trauma="Comprehensive Cardiac/Trauma",
        capacity="72%",
        routeName="Route A — Anna Salai Express",
        signalsCount=5,
        intersections=[
            IntersectionInfo(name="Jct. 2 — Kilpauk Jn", lat=13.1100, lng=80.2350, preemptionTime="50s"),
            IntersectionInfo(name="Jct. 4 — Chetpet Bridge", lat=13.0850, lng=80.2400, preemptionTime="55s"),
            IntersectionInfo(name="Jct. 6 — Thousand Lights", lat=13.0650, lng=80.2480, preemptionTime="60s"),
            IntersectionInfo(name="Jct. 8 — Greams Gate", lat=13.0580, lng=80.2500, preemptionTime="40s"),
        ],
        waypoints=[
            [13.1488, 80.2306],
            [13.1100, 80.2350],
            [13.0850, 80.2400],
            [13.0650, 80.2480],
            [13.0560, 80.2505]
        ]
    ),
    "perambur": HospitalInfo(
        id="perambur",
        name="Perambur Community Clinic",
        shortName="Perambur Clinic",
        coords=[13.1120, 80.2460],
        distance="2.1 km",
        eta="5 min",
        origEta="8 min",
        timeSaved="3 min",
        icu="None",
        trauma="None (Basic Outpatient Only)",
        capacity="45%",
        routeName="Route P — Local Feeder",
        signalsCount=1,
        intersections=[
            IntersectionInfo(name="Jct. 1 — Perambur Station Rd", lat=13.1200, lng=80.2400, preemptionTime="30s")
        ],
        waypoints=[
            [13.1488, 80.2306],
            [13.1300, 80.2400],
            [13.1120, 80.2460]
        ]
    )
}

# Alternative bypass corridors when primary routes are blocked by incidents
ALTERNATIVE_CORRIDORS = {
    "cgh_bypass": {
        "route_id": "route_C",
        "routeName": "Route C — Western Arterial Bypass",
        "distance": "6.8 km",
        "eta": "14 min",
        "origEta": "20 min",
        "timeSaved": "6 min",
        "signalsCount": 4,
        "intersections": [
            IntersectionInfo(name="Jct. 3 — Perambur West Bypass", lat=13.1420, lng=80.2150, preemptionTime="45s"),
            IntersectionInfo(name="Jct. 8 — Western Arterial Link", lat=13.1200, lng=80.2220, preemptionTime="50s"),
            IntersectionInfo(name="Jct. 10 — Kilpauk North Gate", lat=13.0980, lng=80.2450, preemptionTime="55s"),
            IntersectionInfo(name="Jct. 11 — Central North Approach", lat=13.0880, lng=80.2650, preemptionTime="40s"),
        ],
        "waypoints": [
            [13.1488, 80.2306],
            [13.1420, 80.2150],
            [13.1200, 80.2220],
            [13.0980, 80.2450],
            [13.0880, 80.2650],
            [13.0805, 80.2785]
        ]
    }
}


class TMCStore:
    def __init__(self):
        self._lock = threading.Lock()
        self._requests: Dict[str, TmcRequest] = {
            "TMC-REQ-1042": TmcRequest(
                id="TMC-REQ-1042",
                vehicleId="AMB-042",
                vehicleType="ALS Ambulance",
                emergencyType="Severe Trauma",
                origin="Madhavaram",
                destination="Chennai General Hospital",
                priorityCode="P1",
                priorityClass="CRITICAL",
                signalsCount=4,
                timeAgo="2 min ago",
                optEta="12 min",
                timeSaved="4 min",
                distance="6.4 km",
                route="Route B",
                severityJustification="Vital risk 94%, polytrauma requires Level 1 Trauma + immediate ICU.",
                safetyProof="Corridor Route B validated (0 active construction blockages).",
                hospitalMatch="Chennai General Hospital (Trauma + ICU confirmed available).",
                intersections=["Jct. 3 — Perambur West", "Jct. 5 — Vysarpadi Main", "Jct. 7 — Central Approach", "Jct. 9 — General Hospital Gate"],
                status="PENDING",
                coordinates=HOSPITALS_DB["cgh"].model_dump()
            ),
            "TMC-REQ-1019": TmcRequest(
                id="TMC-REQ-1019",
                vehicleId="FIRE-119",
                vehicleType="Fire Truck",
                emergencyType="Industrial Fire",
                origin="Perambur",
                destination="Stanley Government Hospital",
                priorityCode="P2",
                priorityClass="HIGH",
                signalsCount=3,
                timeAgo="5 min ago",
                optEta="10 min",
                timeSaved="4 min",
                distance="4.2 km",
                route="Route S",
                severityJustification="Chemical burn risk. Stanley Burn Unit on standby.",
                safetyProof="Industrial bypass clear of civilian bottlenecks.",
                hospitalMatch="Stanley Hospital Burn Care Center.",
                intersections=["Jct. 11 — Tollgate North", "Jct. 13 — Old Jail Road", "Jct. 15 — Stanley Gate"],
                status="APPROVED",
                coordinates=HOSPITALS_DB["stanley"].model_dump()
            ),
            "TMC-REQ-1055": TmcRequest(
                id="TMC-REQ-1055",
                vehicleId="AMB-055",
                vehicleType="ALS Ambulance",
                emergencyType="Cardiac Emergency",
                origin="Anna Nagar",
                destination="Apollo Hospital (Greams Road)",
                priorityCode="P1",
                priorityClass="CRITICAL",
                signalsCount=5,
                timeAgo="8 min ago",
                optEta="16 min",
                timeSaved="5 min",
                distance="7.1 km",
                route="Route A",
                severityJustification="Active CPR in transit. Immediate Cath Lab availability required.",
                safetyProof="Arterial link pre-cleared by traffic police.",
                hospitalMatch="Apollo Comprehensive Cardiac Care.",
                intersections=["Jct. 2 — Kilpauk Jn", "Jct. 4 — Chetpet Bridge", "Jct. 6 — Thousand Lights", "Jct. 8 — Greams Gate"],
                status="UNDER_REVIEW",
                coordinates=HOSPITALS_DB["apollo"].model_dump()
            )
        }

    def get_all(self) -> List[TmcRequest]:
        with self._lock:
            return list(self._requests.values())

    def get(self, request_id: str) -> Optional[TmcRequest]:
        with self._lock:
            return self._requests.get(request_id)

    def create_or_update(self, payload: TmcRequestCreate) -> TmcRequest:
        with self._lock:
            req_id = payload.id
            if not req_id:
                for existing_id, existing_req in self._requests.items():
                    if existing_req.vehicleId == payload.vehicleId:
                        req_id = existing_id
                        break
            if not req_id:
                req_id = f"TMC-REQ-{len(self._requests) + 1001}"

            req = TmcRequest(
                id=req_id,
                vehicleId=payload.vehicleId,
                vehicleType=payload.vehicleType,
                emergencyType=payload.emergencyType,
                origin=payload.origin,
                destination=payload.destination,
                priorityCode=payload.priorityCode,
                priorityClass=payload.priorityClass,
                signalsCount=payload.signalsCount,
                timeAgo="Just now",
                optEta=payload.optEta,
                timeSaved=payload.timeSaved,
                distance=payload.distance,
                route=payload.route,
                severityJustification=payload.severityJustification,
                safetyProof=payload.safetyProof,
                hospitalMatch=payload.hospitalMatch,
                intersections=payload.intersections,
                status="PENDING",
                coordinates=payload.coordinates
            )
            self._requests[req_id] = req
            return req

    def approve(self, request_id: str, reason: Optional[str] = None) -> Optional[TmcRequest]:
        with self._lock:
            if request_id in self._requests:
                req = self._requests[request_id]
                req.status = "APPROVED"
                req.decisionReason = reason or "Corridor authorized by TMC operator with green-wave signal priority."
                req.decisionTimestamp = datetime.utcnow().isoformat()
                return req
            return None

    def modify(self, request_id: str, reason: Optional[str] = None, modified_timing: Optional[dict] = None) -> Optional[TmcRequest]:
        with self._lock:
            if request_id in self._requests:
                req = self._requests[request_id]
                req.status = "MODIFIED"
                req.decisionReason = reason or "Signal pre-emption timings adjusted for peak traffic balance."
                req.decisionTimestamp = datetime.utcnow().isoformat()
                return req
            return None

    def reject(self, request_id: str, reason: Optional[str] = None) -> Optional[TmcRequest]:
        with self._lock:
            if request_id in self._requests:
                req = self._requests[request_id]
                req.status = "REJECTED"
                req.decisionReason = reason or "Manual traffic control override in effect. Request denied."
                req.decisionTimestamp = datetime.utcnow().isoformat()
                return req
            return None

    def update_route(self, request_id: str, update: TmcRouteUpdateRequest) -> Optional[TmcRequest]:
        with self._lock:
            if request_id in self._requests:
                req = self._requests[request_id]
                req.previousRoute = update.previous_route
                req.route = update.new_route
                req.optEta = update.new_eta
                req.timeSaved = update.time_saved or req.timeSaved
                req.distance = update.distance or req.distance
                req.signalsCount = update.signalsCount
                req.intersections = update.intersections
                req.activeIncidentId = update.incident_id
                req.status = "ROUTE_CHANGED"
                req.safetyProof = f"Corridor updated to {update.new_route} due to {update.reason}."
                req.decisionReason = f"Corridor rerouted to {update.new_route} ({update.reason})."
                req.decisionTimestamp = datetime.utcnow().isoformat()
                return req
            return None


class IncidentsStore:
    def __init__(self):
        self._lock = threading.Lock()
        self._incidents: Dict[str, Incident] = {}

    def create(self, payload: IncidentCreate) -> Incident:
        with self._lock:
            inc_id = payload.incident_id or f"INC-{len(self._incidents) + 101}"
            inc = Incident(
                incident_id=inc_id,
                type=payload.type,
                severity=payload.severity,
                road_id=payload.road_id,
                location=payload.location,
                description=payload.description,
                status="ACTIVE",
                created_at=datetime.utcnow().isoformat()
            )
            self._incidents[inc_id] = inc
            return inc

    def get_all(self) -> List[Incident]:
        with self._lock:
            return list(self._incidents.values())

    def get(self, incident_id: str) -> Optional[Incident]:
        with self._lock:
            return self._incidents.get(incident_id)

    def resolve(self, incident_id: str) -> Optional[Incident]:
        with self._lock:
            if incident_id in self._incidents:
                inc = self._incidents[incident_id]
                inc.status = "RESOLVED"
                return inc
            return None


tmc_store = TMCStore()
incidents_store = IncidentsStore()
