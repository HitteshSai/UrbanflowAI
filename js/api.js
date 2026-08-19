/**
 * UrbanFlow AI — Centralized Store & Multi-Hospital Route Engine
 */

class UrbanFlowStore {
  constructor() {
    // Hospital Database with Real Locations & Capabilities
    this.hospitals = {
      'cgh': {
        id: 'cgh',
        name: 'Chennai General Hospital (RGGGH)',
        shortName: 'Chennai General',
        coords: [13.0805, 80.2785],
        distance: '5.8 km',
        eta: '12 min',
        origEta: '16 min',
        timeSaved: '4 min',
        icu: 'Available (4 beds)',
        trauma: 'Level 1 Trauma Available',
        capacity: '68%',
        routeName: 'Route B — Perambur Arterial Corridor',
        signalsCount: 4,
        intersections: [
          { name: 'Jct. 3 — Perambur West', lat: 13.1250, lng: 80.2520 },
          { name: 'Jct. 5 — Vysarpadi Main', lat: 13.1100, lng: 80.2610 },
          { name: 'Jct. 7 — Central Approach', lat: 13.0950, lng: 80.2700 },
          { name: 'Jct. 9 — General Hospital Gate', lat: 13.0820, lng: 80.2760 }
        ],
        waypoints: [
          [13.1488, 80.2306],
          [13.1380, 80.2380],
          [13.1250, 80.2520],
          [13.1100, 80.2610],
          [13.0950, 80.2700],
          [13.0805, 80.2785]
        ]
      },
      'stanley': {
        id: 'stanley',
        name: 'Stanley Government Hospital',
        shortName: 'Stanley Govt',
        coords: [13.1060, 80.2870],
        distance: '4.2 km',
        eta: '10 min',
        origEta: '14 min',
        timeSaved: '4 min',
        icu: 'Limited (1 bed)',
        trauma: 'Level 2 Trauma Available',
        capacity: '91%',
        routeName: 'Route S — North Arterial Link',
        signalsCount: 3,
        intersections: [
          { name: 'Jct. 11 — Tollgate North', lat: 13.1350, lng: 80.2500 },
          { name: 'Jct. 13 — Old Jail Road', lat: 13.1200, lng: 80.2700 },
          { name: 'Jct. 15 — Stanley Gate', lat: 13.1080, lng: 80.2840 }
        ],
        waypoints: [
          [13.1488, 80.2306],
          [13.1350, 80.2500],
          [13.1200, 80.2700],
          [13.1080, 80.2840],
          [13.1060, 80.2870]
        ]
      },
      'apollo': {
        id: 'apollo',
        name: 'Apollo Hospital (Greams Road)',
        shortName: 'Apollo Greams',
        coords: [13.0560, 80.2505],
        distance: '7.1 km',
        eta: '16 min',
        origEta: '21 min',
        timeSaved: '5 min',
        icu: 'Available (8 beds)',
        trauma: 'Comprehensive Cardiac/Trauma',
        capacity: '72%',
        routeName: 'Route A — Anna Salai Express',
        signalsCount: 5,
        intersections: [
          { name: 'Jct. 2 — Kilpauk Jn', lat: 13.1100, lng: 80.2350 },
          { name: 'Jct. 4 — Chetpet Bridge', lat: 13.0850, lng: 80.2400 },
          { name: 'Jct. 6 — Thousand Lights', lat: 13.0650, lng: 80.2480 },
          { name: 'Jct. 8 — Greams Gate', lat: 13.0580, lng: 80.2500 }
        ],
        waypoints: [
          [13.1488, 80.2306],
          [13.1100, 80.2350],
          [13.0850, 80.2400],
          [13.0650, 80.2480],
          [13.0560, 80.2505]
        ]
      },
      'perambur': {
        id: 'perambur',
        name: 'Perambur Community Clinic',
        shortName: 'Perambur Clinic',
        coords: [13.1120, 80.2460],
        distance: '2.1 km',
        eta: '5 min',
        origEta: '8 min',
        timeSaved: '3 min',
        icu: 'None',
        trauma: 'None (Basic Outpatient Only)',
        capacity: '45%',
        routeName: 'Route P — Local Feeder',
        signalsCount: 1,
        intersections: [
          { name: 'Jct. 1 — Perambur Station Rd', lat: 13.1200, lng: 80.2400 }
        ],
        waypoints: [
          [13.1488, 80.2306],
          [13.1300, 80.2400],
          [13.1120, 80.2460]
        ]
      }
    };

    // Current Active Emergency Request
    this.currentEmsRequest = {
      id: 'TMC-REQ-1042',
      vehicleId: 'AMB-042',
      vehicleType: 'Advanced Life Support Ambulance',
      emergencyType: 'Severe Trauma',
      origin: 'Madhavaram',
      patientCondition: 'Critical trauma / unconscious (Compound pelvic trauma, severe hemorrhage)',
      patientCount: 1,
      hospitalMode: 'AUTO', // 'AUTO' or 'MANUAL'
      selectedHospitalKey: 'cgh',
      severityScore: 92,
      priorityCode: 'P1',
      priorityClass: 'CRITICAL',
      vitalRisk: 'High (94%)',
      publicRisk: 'Moderate',
      state: 'IDLE', // 'IDLE', 'ANALYZING', 'COMPLETED'
      tmcStatus: 'NOT_SENT' // 'NOT_SENT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'
    };

    // TMC Incoming Queue
    this.tmcIncomingQueue = [
      {
        id: 'TMC-REQ-1042',
        vehicleId: 'AMB-042',
        vehicleType: 'ALS Ambulance',
        emergencyType: 'Severe Trauma',
        origin: 'Madhavaram',
        destination: 'Chennai General Hospital',
        priorityCode: 'P1',
        priorityClass: 'CRITICAL',
        signalsCount: 4,
        timeAgo: '2 min ago',
        optEta: '12 min',
        timeSaved: '4 min',
        distance: '6.4 km',
        route: 'Route B',
        severityJustification: 'Vital risk 94%, polytrauma requires Level 1 Trauma + immediate ICU.',
        safetyProof: 'Corridor Route B validated (0 active construction blockages).',
        hospitalMatch: 'Chennai General Hospital (Trauma + ICU confirmed available).',
        intersections: ['Jct. 3 — Perambur West', 'Jct. 5 — Vysarpadi Main', 'Jct. 7 — Central Approach', 'Jct. 9 — General Hospital Gate'],
        status: 'PENDING',
        coordinates: this.hospitals['cgh']
      },
      {
        id: 'TMC-REQ-1019',
        vehicleId: 'FIRE-119',
        vehicleType: 'Fire Truck',
        emergencyType: 'Industrial Fire',
        origin: 'Perambur',
        destination: 'Stanley Government Hospital',
        priorityCode: 'P2',
        priorityClass: 'HIGH',
        signalsCount: 3,
        timeAgo: '5 min ago',
        optEta: '10 min',
        timeSaved: '4 min',
        distance: '4.2 km',
        route: 'Route S',
        severityJustification: 'Chemical burn risk. Stanley Burn Unit on standby.',
        safetyProof: 'Industrial bypass clear of civilian bottlenecks.',
        hospitalMatch: 'Stanley Hospital Burn Care Center.',
        intersections: ['Jct. 11 — Tollgate North', 'Jct. 13 — Old Jail Road', 'Jct. 15 — Stanley Gate'],
        status: 'APPROVED',
        coordinates: this.hospitals['stanley']
      },
      {
        id: 'TMC-REQ-1055',
        vehicleId: 'AMB-055',
        vehicleType: 'ALS Ambulance',
        emergencyType: 'Cardiac Emergency',
        origin: 'Anna Nagar',
        destination: 'Apollo Hospital (Greams Road)',
        priorityCode: 'P1',
        priorityClass: 'CRITICAL',
        signalsCount: 5,
        timeAgo: '8 min ago',
        optEta: '16 min',
        timeSaved: '5 min',
        distance: '7.1 km',
        route: 'Route A',
        severityJustification: 'Active CPR in transit. Immediate Cath Lab availability required.',
        safetyProof: 'Arterial link pre-cleared by traffic police.',
        hospitalMatch: 'Apollo Comprehensive Cardiac Care.',
        intersections: ['Jct. 2 — Kilpauk Jn', 'Jct. 4 — Chetpet Bridge', 'Jct. 6 — Thousand Lights', 'Jct. 8 — Greams Gate'],
        status: 'UNDER_REVIEW',
        coordinates: this.hospitals['apollo']
      }
    ];

    this.selectedTmcRequestId = 'TMC-REQ-1042';
  }

