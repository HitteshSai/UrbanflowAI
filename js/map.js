/**
 * UrbanFlow AI — Bulletproof Tactical Map Engine
 * Supports: Leaflet + CartoDB Dark/Light Tiles, Full Tactical Overlays,
 * Dynamic Incident Detection, De-emphasized Blocked Corridors, Active Rerouting,
 * and Safe Lifecycle Management.
 */

class TacticalMapManager {
  constructor() {
    this.emsMap = null;
    this.tmcMap = null;
    this.currentTheme = localStorage.getItem('urbanflow-theme') || 'dark';

    // Tile URLs
    this.darkTileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    this.lightTileUrl = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    this.fallbackTileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}.png';

    // EMS Layer References
    this.emsTileLayer = null;
    this.emsVehicleMarker = null;
    this.emsOriginMarker = null;
    this.emsRouteLine = null;
    this.emsAltRouteLine = null;
    this.emsBlockedRouteLine = null;
    this.emsHospitalMarker = null;
    this.emsHazardMarker = null;
    this.emsIncidentMarker = null;
    this.emsJunctionMarkers = [];
    this.emsAnimationTimer = null;
    this.lastEmsHospData = null;
    this.lastEmsVehicleId = 'AMB-042';

    // TMC Layer References
    this.tmcTileLayer = null;
    this.tmcRouteLine = null;
    this.tmcJunctionMarkers = [];
    this.tmcVehicleMarker = null;
    this.tmcHospitalMarker = null;
    this.lastTmcReq = null;
  }

  getTileUrl() {
    return this.currentTheme === 'light' ? this.lightTileUrl : this.darkTileUrl;
  }

  initEmsMap() {
    const container = document.getElementById('leaflet-map-ems');
    if (!container) return;

    if (this.emsMap) {
      this.emsMap.invalidateSize();
      return;
    }

    try {
      this.emsMap = L.map('leaflet-map-ems', {
        center: [13.1200, 80.2600],
        zoom: 13,
        zoomControl: false,
        attributionControl: false
      });

      this.emsTileLayer = L.tileLayer(this.getTileUrl(), {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(this.emsMap);

      this.emsTileLayer.on('tileerror', () => {
        console.warn('EMS map tile error, attempting fallback layer...');
      });

      setTimeout(() => {
        if (this.emsMap) this.emsMap.invalidateSize();
      }, 200);
    } catch (e) {
      console.error('Error initializing EMS Leaflet map:', e);
      this.showMapFallback('leaflet-map-ems');
    }
  }

  initTmcMap() {
    const container = document.getElementById('leaflet-map-tmc');
    if (!container) return;

    if (this.tmcMap) {
      this.tmcMap.invalidateSize();
      return;
    }

    try {
      this.tmcMap = L.map('leaflet-map-tmc', {
        center: [13.1100, 80.2600],
        zoom: 13,
        zoomControl: false,
        attributionControl: false
      });

      this.tmcTileLayer = L.tileLayer(this.getTileUrl(), {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(this.tmcMap);

      setTimeout(() => {
        if (this.tmcMap) this.tmcMap.invalidateSize();
      }, 200);
    } catch (e) {
      console.error('Error initializing TMC Leaflet map:', e);
      this.showMapFallback('leaflet-map-tmc');
    }
  }

  showMapFallback(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div class="map-fallback-overlay">
        <div class="map-fallback-title">MAP DATA TEMPORARILY UNAVAILABLE</div>
        <div class="map-fallback-desc">Unable to load map tile layer. Tactical coordinates and route telemetry remain operational.</div>
        <button class="btn btn-outline" style="font-size:10px; margin-top:8px;" onclick="window.TacticalMapManager.retryInit('${containerId}')">
          ↻ RETRY MAP CONNECTION
        </button>
      </div>
    `;
  }

  retryInit(containerId) {
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = '';
    if (containerId === 'leaflet-map-ems') {
      this.emsMap = null;
      this.initEmsMap();
      if (this.lastEmsHospData) {
        this.loadActiveRoute(this.lastEmsHospData, this.lastEmsVehicleId);
      } else {
        this.loadIdleState();
      }
    } else if (containerId === 'leaflet-map-tmc') {
      this.tmcMap = null;
      this.initTmcMap();
      if (this.lastTmcReq) this.loadEmergencyForTmc(this.lastTmcReq);
    }
  }

  setTheme(theme) {
    this.currentTheme = theme;
    const tileUrl = this.getTileUrl();

    if (this.emsMap && this.emsTileLayer) {
      this.emsMap.removeLayer(this.emsTileLayer);
      this.emsTileLayer = L.tileLayer(tileUrl, { maxZoom: 19, subdomains: 'abcd' }).addTo(this.emsMap);
    }

    if (this.tmcMap && this.tmcTileLayer) {
      this.tmcMap.removeLayer(this.tmcTileLayer);
      this.tmcTileLayer = L.tileLayer(tileUrl, { maxZoom: 19, subdomains: 'abcd' }).addTo(this.tmcMap);
    }

    this.resizeMaps();
  }

  resizeMaps() {
    setTimeout(() => {
      if (this.emsMap) this.emsMap.invalidateSize();
      if (this.tmcMap) this.tmcMap.invalidateSize();
    }, 150);
  }

  // Load Neutral / Idle Map State for EMS (Before analysis)
  loadIdleState(originCoords = [13.1488, 80.2306]) {
    this.initEmsMap();
    if (!this.emsMap) return;

    this.clearEmsRoute();
    this.emsMap.invalidateSize();

    const originIcon = L.divIcon({
      className: 'custom-origin-icon',
      html: `
        <div class="vehicle-marker-wrapper">
          <div class="vehicle-marker-pulse" style="background: rgba(0, 242, 254, 0.4);"></div>
          <div class="vehicle-marker-body" style="border-color: var(--cyan-primary);">📍</div>
          <div class="vehicle-callout-tag" style="border-color: var(--cyan-primary);">Madhavaram • Awaiting AI Route</div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    this.emsOriginMarker = L.marker(originCoords, { icon: originIcon }).addTo(this.emsMap);
    this.emsMap.setView(originCoords, 13);
  }

  clearEmsRoute() {
    if (this.emsAnimationTimer) clearInterval(this.emsAnimationTimer);
    if (this.emsRouteLine && this.emsMap) this.emsMap.removeLayer(this.emsRouteLine);
    if (this.emsAltRouteLine && this.emsMap) this.emsMap.removeLayer(this.emsAltRouteLine);
    if (this.emsBlockedRouteLine && this.emsMap) this.emsMap.removeLayer(this.emsBlockedRouteLine);
    if (this.emsVehicleMarker && this.emsMap) this.emsMap.removeLayer(this.emsVehicleMarker);
    if (this.emsOriginMarker && this.emsMap) this.emsMap.removeLayer(this.emsOriginMarker);
    if (this.emsHospitalMarker && this.emsMap) this.emsMap.removeLayer(this.emsHospitalMarker);
    if (this.emsHazardMarker && this.emsMap) this.emsMap.removeLayer(this.emsHazardMarker);
    if (this.emsIncidentMarker && this.emsMap) this.emsMap.removeLayer(this.emsIncidentMarker);
    this.emsJunctionMarkers.forEach(m => {
      if (this.emsMap) this.emsMap.removeLayer(m);
    });
    this.emsJunctionMarkers = [];
  }

  // Load Active Optimized Route on EMS Map
  loadActiveRoute(hospData, vehicleId = 'AMB-042') {
    this.initEmsMap();
    if (!this.emsMap || !hospData.waypoints) return;

    this.lastEmsHospData = hospData;
    this.lastEmsVehicleId = vehicleId;

    this.clearEmsRoute();
    this.emsMap.invalidateSize();
    const waypoints = hospData.waypoints;

    // 1. Draw Alternative Route (Muted dashed line for tactical comparison)
    const altWaypoints = [
      waypoints[0],
      [13.1420, 80.2150],
      [13.1180, 80.2320],
      [13.0900, 80.2500],
      waypoints[waypoints.length - 1]
    ];

    this.emsAltRouteLine = L.polyline(altWaypoints, {
      color: this.currentTheme === 'light' ? '#94a3b8' : '#475569',
      weight: 3.5,
      opacity: 0.7,
      dashArray: '6, 8',
      lineCap: 'round'
    }).addTo(this.emsMap);

    // 2. Draw Primary Glowing Route (Bright Cyan/Teal)
    const primaryColor = this.currentTheme === 'light' ? '#0284c7' : '#00f2fe';
    this.emsRouteLine = L.polyline(waypoints, {
      color: primaryColor,
      weight: 5.5,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(this.emsMap);

    // 3. Draw Destination Hospital Marker
    const hospIcon = L.divIcon({
      className: 'custom-hospital-icon',
      html: `
        <div class="hospital-marker-wrapper">
          <div class="hospital-marker-icon">H</div>
          <div class="hospital-callout">${hospData.shortName}</div>
        </div>
      `,
      iconSize: [60, 36],
      iconAnchor: [30, 18]
    });
    this.emsHospitalMarker = L.marker(hospData.coords, { icon: hospIcon }).addTo(this.emsMap);

    // 4. Draw Priority Intersections (Green/Cyan glowing pins)
    if (hospData.intersections) {
      hospData.intersections.forEach((sig, idx) => {
        const jctIcon = L.divIcon({
          className: 'custom-jct-icon',
          html: `<div class="junction-marker" title="${sig.name}">J${idx + 1}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        const m = L.marker([sig.lat, sig.lng], { icon: jctIcon }).addTo(this.emsMap);
        this.emsJunctionMarkers.push(m);
      });
    }

    // 5. Draw Safety Hazard Marker (Amber warning)
    const hazardIcon = L.divIcon({
      className: 'custom-hazard-icon',
      html: `
        <div class="hazard-marker-wrapper">
          <div class="hazard-marker-icon">⚠️</div>
          <div class="hazard-callout">Slow Traffic Zone</div>
        </div>
      `,
      iconSize: [36, 28],
      iconAnchor: [18, 14]
    });
    this.emsHazardMarker = L.marker([13.1280, 80.2440], { icon: hazardIcon }).addTo(this.emsMap);

    // 6. Draw Animated Emergency Vehicle Marker
    const vehicleIcon = L.divIcon({
      className: 'custom-vehicle-icon',
      html: `
        <div class="vehicle-marker-wrapper">
          <div class="vehicle-marker-pulse"></div>
          <div class="vehicle-marker-body">🚑</div>
          <div class="vehicle-callout-tag">${vehicleId} • ${hospData.eta}</div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    this.emsVehicleMarker = L.marker(waypoints[0], { icon: vehicleIcon }).addTo(this.emsMap);
    
    // Fit Bounds with safe padding
    try {
      this.emsMap.fitBounds(this.emsRouteLine.getBounds(), { padding: [50, 50] });
    } catch (err) {
      this.emsMap.setView(waypoints[0], 13);
    }

    // 7. Start Smooth Vehicle Animation along Route
    this.startEmsAnimation(waypoints);
  }

  // Load Dynamically Rerouted Bypass Corridor with Incident Visuals
  loadReroutedCorridor(evalResponse, incident, vehicleId = 'AMB-042') {
    this.initEmsMap();
    if (!this.emsMap) return;

    this.clearEmsRoute();
    this.emsMap.invalidateSize();

    const oldWaypoints = evalResponse.old_waypoints || [
      [13.1488, 80.2306], [13.1380, 80.2380], [13.1250, 80.2520], [13.1100, 80.2610], [13.0950, 80.2700], [13.0805, 80.2785]
    ];
    const newWaypoints = evalResponse.new_waypoints;
    const hosp = evalResponse.destination_hospital;

    // 1. Draw De-emphasized / Blocked Old Route (Dashed Red Line)
    this.emsBlockedRouteLine = L.polyline(oldWaypoints, {
      color: '#ef4444',
      weight: 3.5,
      opacity: 0.55,
      dashArray: '5, 8',
      lineCap: 'round'
    }).addTo(this.emsMap);

    // 2. Draw Incident Hazard Marker (Pulsing Red)
    const incLoc = incident.location || { lat: 13.1100, lng: 80.2610 };
    const incidentIcon = L.divIcon({
      className: 'custom-incident-marker',
      html: `
        <div class="hazard-marker-wrapper" style="border-color: #ef4444;">
          <div class="vehicle-marker-pulse" style="background: rgba(239, 68, 68, 0.6);"></div>
          <div class="hazard-marker-icon" style="background: #ef4444; color: #fff;">🚨</div>
          <div class="hazard-callout" style="background: rgba(185, 28, 28, 0.95); color: #fff; border-color: #ef4444;">
            ${incident.type.replace('_', ' ')} • BLOCKED
          </div>
        </div>
      `,
      iconSize: [44, 32],
      iconAnchor: [22, 16]
    });
    this.emsIncidentMarker = L.marker([incLoc.lat, incLoc.lng], { icon: incidentIcon }).addTo(this.emsMap);

    // 3. Draw Active New Glowing Bypass Route (Bright Green/Cyan)
    const bypassColor = this.currentTheme === 'light' ? '#059669' : '#10b981';
    this.emsRouteLine = L.polyline(newWaypoints, {
      color: bypassColor,
      weight: 6,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(this.emsMap);

    // 4. Destination Hospital Marker (UNCHANGED)
    const hospIcon = L.divIcon({
      className: 'custom-hospital-icon',
      html: `
        <div class="hospital-marker-wrapper">
          <div class="hospital-marker-icon">H</div>
          <div class="hospital-callout">${hosp.shortName}</div>
        </div>
      `,
      iconSize: [60, 36],
      iconAnchor: [30, 18]
    });
    this.emsHospitalMarker = L.marker(hosp.coords, { icon: hospIcon }).addTo(this.emsMap);

    // 5. Draw New Synchronized Intersections
    if (evalResponse.new_intersections) {
      evalResponse.new_intersections.forEach((sig, idx) => {
        const jctIcon = L.divIcon({
          className: 'custom-jct-icon',
          html: `<div class="junction-marker" style="border-color: #10b981; color: #10b981;" title="${sig.name}">J${idx + 1}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        const m = L.marker([sig.lat, sig.lng], { icon: jctIcon }).addTo(this.emsMap);
        this.emsJunctionMarkers.push(m);
      });
    }

    // 6. Draw Animated Emergency Vehicle Marker on New Route
    const vehicleIcon = L.divIcon({
      className: 'custom-vehicle-icon',
      html: `
        <div class="vehicle-marker-wrapper">
          <div class="vehicle-marker-pulse" style="background: rgba(16,185,129,0.4);"></div>
          <div class="vehicle-marker-body" style="border-color: var(--green-glow);">🚑</div>
          <div class="vehicle-callout-tag" style="border-color: var(--green-glow);">${vehicleId} • ${evalResponse.new_eta}</div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    this.emsVehicleMarker = L.marker(newWaypoints[0], { icon: vehicleIcon }).addTo(this.emsMap);

    try {
      this.emsMap.fitBounds(this.emsRouteLine.getBounds(), { padding: [50, 50] });
    } catch (err) {
      this.emsMap.setView(newWaypoints[0], 13);
    }

    // 7. Start Vehicle Animation on New Route
    this.startEmsAnimation(newWaypoints);
  }

  startEmsAnimation(waypoints) {
    if (this.emsAnimationTimer) clearInterval(this.emsAnimationTimer);
    let idx = 0;
    let progress = 0;

    this.emsAnimationTimer = setInterval(() => {
      if (!this.emsVehicleMarker || waypoints.length < 2) return;

      const p1 = waypoints[idx];
      const p2 = waypoints[(idx + 1) % waypoints.length];

      progress += 0.04;
      if (progress >= 1) {
        progress = 0;
        idx = (idx + 1) % (waypoints.length - 1);
      }

      const lat = p1[0] + (p2[0] - p1[0]) * progress;
      const lng = p1[1] + (p2[1] - p1[1]) * progress;

      this.emsVehicleMarker.setLatLng([lat, lng]);
    }, 180);
  }

  // Load TMC Map for Selected Request
  loadEmergencyForTmc(req) {
    this.initTmcMap();
    if (!this.tmcMap || !req.coordinates) return;

    this.lastTmcReq = req;

    if (this.tmcRouteLine) this.tmcMap.removeLayer(this.tmcRouteLine);
    if (this.tmcVehicleMarker) this.tmcMap.removeLayer(this.tmcVehicleMarker);
    if (this.tmcHospitalMarker) this.tmcMap.removeLayer(this.tmcHospitalMarker);
    this.tmcJunctionMarkers.forEach(m => this.tmcMap.removeLayer(m));
    this.tmcJunctionMarkers = [];

    this.tmcMap.invalidateSize();
    const waypoints = req.coordinates.waypoints || [
      [13.1488, 80.2306], [13.1250, 80.2520], [13.0805, 80.2785]
    ];

    const routeColor = this.currentTheme === 'light' ? '#059669' : '#10b981';

    this.tmcRouteLine = L.polyline(waypoints, {
      color: routeColor,
      weight: 5.5,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(this.tmcMap);

    if (req.intersections) {
      req.intersections.forEach((name, idx) => {
        const jctIcon = L.divIcon({
          className: 'custom-jct-icon',
          html: `<div class="junction-marker" style="border-color: #00ff88; color: #00ff88;">J${idx + 1}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        const lat = waypoints[Math.min(idx + 1, waypoints.length - 1)][0];
        const lng = waypoints[Math.min(idx + 1, waypoints.length - 1)][1];
        const m = L.marker([lat, lng], { icon: jctIcon }).addTo(this.tmcMap);
        this.tmcJunctionMarkers.push(m);
      });
    }

    let iconChar = '🚑';
    if ((req.vehicleType && req.vehicleType.toLowerCase().includes('fire')) || (req.vehicleId && req.vehicleId.startsWith('FIRE'))) {
      iconChar = '🚒';
    } else if ((req.vehicleType && req.vehicleType.toLowerCase().includes('police')) || (req.vehicleId && req.vehicleId.startsWith('POLICE'))) {
      iconChar = '🚓';
    }

    const vehicleIcon = L.divIcon({
      className: 'custom-vehicle-icon',
      html: `
        <div class="vehicle-marker-wrapper">
          <div class="vehicle-marker-pulse" style="background: rgba(16,185,129,0.4);"></div>
          <div class="vehicle-marker-body" style="border-color: var(--green-glow);">${iconChar}</div>
          <div class="vehicle-callout-tag" style="border-color: var(--green-glow);">${req.vehicleId}</div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    this.tmcVehicleMarker = L.marker(waypoints[0], { icon: vehicleIcon }).addTo(this.tmcMap);

    // Add Hospital Marker if available
    if (req.coordinates && req.coordinates.coords) {
      const hospIcon = L.divIcon({
        className: 'custom-hospital-icon',
        html: `
          <div class="hospital-marker-wrapper">
            <div class="hospital-marker-icon">H</div>
            <div class="hospital-callout">${req.destination.split('(')[0]}</div>
          </div>
        `,
        iconSize: [60, 36],
        iconAnchor: [30, 18]
      });
      this.tmcHospitalMarker = L.marker(req.coordinates.coords, { icon: hospIcon }).addTo(this.tmcMap);
    }
    
    try {
      this.tmcMap.fitBounds(this.tmcRouteLine.getBounds(), { padding: [40, 40] });
    } catch (err) {
      this.tmcMap.setView(waypoints[0], 13);
    }
  }
}

window.TacticalMapManager = new TacticalMapManager();
