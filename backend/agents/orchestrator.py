"""
UrbanFlow AI — 7-Agent Master Orchestrator
Coordinates sequential execution of Severity, Traffic, Prediction, Hospital, Route, Safety, and Signal agents.
Handles initial emergency intake analysis as well as dynamic incident-triggered re-orchestration.
"""
import random
from typing import List
from ..models import (
    EmergencyRequest, EmergencyAnalysisResponse, AgentStepResult,
    Incident, IncidentEvaluationRequest, IncidentEvaluationResponse,
    TmcRouteUpdateRequest
)
from ..database import HOSPITALS_DB, tmc_store, incidents_store
from .severity_agent import severity_agent
from .traffic_agent import traffic_agent
from .prediction_agent import prediction_agent
from .hospital_agent import hospital_agent
from .route_agent import route_agent
from .safety_agent import safety_agent
from .signal_agent import signal_agent


class EmergencyOrchestrator:
    def orchestrate(self, req: EmergencyRequest) -> EmergencyAnalysisResponse:
        steps: List[AgentStepResult] = []

        # 1. Severity Agent
        step_sev = severity_agent.analyze(req)
        steps.append(step_sev)

        # 2. Traffic Agent
        step_traf = traffic_agent.analyze(req)
        steps.append(step_traf)

        # 3. Prediction Agent
        step_pred = prediction_agent.analyze(req)
        steps.append(step_pred)

        # 4. Hospital Agent
        step_hosp, hospital = hospital_agent.analyze(req)
        steps.append(step_hosp)

        # 5. Route Agent
        step_route, route_info = route_agent.analyze(req, hospital)
        steps.append(step_route)

        # 6. Safety Agent
        step_safe = safety_agent.analyze(req, hospital)
        steps.append(step_safe)

        # 7. Signal Agent
        step_sig, intersections = signal_agent.analyze(req, hospital)
        steps.append(step_sig)

        req_id = "TMC-REQ-1042" if req.vehicleId == "AMB-042" else f"TMC-REQ-{random.randint(1000, 9999)}"

        return EmergencyAnalysisResponse(
            requestId=req_id,
            vehicleId=req.vehicleId,
            vehicleType=req.vehicleType,
            emergencyType=req.emergencyType,
            origin=req.origin,
            hospitalMode=req.hospitalMode,
            severityScore=step_sev.data["score"],
            priorityCode=step_sev.data["priorityCode"],
            priorityClass=step_sev.data["priorityClass"],
            vitalRisk=step_sev.data["vitalRisk"],
            publicRisk=step_sev.data["publicRisk"],
            destinationHospital=hospital,
            agentSteps=steps,
            optimizedRoute=route_info,
            intersections=intersections,
            signalsCount=hospital.signalsCount,
            timeSaved=hospital.timeSaved,
            optEta=hospital.eta
        )

    def evaluate_incident_and_reroute(self, eval_req: IncidentEvaluationRequest) -> IncidentEvaluationResponse:
        # 1. Save or fetch incident
        incident = incidents_store.create(eval_req.incident)
        
        # 2. Check if incident affects the active emergency route
        current_route_id = eval_req.current_route_id or "road_B"
        hosp_key = eval_req.destination_hospital_id or "cgh"
        hospital = HOSPITALS_DB.get(hosp_key, HOSPITALS_DB["cgh"])
        previous_route_name = hospital.routeName.split("—")[0].strip()

        # Check corridor match
        # road_B / Route B matches incidents on road_B or perambur
        affects_route = (
            incident.road_id.lower() in ["road_b", "route_b", "perambur"] or
            "route b" in incident.description.lower() or
            "perambur" in incident.description.lower()
        )

        if not affects_route:
            return IncidentEvaluationResponse(
                incident=incident,
                affects_active_route=False,
                reason=f"Incident {incident.incident_id} ({incident.type.replace('_', ' ')}) is located on {incident.road_id} (outside active corridor). Current route {previous_route_name} remains clear and valid.",
                rerouted=False,
                previous_route=previous_route_name,
                destination_hospital=hospital
            )

        # 3. Dynamic 7-Agent Re-Orchestration
        steps: List[AgentStepResult] = []

        # Step 1: Traffic Agent Re-evaluation
        step_traf = traffic_agent.evaluate_incident(incident, previous_route_name)
        steps.append(step_traf)

        # Step 2: Prediction Agent Re-evaluation
        step_pred = prediction_agent.evaluate_incident(incident, previous_route_name)
        steps.append(step_pred)

        # Step 3: Safety Agent Invalidates Old Route
        step_safe_old, is_valid, hazards = safety_agent.evaluate_incident(incident, previous_route_name)
        steps.append(step_safe_old)

        # Step 4: Hospital Agent (Destination MUST NOT change)
        step_hosp = AgentStepResult(
            id="node-hospital",
            agent="hospital",
            name="Hospital Agent",
            status="COMPLETE",
            statusText="✓ DESTINATION UNCHANGED",
            resultText=f"{hospital.shortName} (Locked)",
            log=f"🏥 Hospital Agent: Destination locked at {hospital.name}. Seeking alternative corridor to same facility.",
            data={
                "hospitalId": hospital.id,
                "hospitalName": hospital.name,
                "unchanged": True,
                "reasoning": f"Emergency destination remains {hospital.name}."
            }
        )
        steps.append(step_hosp)

        # Step 5: Route Optimization Agent (Calculates Route C bypass to same hospital)
        step_route, new_route_info = route_agent.reroute(hospital, incident, previous_route_name)
        steps.append(step_route)

        # Step 6: Signal Agent (Calculates new intersections for Route C)
        step_sig, new_intersections = signal_agent.recalculate_signals(
            new_route_info["intersections"],
            new_route_info["name"]
        )
        steps.append(step_sig)

        # 4. Synchronize TMC Request
        req_id = eval_req.current_request_id or "TMC-REQ-1042"
        tmc_update = TmcRouteUpdateRequest(
            incident_id=incident.incident_id,
            previous_route=previous_route_name,
            new_route=new_route_info["name"],
            new_eta_minutes=new_route_info["etaMinutes"],
            new_eta=new_route_info["eta"],
            time_saved=new_route_info["timeSaved"],
            distance=new_route_info["distance"],
            reason=f"{incident.type.replace('_', ' ')} blocked {previous_route_name}",
            intersections=[i.name for i in new_intersections],
            signalsCount=new_route_info["signalsCount"],
            waypoints=new_route_info["waypoints"]
        )
        tmc_store.update_route(req_id, tmc_update)

        return IncidentEvaluationResponse(
            incident=incident,
            affects_active_route=True,
            reason=f"Previous corridor {previous_route_name} blocked by {incident.description}. Automatically rerouted to {new_route_info['name']}.",
            rerouted=True,
            previous_route=previous_route_name,
            new_route=new_route_info["route_id"],
            new_route_name=new_route_info["name"],
            new_eta_minutes=new_route_info["etaMinutes"],
            new_eta=new_route_info["eta"],
            time_saved=new_route_info["timeSaved"],
            distance=new_route_info["distance"],
            destination_hospital=hospital,
            agent_steps=steps,
            hazards=hazards,
            new_intersections=new_intersections,
            new_waypoints=new_route_info["waypoints"],
            old_waypoints=new_route_info["oldWaypoints"],
            tmc_request_id=req_id
        )


orchestrator = EmergencyOrchestrator()