  getHospitalData(key) {
    return this.hospitals[key] || this.hospitals['cgh'];
  }

  computeSeverity(data) {
    const text = `${data.emergencyType} ${data.patientCondition}`.toLowerCase();
    let score = 75;

    if (text.includes('trauma') || text.includes('unconscious') || text.includes('cardiac') || text.includes('stroke') || text.includes('mass casualty')) {
      score = 92;
    } else if (text.includes('fire') || text.includes('hazmat') || text.includes('respiratory')) {
      score = 84;
    } else {
      score = 68;
    }

    if (parseInt(data.patientCount || 1) > 2) {
      score = Math.min(score + 6, 99);
    }

    return {
      score,
      priorityCode: score >= 85 ? 'P1' : (score >= 70 ? 'P2' : 'P3'),
      priorityClass: score >= 85 ? 'CRITICAL' : (score >= 70 ? 'HIGH' : 'MODERATE'),
      vitalRisk: score >= 85 ? 'High (94%)' : 'Moderate (65%)',
      publicRisk: text.includes('fire') || text.includes('hazmat') || text.includes('mass casualty') ? 'High' : 'Moderate'
    };
  }

  computeAutoHospital(data) {
    const text = `${data.emergencyType} ${data.patientCondition}`.toLowerCase();
    if (text.includes('cardiac') || text.includes('stroke')) {
      return 'apollo';
    } else if (text.includes('fire') || text.includes('burn')) {
      return 'stanley';
    }
    return 'cgh'; // Default level 1 trauma
  }

