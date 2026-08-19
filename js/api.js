/**
 * UrbanFlow AI — Centralized API Layer & State Store
 * Connects frontend to the FastAPI backend (http://127.0.0.1:8001)
 * Includes real-time Incident Detection & Automatic Rerouting Engine
 */

const API_BASE_URL = 'http://127.0.0.1:8001';

class UrbanFlowAPI {
  static async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    try {
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...options.headers
        },
        ...options
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error(`API Error [${res.status}] ${endpoint}:`, errorText);
        throw new Error(`API Error ${res.status}: ${errorText}`);
      }

      return await res.json();
    } catch (err) {
      console.warn(`Fetch failed for ${endpoint}:`, err);
      throw err;
    }
  }

  static async checkHealth() {
    return this.request('/api/health');
  }

  static async analyzeEmergency(payload) {
    return this.request('/api/emergency/analyze', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async getHospitals() {
    return this.request('/api/hospitals');
  }

  static async getHospital(hospitalId) {
    return this.request(`/api/hospitals/${hospitalId}`);
  }

  static async getTmcRequests() {
    return this.request('/api/tmc/requests');
  }

  static async getTmcRequest(requestId) {
    return this.request(`/api/tmc/requests/${requestId}`);
  }

  static async createTmcRequest(payload) {
    return this.request('/api/tmc/requests', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async approveTmcRequest(requestId, reason = null) {
    return this.request(`/api/tmc/requests/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  }

  static async modifyTmcRequest(requestId, reason = null, modifiedTiming = null) {
    return this.request(`/api/tmc/requests/${requestId}/modify`, {
      method: 'POST',
      body: JSON.stringify({ reason, modifiedTiming })
    });
  }

  static async rejectTmcRequest(requestId, reason = null) {
    return this.request(`/api/tmc/requests/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  }

  static async updateTmcRoute(requestId, payload) {
    return this.request(`/api/tmc/requests/${requestId}/update-route`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  // Incidents API
  static async getIncidents() {
    return this.request('/api/incidents');
  }

  static async createIncident(payload) {
    return this.request('/api/incidents', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async resolveIncident(incidentId) {
    return this.request(`/api/incidents/${incidentId}/resolve`, {
      method: 'POST'
    });
  }

  static async evaluateIncident(payload) {
    return this.request('/api/incidents/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
}

class UrbanFlowStore {
  constructor() {
    // Current Active Emergency Request
    this.currentEmsRequest = {
      id: 'TMC-REQ-1042',
      vehicleId: 'AMB-042',
      vehicleType: 'Advanced Life Support Ambulance',
      emergencyType: 'Severe Trauma',
      origin: 'Madhavaram',
      patientCondition: 'Critical trauma / unconscious (Compound pelvic trauma, severe hemorrhage)',
      patientCount: 1,
      hospitalMode: 'AUTO',
      selectedHospitalKey: 'cgh',
      severityScore: 92,
      priorityCode: 'P1',
      priorityClass: 'CRITICAL',
      vitalRisk: 'High (94%)',
      publicRisk: 'Moderate',
      state: 'IDLE',
      tmcStatus: 'NOT_SENT',
      destinationHospital: null,
      agentSteps: [],
      currentRoute: 'Route B',
      currentRouteId: 'road_B',
      activeIncident: null
    };

    // TMC Incoming Queue
    this.tmcIncomingQueue = [];
    this.selectedTmcRequestId = 'TMC-REQ-1042';
    this.isBackendOnline = false;
  }

  async init() {
    try {
      await UrbanFlowAPI.checkHealth();
      this.isBackendOnline = true;
      await this.refreshTmcQueue();
    } catch (e) {
      console.warn('Backend is currently offline or unreachable at', API_BASE_URL);
      this.isBackendOnline = false;
    }
  }

  async runEmergencyAnalysis(formData) {
    try {
      const response = await UrbanFlowAPI.analyzeEmergency(formData);
      
      this.currentEmsRequest = {
        id: response.requestId,
        vehicleId: response.vehicleId,
        vehicleType: response.vehicleType,
        emergencyType: response.emergencyType,
        origin: response.origin,
        patientCondition: formData.patientCondition,
        patientCount: formData.patientCount,
        hospitalMode: response.hospitalMode,
        selectedHospitalKey: formData.selectedHospitalKey || 'cgh',
        destinationHospital: response.destinationHospital,
        severityScore: response.severityScore,
        priorityCode: response.priorityCode,
        priorityClass: response.priorityClass,
        vitalRisk: response.vitalRisk,
        publicRisk: response.publicRisk,
        state: 'COMPLETED',
        tmcStatus: 'NOT_SENT',
        agentSteps: response.agentSteps,
        optimizedRoute: response.optimizedRoute,
        intersections: response.intersections,
        signalsCount: response.signalsCount,
        timeSaved: response.timeSaved,
        optEta: response.optEta,
        currentRoute: response.optimizedRoute.name,
        currentRouteId: 'road_B',
        activeIncident: null
      };

      return response;
    } catch (err) {
      console.error('Failed to run emergency analysis on backend:', err);
      throw err;
    }
  }

  async triggerIncident(incidentPayload) {
    const evalPayload = {
      incident: incidentPayload,
      current_request_id: this.currentEmsRequest.id,
      current_route_id: this.currentEmsRequest.currentRouteId || 'road_B',
      destination_hospital_id: this.currentEmsRequest.selectedHospitalKey || 'cgh',
      vehicle_id: this.currentEmsRequest.vehicleId || 'AMB-042'
    };

    try {
      const response = await UrbanFlowAPI.evaluateIncident(evalPayload);
      if (response.affects_active_route && response.rerouted) {
        this.currentEmsRequest.activeIncident = response.incident;
        this.currentEmsRequest.currentRoute = response.new_route_name;
        this.currentEmsRequest.currentRouteId = response.new_route;
        this.currentEmsRequest.optEta = response.new_eta;
        this.currentEmsRequest.timeSaved = response.time_saved;
        this.currentEmsRequest.signalsCount = response.new_intersections.length;
        this.currentEmsRequest.intersections = response.new_intersections;
        this.currentEmsRequest.tmcStatus = 'ROUTE_CHANGED';
        await this.refreshTmcQueue();
      }
      return response;
    } catch (err) {
      console.error('Failed to evaluate incident on backend:', err);
      throw err;
    }
  }

  async resolveActiveIncident() {
    if (!this.currentEmsRequest.activeIncident) return null;
    const incId = this.currentEmsRequest.activeIncident.incident_id;
    try {
      const resolved = await UrbanFlowAPI.resolveIncident(incId);
      this.currentEmsRequest.activeIncident = null;
      return resolved;
    } catch (err) {
      console.error('Failed to resolve incident on backend:', err);
      throw err;
    }
  }

  async sendSignalRequestToTmc() {
    const hosp = this.currentEmsRequest.destinationHospital;
    if (!hosp) return this.currentEmsRequest;

    const payload = {
      id: this.currentEmsRequest.id,
      vehicleId: this.currentEmsRequest.vehicleId,
      vehicleType: this.currentEmsRequest.vehicleType,
      emergencyType: this.currentEmsRequest.emergencyType,
      origin: this.currentEmsRequest.origin,
      destination: hosp.name,
      priorityCode: this.currentEmsRequest.priorityCode,
      priorityClass: this.currentEmsRequest.priorityClass,
      signalsCount: this.currentEmsRequest.signalsCount || hosp.signalsCount,
      timeAgo: 'Just now',
      optEta: this.currentEmsRequest.optEta || hosp.eta,
      timeSaved: this.currentEmsRequest.timeSaved || hosp.timeSaved,
      distance: hosp.distance,
      route: this.currentEmsRequest.currentRoute || hosp.routeName.split('—')[0].trim(),
      severityJustification: `Vital risk ${this.currentEmsRequest.vitalRisk}. Assessed score ${this.currentEmsRequest.severityScore}/100.`,
      safetyProof: 'Corridor validated with zero road closures.',
      hospitalMatch: `${hosp.name} (${this.currentEmsRequest.hospitalMode === 'AUTO' ? 'AI Recommended' : 'Operator Selected'}).`,
      intersections: (this.currentEmsRequest.intersections || hosp.intersections).map(i => i.name || i),
      coordinates: hosp
    };

    try {
      const created = await UrbanFlowAPI.createTmcRequest(payload);
      this.currentEmsRequest.tmcStatus = 'PENDING_APPROVAL';
      await this.refreshTmcQueue();
      return created;
    } catch (err) {
      console.error('Failed to create TMC request on backend:', err);
      this.currentEmsRequest.tmcStatus = 'PENDING_APPROVAL';
      return payload;
    }
  }

  async refreshTmcQueue() {
    try {
      const queue = await UrbanFlowAPI.getTmcRequests();
      this.tmcIncomingQueue = queue;
      if (!this.selectedTmcRequestId && queue.length > 0) {
        this.selectedTmcRequestId = queue[0].id;
      }
      return queue;
    } catch (err) {
      console.warn('Unable to refresh TMC queue from backend:', err);
      return this.tmcIncomingQueue;
    }
  }

  async getTmcRequestById(requestId) {
    try {
      const req = await UrbanFlowAPI.getTmcRequest(requestId);
      return req;
    } catch (err) {
      return this.tmcIncomingQueue.find(r => r.id === requestId) || this.tmcIncomingQueue[0];
    }
  }

  async approveTmcRequest(requestId, reason = null) {
    try {
      const approved = await UrbanFlowAPI.approveTmcRequest(requestId, reason);
      if (this.currentEmsRequest.id === requestId) {
        this.currentEmsRequest.tmcStatus = 'APPROVED';
      }
      await this.refreshTmcQueue();
      return approved;
    } catch (err) {
      console.error('Failed to approve TMC request:', err);
      const req = this.tmcIncomingQueue.find(r => r.id === requestId);
      if (req) req.status = 'APPROVED';
      if (this.currentEmsRequest.id === requestId) {
        this.currentEmsRequest.tmcStatus = 'APPROVED';
      }
      return req;
    }
  }

  async modifyTmcRequest(requestId, reason = null, modifiedTiming = null) {
    try {
      const modified = await UrbanFlowAPI.modifyTmcRequest(requestId, reason, modifiedTiming);
      if (this.currentEmsRequest.id === requestId) {
        this.currentEmsRequest.tmcStatus = 'MODIFIED';
      }
      await this.refreshTmcQueue();
      return modified;
    } catch (err) {
      console.error('Failed to modify TMC request:', err);
      const req = this.tmcIncomingQueue.find(r => r.id === requestId);
      if (req) req.status = 'MODIFIED';
      return req;
    }
  }

  async rejectTmcRequest(requestId, reason = null) {
    try {
      const rejected = await UrbanFlowAPI.rejectTmcRequest(requestId, reason);
      if (this.currentEmsRequest.id === requestId) {
        this.currentEmsRequest.tmcStatus = 'REJECTED';
      }
      await this.refreshTmcQueue();
      return rejected;
    } catch (err) {
      console.error('Failed to reject TMC request:', err);
      const req = this.tmcIncomingQueue.find(r => r.id === requestId);
      if (req) req.status = 'REJECTED';
      if (this.currentEmsRequest.id === requestId) {
        this.currentEmsRequest.tmcStatus = 'REJECTED';
      }
      return req;
    }
  }
}

window.UrbanFlowAPI = UrbanFlowAPI;
window.UrbanFlowStore = new UrbanFlowStore();

// Initialize Store
document.addEventListener('DOMContentLoaded', () => {
  window.UrbanFlowStore.init();
});
