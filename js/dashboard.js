/**
 * UrbanFlow AI — Traffic Management Centre (TMC) Console Controller
 * Driven by FastAPI Backend (http://127.0.0.1:8001)
 */

class TmcController {
  constructor() {
    this.queueContainer = null;
    this.selectedRequestId = 'TMC-REQ-1042';
  }

  async init() {
    this.queueContainer = document.getElementById('tmc-requests-list');
    this.bindActions();
    await this.renderQueue();
    await this.renderSelectedRequest(this.selectedRequestId);
  }

  bindActions() {
    const btnApprove = document.getElementById('btn-tmc-approve');
    const btnModify = document.getElementById('btn-tmc-modify');
    const btnReject = document.getElementById('btn-tmc-reject');

    if (btnApprove) {
      btnApprove.addEventListener('click', async () => {
        try {
          await window.UrbanFlowStore.approveTmcRequest(this.selectedRequestId);
          if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();
          await this.renderQueue();
          await this.renderSelectedRequest(this.selectedRequestId);

          // Update EMS view if open
          if (window.EmergencyServicesWorkflow) {
            window.EmergencyServicesWorkflow.renderCurrentState();
          }
        } catch (err) {
          console.error('Error approving TMC request:', err);
        }
      });
    }

    if (btnModify) {
      btnModify.addEventListener('click', async () => {
        try {
          await window.UrbanFlowStore.modifyTmcRequest(
            this.selectedRequestId,
            'Corridor timing modified by TMC operator for traffic balance.'
          );
          if (window.AudioEngine) window.AudioEngine.playBlip();
          await this.renderQueue();
          await this.renderSelectedRequest(this.selectedRequestId);
        } catch (err) {
          console.error('Error modifying TMC request:', err);
        }
      });
    }

    if (btnReject) {
      btnReject.addEventListener('click', async () => {
        try {
          await window.UrbanFlowStore.rejectTmcRequest(
            this.selectedRequestId,
            'Heavy arterial cross-traffic. Emergency vehicle rerouted to secondary link.'
          );
          if (window.AudioEngine) window.AudioEngine.playBlip();
          await this.renderQueue();
          await this.renderSelectedRequest(this.selectedRequestId);

          if (window.EmergencyServicesWorkflow) {
            window.EmergencyServicesWorkflow.renderCurrentState();
          }
        } catch (err) {
          console.error('Error rejecting TMC request:', err);
        }
      });
    }
  }