  updateEmsRequest(data) {
    const severity = this.computeSeverity(data);
    let hospitalKey = data.hospitalMode === 'MANUAL' ? (data.selectedHospitalKey || 'cgh') : this.computeAutoHospital(data);
    const hospData = this.getHospitalData(hospitalKey);

    this.currentEmsRequest = {
      id: `TMC-REQ-${Math.floor(1000 + Math.random() * 9000)}`,
      vehicleId: data.vehicleId || 'AMB-042',
      vehicleType: data.vehicleType || 'Ambulance',
      emergencyType: data.emergencyType || 'Severe Trauma',
      origin: data.origin || 'Madhavaram',
      patientCondition: data.patientCondition || 'Critical trauma / unconscious',
      patientCount: parseInt(data.patientCount || 1),
      hospitalMode: data.hospitalMode || 'AUTO',
      selectedHospitalKey: hospitalKey,
      destinationHospital: hospData,
      severityScore: severity.score,
      priorityCode: severity.priorityCode,
      priorityClass: severity.priorityClass,
      vitalRisk: severity.vitalRisk,
      publicRisk: severity.publicRisk,
      state: 'IDLE',
      tmcStatus: 'NOT_SENT'
    };

    return this.currentEmsRequest;
  }

  sendSignalRequestToTmc() {
    this.currentEmsRequest.tmcStatus = 'PENDING_APPROVAL';
    const hosp = this.currentEmsRequest.destinationHospital || this.getHospitalData('cgh');

    const newReq = {
      id: this.currentEmsRequest.id,
      vehicleId: this.currentEmsRequest.vehicleId,
      vehicleType: this.currentEmsRequest.vehicleType,
      emergencyType: this.currentEmsRequest.emergencyType,
      origin: this.currentEmsRequest.origin,
      destination: hosp.name,
      priorityCode: this.currentEmsRequest.priorityCode,
      priorityClass: this.currentEmsRequest.priorityClass,
      signalsCount: hosp.signalsCount,
      timeAgo: 'Just now',
      optEta: hosp.eta,
      timeSaved: hosp.timeSaved,
      distance: hosp.distance,
      route: hosp.routeName.split('—')[0],
      severityJustification: `Vital risk ${this.currentEmsRequest.vitalRisk}. Assessed score ${this.currentEmsRequest.severityScore}/100.`,
      safetyProof: 'Corridor validated with zero road closures.',
      hospitalMatch: `${hosp.name} (${this.currentEmsRequest.hospitalMode === 'AUTO' ? 'AI Recommended' : 'Operator Selected'}).`,
      intersections: hosp.intersections.map(i => i.name),
      status: 'PENDING',
      coordinates: hosp
    };

    const existingIdx = this.tmcIncomingQueue.findIndex(r => r.id === this.currentEmsRequest.id);
    if (existingIdx >= 0) {
      this.tmcIncomingQueue[existingIdx] = newReq;
    } else {
      this.tmcIncomingQueue.unshift(newReq);
    }

    return this.currentEmsRequest;
  }

  approveTmcRequest(requestId) {
    const req = this.tmcIncomingQueue.find(r => r.id === requestId);
    if (req) {
      req.status = 'APPROVED';
    }
    if (this.currentEmsRequest.id === requestId) {
      this.currentEmsRequest.tmcStatus = 'APPROVED';
    }
    return req;
  }

  getTmcRequestById(requestId) {
    return this.tmcIncomingQueue.find(r => r.id === requestId) || this.tmcIncomingQueue[0];
  }
}

window.UrbanFlowStore = new UrbanFlowStore();
