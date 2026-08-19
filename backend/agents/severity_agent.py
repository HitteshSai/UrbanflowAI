"""
UrbanFlow AI — Severity Assessment Agent
Evaluates emergency type, patient trauma, consciousness, and incident scale.
"""
from typing import Dict, Any
from ..models import EmergencyRequest, AgentStepResult


class SeverityAgent:
    def analyze(self, req: EmergencyRequest) -> AgentStepResult:
        text = f"{req.emergencyType} {req.patientCondition}".lower()
        score = 70

        # Clinical / Trauma heuristics
        if any(w in text for w in ["trauma", "unconscious", "hemorrhage", "critical", "pelvic", "cardiac", "arrest", "stroke", "mass casualty"]):
            score = 92
        elif any(w in text for w in ["fire", "hazmat", "respiratory", "burn", "collapse"]):
            score = 84
        elif any(w in text for w in ["fracture", "accident", "bleeding"]):
            score = 76
        else:
            score = 65

        # Multi-patient escalation
        if req.patientCount > 2:
            score = min(score + 6, 99)

        if score >= 85:
            code = "P1"
            p_class = "CRITICAL"
            vital_risk = "High (94%)"
        elif score >= 70:
            code = "P2"
            p_class = "HIGH"
            vital_risk = "Moderate (65%)"
        else:
            code = "P3"
            p_class = "MODERATE"
            vital_risk = "Low (28%)"

        public_risk = "High" if any(w in text for w in ["fire", "hazmat", "mass casualty", "collapse"]) else "Moderate"
        reasoning = f"Vital risk {vital_risk}. Patient severity score {score}/100 requiring immediate {p_class} corridor prioritization."

        return AgentStepResult(
            id="node-severity",
            agent="severity",
            name="Severity Agent",
            status="COMPLETE",
            statusText="✓ COMPLETE",
            resultText=f"{score}/100 • {code} {p_class}",
            log=f"🧠 Severity Agent: Assessed vital risk ({vital_risk}). Score: {score}/100 • Priority: {code} {p_class}.",
            data={
                "score": score,
                "priorityCode": code,
                "priorityClass": p_class,
                "vitalRisk": vital_risk,
                "publicRisk": public_risk,
                "reasoning": reasoning
            }
        )


severity_agent = SeverityAgent()
