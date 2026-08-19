"""
UrbanFlow AI — FastAPI Application Entrypoint
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import emergency, hospitals, tmc, incidents


app = FastAPI(
    title="UrbanFlow AI — Emergency Traffic & Response Control Engine",
    description="Backend API powering AI emergency orchestration, hospital matching, route validation, incident detection, and TMC Green Wave signal pre-emption.",
    version="1.0.0"
)

# Configure CORS for local development on ports 8000, 3000, 5173, etc.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(emergency.router)
app.include_router(hospitals.router)
app.include_router(tmc.router)
app.include_router(incidents.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "service": "UrbanFlow AI Engine",
        "version": "1.0.0",
        "agents": ["severity", "traffic", "prediction", "hospital", "route", "safety", "signal", "incident_reroute"]
    }
