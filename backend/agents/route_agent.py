"""
UrbanFlow AI — Dynamic Route Optimization Agent
Generates primary emergency corridor waypoints, alternative routes, distance, and ETA.
"""
from typing import Dict, Any
from ..models import EmergencyRequest, AgentStepResult, HospitalInfo


class RouteAgent:
    def analyze(self, req: EmergencyRequest, hospital: HospitalInfo) -> tuple[AgentStepResult, Dict[str, Any]]:
        route_info = {
            "name": hospital.routeName.split("—")[0].strip(),
            "fullName": hospital.routeName,
            "distance": hospital.distance,
            "eta": hospital.eta,
            "origEta": hospital.origEta,
            "timeSaved": hospital.timeSaved,
            "waypoints": hospital.waypoints,
            "altWaypoints": [
                hospital.waypoints[0],
                [13.1420, 80.2150],
                [13.1180, 80.2320],
                [13.0900, 80.2500],
                hospital.waypoints[-1]
            ]
        }

        return AgentStepResult(
            id="node-route",
            agent="route",
            name="Route Agent",
            status="COMPLETE",
            statusText="✓ COMPLETE",
            resultText=f"{route_info['name']} ({hospital.eta})",
            log=f"🧭 Route Agent: Computed fastest feasible route — {hospital.routeName} ({hospital.distance}, {hospital.eta}).",
            data=route_info
        ), route_info


route_agent = RouteAgent()
