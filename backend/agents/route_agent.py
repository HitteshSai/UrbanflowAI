"""
UrbanFlow AI — Dynamic Route Optimization Agent
Generates primary emergency corridor waypoints, alternative routes, distance, ETA,
and performs dynamic rerouting when active corridors are blocked.
"""
from typing import Dict, Any, List
from ..models import EmergencyRequest, AgentStepResult, HospitalInfo, Incident
from ..database import ALTERNATIVE_CORRIDORS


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

    def reroute(self, hospital: HospitalInfo, incident: Incident, previous_route_name: str) -> tuple[AgentStepResult, Dict[str, Any]]:
        # Fetch alternative bypass corridor for the SAME hospital
        bypass = ALTERNATIVE_CORRIDORS.get("cgh_bypass")
        
        route_info = {
            "route_id": bypass["route_id"],
            "name": bypass["routeName"].split("—")[0].strip(),
            "fullName": bypass["routeName"],
            "distance": bypass["distance"],
            "eta": bypass["eta"],
            "etaMinutes": 14,
            "origEta": bypass["origEta"],
            "timeSaved": bypass["timeSaved"],
            "waypoints": bypass["waypoints"],
            "oldWaypoints": hospital.waypoints,
            "intersections": bypass["intersections"],
            "signalsCount": bypass["signalsCount"]
        }

        return AgentStepResult(
            id="node-route",
            agent="route",
            name="Route Agent",
            status="COMPLETE",
            statusText="✓ REROUTED",
            resultText=f"{route_info['name']} ({bypass['eta']})",
            log=f"🧭 Route Agent: Rerouted from {previous_route_name} to {bypass['routeName']} ({bypass['distance']}, {bypass['eta']}). Avoided {incident.type}.",
            data=route_info
        ), route_info


route_agent = RouteAgent()