  async renderQueue() {
    if (!this.queueContainer) this.queueContainer = document.getElementById('tmc-requests-list');
    if (!this.queueContainer) return;

    await window.UrbanFlowStore.refreshTmcQueue();
    const queue = window.UrbanFlowStore.tmcIncomingQueue;

    if (!queue || queue.length === 0) {
      this.queueContainer.innerHTML = `
        <div style="padding: 12px; font-family: var(--font-mono); font-size: 10px; color: var(--text-dim); text-align: center;">
          No incoming emergency corridor requests.
        </div>
      `;
      return;
    }

    this.queueContainer.innerHTML = queue.map(req => {
      const isSelected = req.id === this.selectedRequestId;
      const isP1 = req.priorityCode === 'P1';

      return `
        <div class="tmc-request-card ${isP1 ? 'p1-card' : 'p2-card'} ${isSelected ? 'active-selected' : ''}" data-id="${req.id}">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <div style="display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: #ffffff;">
              <span class="badge ${isP1 ? 'badge-critical' : 'badge-warning'}">${req.priorityCode}</span>
              <span>${req.vehicleId}</span>
              <span style="font-size: 9.5px; color: var(--text-muted); font-weight: 500;">${req.emergencyType}</span>
            </div>
            <span style="font-family: var(--font-mono); font-size: 8.5px; color: var(--text-dim);">${req.timeAgo}</span>
          </div>

          <div style="font-size: 10px; color: var(--text-muted); margin-bottom: 4px;">
            ${req.origin} ➔ <strong style="color: var(--text-main);">${req.destination.split('(')[0]}</strong>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-family: var(--font-mono); font-size: 9.5px; padding-top: 3px; border-top: 1px solid rgba(255,255,255,0.04);">
            <span style="color: var(--cyan-primary);">${req.signalsCount} Intersections</span>
            <span class="badge ${req.status === 'APPROVED' ? 'badge-success' : (req.status === 'PENDING' ? 'badge-cyan' : (req.status === 'REJECTED' ? 'badge-critical' : 'badge-dim'))}">
              ${req.status}
            </span>
          </div>
        </div>
      `;
    }).join('');

    this.queueContainer.querySelectorAll('.tmc-request-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-id');
        this.selectedRequestId = id;
        this.renderQueue();
        this.renderSelectedRequest(id);
        if (window.AudioEngine) window.AudioEngine.playBlip();
      });
    });
  }

  async renderSelectedRequest(requestId) {
    this.selectedRequestId = requestId;
    const req = await window.UrbanFlowStore.getTmcRequestById(requestId);
    if (!req) return;

    // Header values
    const vehId = document.getElementById('tmc-review-veh');
    const priBadge = document.getElementById('tmc-review-pri');
    const routeText = document.getElementById('tmc-review-route');
    const etaText = document.getElementById('tmc-review-eta');

    if (vehId) vehId.innerText = `${req.vehicleId} (${req.vehicleType})`;
    if (priBadge) {
      priBadge.className = `badge ${req.priorityCode === 'P1' ? 'badge-critical' : 'badge-warning'}`;
      priBadge.innerText = `${req.priorityCode} — ${req.priorityClass}`;
    }
    if (routeText) routeText.innerText = `${req.origin} ➔ ${req.destination}`;
    if (etaText) etaText.innerText = `${req.optEta} (Expected benefit: -${req.timeSaved})`;

    // AI Justification Proofs
    const justSev = document.getElementById('tmc-just-sev');
    const justSafe = document.getElementById('tmc-just-safe');
    const justHosp = document.getElementById('tmc-just-hosp');
    const justSave = document.getElementById('tmc-just-save');

    if (justSev) justSev.innerText = req.severityJustification;
    if (justSafe) justSafe.innerText = req.safetyProof;
    if (justHosp) justHosp.innerText = req.hospitalMatch;
    if (justSave) justSave.innerText = `${req.timeSaved} faster with Green Wave pre-emption`;

    // Intersections List
    const intContainer = document.getElementById('tmc-intersections-list');
    if (intContainer) {
      intContainer.innerHTML = req.intersections.map(intName => `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; background: rgba(5,9,18,0.7); border: 1px solid rgba(16,185,129,0.25); border-radius: 3px; font-family: var(--font-mono); font-size: 9px;">
          <span style="color: #ffffff; font-weight: 700;">${intName}</span>
          <span style="color: var(--green-glow);">● PRE-EMPTION READY</span>
        </div>
      `).join('');
    }

    // Decision Status Banner
    const statusBanner = document.getElementById('tmc-status-banner');
    const btnApprove = document.getElementById('btn-tmc-approve');

    if (statusBanner) {
      if (req.status === 'APPROVED') {
        statusBanner.innerHTML = `
          <div style="padding: 6px 10px; background: rgba(16,185,129,0.15); border: 1px solid var(--green-glow); border-radius: 4px; color: var(--green-glow); font-family: var(--font-mono); font-size: 10px; font-weight: 800; text-align: center;">
            🟢 EMERGENCY CORRIDOR AUTHORIZED — GREEN WAVE ONLINE (${req.id})
          </div>
        `;
        if (btnApprove) btnApprove.style.display = 'none';
      } else if (req.status === 'REJECTED') {
        statusBanner.innerHTML = `
          <div style="padding: 6px 10px; background: rgba(239,68,68,0.15); border: 1px solid var(--red-glow); border-radius: 4px; color: var(--red-glow); font-family: var(--font-mono); font-size: 10px; font-weight: 800; text-align: center;">
            ✕ REQUEST REJECTED (${req.id}) — ${req.decisionReason || 'Corridor Overridden'}
          </div>
        `;
        if (btnApprove) btnApprove.style.display = 'none';
      } else if (req.status === 'MODIFIED') {
        statusBanner.innerHTML = `
          <div style="padding: 6px 10px; background: rgba(245,158,11,0.15); border: 1px solid var(--amber-glow); border-radius: 4px; color: var(--amber-glow); font-family: var(--font-mono); font-size: 10px; font-weight: 800; text-align: center;">
            ⚠️ MODIFIED PLAN ACTIVE (${req.id}) — ${req.decisionReason || 'Timing Adjusted'}
          </div>
        `;
        if (btnApprove) {
          btnApprove.style.display = 'inline-flex';
          btnApprove.innerText = `✓ APPROVE MODIFIED PLAN (${req.id})`;
        }
      } else {
        statusBanner.innerHTML = '';
        if (btnApprove) {
          btnApprove.style.display = 'inline-flex';
          btnApprove.innerText = `✓ APPROVE REQUEST (${req.id})`;
        }
      }
    }

    // Update TMC Tactical Map
    if (window.TacticalMapManager) {
      window.TacticalMapManager.loadEmergencyForTmc(req);
    }
  }
}

window.TmcController = new TmcController();
