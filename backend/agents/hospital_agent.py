"""
UrbanFlow AI — Hospital Capability & Matching Agent
Evaluates patient medical requirements against hospital ICU, trauma, and burn capacities.
Supports both AUTO AI Recommendation and MANUAL Operator Selection modes.
"""
from ..models import EmergencyRequest, AgentStepResult, HospitalInfo
from ..database import HOSPITALS_DB


class HospitalAgent:
    def determine_best_hospital(self, req: EmergencyRequest) -> str:
        text = f"{req.emergencyType} {req.patientCondition}".lower()
        if "cardiac" in text or "stroke" in text:
            return "apollo"
        elif "fire" in text or "burn" in text or "industrial" in text:
            return "stanley"
        return "cgh"  # Default Level 1 Trauma Center

    def analyze(self, req: EmergencyRequest) -> tuple[AgentStepResult, HospitalInfo]:
        if req.hospitalMode == "MANUAL" and req.selectedHospitalKey in HOSPITALS_DB:
            hosp_key = req.selectedHospitalKey
            selection_type = "Operator Selected"
        else:
            hosp_key = self.determine_best_hospital(req)
            selection_type = "AI Recommended"

        hospital = HOSPITALS_DB.get(hosp_key, HOSPITALS_DB["cgh"])
        short_name = hospital.shortName

        return AgentStepResult(
            id="node-hospital",
            agent="hospital",
            name="Hospital Agent",
            status="COMPLETE",
            statusText="✓ COMPLETE",
            resultText=f"{short_name} ({'AI Match' if selection_type == 'AI Recommended' else 'Manual'})",
            log=f"🏥 Hospital Agent: Locked {hospital.name} ({selection_type}: {hospital.trauma}, {hospital.icu}).",
            data={
                "hospitalId": hospital.id,
                "hospitalName": hospital.name,
                "shortName": hospital.shortName,
                "selectionType": selection_type,
                "icu": hospital.icu,
                "trauma": hospital.trauma,
                "capacity": hospital.capacity,
                "reasoning": f"{hospital.name} locked based on {selection_type}. ICU: {hospital.icu}, Trauma: {hospital.trauma}."
            }
        ), hospital


hospital_agent = HospitalAgent()
