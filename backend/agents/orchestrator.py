"""
UrbanFlow AI — 7-Agent Master Orchestrator
Coordinates sequential execution of Severity, Traffic, Prediction, Hospital, Route, Safety, and Signal agents.
"""
import random
from typing import List
from ..models import EmergencyRequest, EmergencyAnalysisResponse, AgentStepResult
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

        req_id = f"TMC-REQ-{random.randint(1000, 9999)}"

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


orchestrator = EmergencyOrchestrator()
