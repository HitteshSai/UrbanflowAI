/**
 * UrbanFlow AI — Emergency Services State Machine & Workflow Controller
 * Driven by FastAPI Backend (http://127.0.0.1:8001)
 * Features live polling for TMC Corridor Authorization decisions.
 */

class EmergencyServicesWorkflow {
  constructor() {
    this.isAnalyzing = false;
    this.currentState = 'IDLE'; // 'IDLE', 'ANALYZING', 'COMPLETED'
    this.tmcPollingTimer = null;
    this.activeTmcRequestId = null;
  }

  init() {
    this.bindForm();
    this.bindHospitalMode();
    this.bindSignalRequestBtn();
    this.bindResetBtn();
    this.setIdleState();
  }

  bindForm() {
    const form = document.getElementById('form-ems-intake');
    if (form) {
      form.addEventListener('submit', (e) => this.handleAnalyzeSubmit(e));
    }
  }

  bindHospitalMode() {
    const radioAuto = document.getElementById('hosp-mode-auto');
    const radioManual = document.getElementById('hosp-mode-manual');
    const manualContainer = document.getElementById('manual-hospital-container');
    const manualSelect = document.getElementById('ems-manual-hospital-select');

    if (radioAuto && radioManual) {
      radioAuto.addEventListener('change', () => {
        if (radioAuto.checked) {
          if (manualContainer) manualContainer.style.display = 'none';
          if (this.currentState === 'COMPLETED') {
            this.handleHospitalChange('AUTO');
          }
        }
      });

      radioManual.addEventListener('change', () => {
        if (radioManual.checked) {
          if (manualContainer) manualContainer.style.display = 'block';
          if (this.currentState === 'COMPLETED' && manualSelect) {
            this.handleHospitalChange('MANUAL', manualSelect.value);
          }
        }
      });
    }

    if (manualSelect) {
      manualSelect.addEventListener('change', () => {
        if (radioManual && radioManual.checked && this.currentState === 'COMPLETED') {
          this.handleHospitalChange('MANUAL', manualSelect.value);
        }
      });
    }
  }

  bindSignalRequestBtn() {
    const btnSend = document.getElementById('btn-send-signal-tmc');
    if (btnSend) {
      btnSend.addEventListener('click', () => this.handleSendSignalToTmc());
    }
  }

  bindResetBtn() {
    const btnReset = document.getElementById('btn-new-emergency');
    if (btnReset) {
      btnReset.addEventListener('click', () => this.resetToNewEmergency());
    }
  }

  setIdleState() {
    this.stopTmcPolling();
    this.currentState = 'IDLE';
    this.isAnalyzing = false;
    this.activeTmcRequestId = null;

    // Reset All 7 Agent Nodes to WAITING
    const nodes = document.querySelectorAll('.pipeline-step-node');
    nodes.forEach(n => {
      n.classList.remove('state-analyzing', 'state-complete');
      const statusText = n.querySelector('.pipeline-node-status');
      const resultText = n.querySelector('.pipeline-node-result');
      if (statusText) {
        statusText.className = 'pipeline-node-status text-dim';
        statusText.innerText = '○ WAITING';
      }
      if (resultText) {
        resultText.innerText = 'Awaiting triage';
        resultText.style.color = 'var(--text-dim)';
      }
    });

    // Reset Global Progress Indicator
    const progressText = document.getElementById('orchestrator-progress-text');
    const progressBar = document.getElementById('orchestrator-progress-bar');
    if (progressText) progressText.innerText = '0 / 7 AGENTS COMPLETE • Awaiting emergency intake...';
    if (progressBar) progressBar.style.width = '0%';

    // Reset Reasoning Box
    const reasoningBox = document.getElementById('ai-reasoning-output');
    if (reasoningBox) {
      reasoningBox.innerHTML = `<span>Ready for intake. Enter emergency details and click 'Analyze Emergency'.</span><span class="status-dot active-cyan"></span>`;
    }

    // Reset Analyze Button
    const btnAnalyze = document.getElementById('btn-analyze-emergency');
    if (btnAnalyze) {
      btnAnalyze.disabled = false;
      btnAnalyze.innerHTML = `⚡ ANALYZE EMERGENCY WITH 7 AI AGENTS`;
      btnAnalyze.className = 'btn btn-primary';
    }

    // Reset Plan and TMC Request Section
    const planStrip = document.getElementById('ems-plan-strip');
    const btnSend = document.getElementById('btn-send-signal-tmc');
    const statusPill = document.getElementById('ems-tmc-status-pill');
    const decisionInfo = document.getElementById('ems-tmc-decision-info');
    const btnReset = document.getElementById('btn-new-emergency');

    if (planStrip) planStrip.style.opacity = '0.4';
    if (btnSend) btnSend.style.display = 'none';
    if (btnReset) btnReset.style.display = 'none';
    if (decisionInfo) {
      decisionInfo.style.display = 'none';
      decisionInfo.innerHTML = '';
    }
    if (statusPill) {
      statusPill.className = 'badge badge-dim';
      statusPill.innerText = 'AWAITING AI ANALYSIS';
    }

    this.updatePlanMetricsPlaceholder();

    // Map: Load Idle State
    if (window.TacticalMapManager) {
      window.TacticalMapManager.loadIdleState([13.1488, 80.2306]);
    }
  }

  updatePlanMetricsPlaceholder() {
    const metricVeh = document.getElementById('ems-plan-veh');
    const metricPri = document.getElementById('ems-plan-pri');
    const metricEta = document.getElementById('ems-plan-eta');
    const metricSaved = document.getElementById('ems-plan-saved');
    const metricHosp = document.getElementById('ems-plan-hosp');
    const metricRoute = document.getElementById('ems-plan-route');

    if (metricVeh) metricVeh.innerText = 'AMB-042';
    if (metricPri) metricPri.innerText = 'Awaiting AI';
    if (metricEta) metricEta.innerText = '-- min';
    if (metricSaved) metricSaved.innerText = '--';
    if (metricHosp) metricHosp.innerText = 'Auto-Selecting...';
    if (metricRoute) metricRoute.innerText = 'Route Pending';
  }

  async handleAnalyzeSubmit(e) {
    e.preventDefault();
    if (this.isAnalyzing) return;
    this.stopTmcPolling();
    this.isAnalyzing = true;
    this.currentState = 'ANALYZING';

    const radioManual = document.getElementById('hosp-mode-manual');
    const manualSelect = document.getElementById('ems-manual-hospital-select');

    const formData = {
      emergencyType: document.getElementById('ems-type').value,
      vehicleType: document.getElementById('ems-vehicle-type').value,
      vehicleId: document.getElementById('ems-vehicle-id').value,
      origin: document.getElementById('ems-origin').value,
      patientCondition: document.getElementById('ems-condition').value,
      patientCount: parseInt(document.getElementById('ems-patients-count').value || 1),
      hospitalMode: radioManual && radioManual.checked ? 'MANUAL' : 'AUTO',
      selectedHospitalKey: manualSelect ? manualSelect.value : 'cgh'
    };

    // Disable button & update label
    const btnAnalyze = document.getElementById('btn-analyze-emergency');
    if (btnAnalyze) {
      btnAnalyze.disabled = true;
      btnAnalyze.innerHTML = `⟳ CALLING FASTAPI 7-AGENT ORCHESTRATOR...`;
    }

    try {
      // 1. Call Backend API
      const response = await window.UrbanFlowStore.runEmergencyAnalysis(formData);
      this.activeTmcRequestId = response.requestId;

      // 2. Animate real backend agent steps sequentially
      await this.animateBackendAgentPipeline(response);
    } catch (err) {
      console.error('Analysis error:', err);
      const reasoningBox = document.getElementById('ai-reasoning-output');
      if (reasoningBox) {
        reasoningBox.innerHTML = `<span style="color:var(--red-glow);">⚠️ Backend Connection Error: ${err.message}. Check that FastAPI server is running on port 8001.</span><span class="status-dot active-red"></span>`;
      }
      if (btnAnalyze) {
        btnAnalyze.disabled = false;
        btnAnalyze.innerHTML = `⚡ RETRY ANALYSIS WITH 7 AI AGENTS`;
      }
      this.isAnalyzing = false;
      this.currentState = 'IDLE';
    }
  }

  async animateBackendAgentPipeline(response) {
    const hosp = response.destinationHospital;
    const reasoningBox = document.getElementById('ai-reasoning-output');
    const progressText = document.getElementById('orchestrator-progress-text');
    const progressBar = document.getElementById('orchestrator-progress-bar');
    const steps = response.agentSteps;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const nodeEl = document.getElementById(step.id);

      if (nodeEl) {
        nodeEl.classList.add('state-analyzing');
        const st = nodeEl.querySelector('.pipeline-node-status');
        if (st) {
          st.className = 'pipeline-node-status text-cyan';
          st.innerText = '● ANALYZING';
        }
      }

      if (progressText) progressText.innerText = `UrbanFlow Orchestrator: Analyzing ${step.name}... (${i} / 7 Complete)`;
      if (progressBar) progressBar.style.width = `${Math.round((i / 7) * 100)}%`;

      if (reasoningBox) {
        reasoningBox.innerHTML = `<span>${step.log}</span><span class="status-dot active-cyan"></span>`;
      }

      if (window.AudioEngine) window.AudioEngine.playBlip();
      await new Promise(r => setTimeout(r, 650));

      if (nodeEl) {
        nodeEl.classList.remove('state-analyzing');
        nodeEl.classList.add('state-complete');
        const st = nodeEl.querySelector('.pipeline-node-status');
        const rt = nodeEl.querySelector('.pipeline-node-result');
        if (st) {
          st.className = 'pipeline-node-status text-green';
          st.innerText = step.statusText;
        }
        if (rt) {
          rt.innerText = step.resultText;
          rt.style.color = 'var(--text-highlight)';
        }
      }

      // Live step-specific map rendering
      if (step.agent === 'route' && window.TacticalMapManager) {
        window.TacticalMapManager.loadActiveRoute(hosp, response.vehicleId);
      }
    }

    // Finalize
    this.currentState = 'COMPLETED';
    this.isAnalyzing = false;

    if (progressText) progressText.innerText = '✓ AI RESPONSE PLAN FINALIZED • 7 / 7 AGENTS COMPLETE';
    if (progressBar) progressBar.style.width = '100%';

    if (reasoningBox) {
      reasoningBox.innerHTML = `<span>✓ Backend 7-Agent response finalized: ${hosp.shortName} via ${response.optimizedRoute.name} (${response.optEta}, ${response.signalsCount} signals). Ready for TMC dispatch.</span><span class="status-dot active-green"></span>`;
    }

    const btnAnalyze = document.getElementById('btn-analyze-emergency');
    if (btnAnalyze) {
      btnAnalyze.disabled = false;
      btnAnalyze.className = 'btn btn-outline';
      btnAnalyze.innerHTML = `✓ ANALYSIS COMPLETE (RE-ANALYZE)`;
    }

    const btnReset = document.getElementById('btn-new-emergency');
    if (btnReset) btnReset.style.display = 'inline-flex';

    if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();

    this.renderCompletedPlan(response);
  }

  renderCompletedPlan(response) {
    const req = window.UrbanFlowStore.currentEmsRequest;
    const hosp = response.destinationHospital || req.destinationHospital;
    if (!hosp) return;

    const planStrip = document.getElementById('ems-plan-strip');
    if (planStrip) planStrip.style.opacity = '1';

    const headerBanner = document.getElementById('ems-active-banner');
    if (headerBanner) {
      headerBanner.innerText = `● ACTIVE REQUEST: ${req.vehicleId} (${req.priorityCode} ${req.priorityClass}) ➔ ${hosp.shortName}`;
    }

    const metricVeh = document.getElementById('ems-plan-veh');
    const metricPri = document.getElementById('ems-plan-pri');
    const metricEta = document.getElementById('ems-plan-eta');
    const metricSaved = document.getElementById('ems-plan-saved');
    const metricHosp = document.getElementById('ems-plan-hosp');
    const metricRoute = document.getElementById('ems-plan-route');

    if (metricVeh) metricVeh.innerText = req.vehicleId;
    if (metricPri) metricPri.innerText = `${req.priorityCode} — ${req.priorityClass}`;
    if (metricEta) metricEta.innerText = req.optEta || hosp.eta;
    if (metricSaved) metricSaved.innerText = `-${req.timeSaved || hosp.timeSaved}`;
    if (metricHosp) {
      const modeLabel = req.hospitalMode === 'AUTO' ? 'AI MATCH' : 'MANUAL';
      const badgeClass = req.hospitalMode === 'AUTO' ? 'badge-success' : 'badge-purple';
      metricHosp.innerHTML = `${hosp.shortName} <span class="badge ${badgeClass}" style="font-size:7.5px;">${modeLabel}</span>`;
    }
    if (metricRoute) metricRoute.innerText = `${hosp.routeName.split('—')[0]} (${req.signalsCount || hosp.signalsCount} Jcts)`;

    const btnSend = document.getElementById('btn-send-signal-tmc');
    const statusPill = document.getElementById('ems-tmc-status-pill');
    const decisionInfo = document.getElementById('ems-tmc-decision-info');

    if (req.tmcStatus === 'NOT_SENT') {
      if (btnSend) {
        btnSend.style.display = 'inline-flex';
        btnSend.innerText = 'SEND SIGNAL PRIORITY REQUEST TO TMC ➔';
      }
      if (decisionInfo) decisionInfo.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-warning';
        statusPill.innerText = 'SIGNAL REQUEST READY FOR TMC';
      }
    } else if (req.tmcStatus === 'PENDING_APPROVAL' || req.tmcStatus === 'PENDING' || req.tmcStatus === 'UNDER_REVIEW') {
      if (btnSend) btnSend.style.display = 'none';
      if (decisionInfo) decisionInfo.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-cyan';
        statusPill.innerText = `✓ SENT TO TMC • ${req.id} • PENDING DECISION`;
      }
    } else if (req.tmcStatus === 'APPROVED') {
      if (btnSend) btnSend.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-success';
        statusPill.innerText = `✓ TMC APPROVED • ${req.id} • EMERGENCY CORRIDOR AUTHORIZED`;
      }
      if (decisionInfo) {
        decisionInfo.style.display = 'block';
        decisionInfo.innerHTML = `
          <div style="color: var(--green-glow); font-weight: 700;">Reason: ${req.decisionReason || 'Corridor authorized by TMC operator with green-wave signal priority.'}</div>
          <div style="color: var(--text-dim); margin-top: 1px;">
            ${req.decisionTimestamp ? `Decided: ${new Date(req.decisionTimestamp).toLocaleTimeString()} • ` : ''}
            <span style="color: var(--cyan-primary);">${req.signalsCount || 4} Intersections Synchronized</span>
          </div>
        `;
      }
    } else if (req.tmcStatus === 'MODIFIED') {
      if (btnSend) btnSend.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-warning';
        statusPill.innerText = `⚠ TMC REQUEST MODIFIED • ${req.id}`;
      }
      if (decisionInfo) {
        decisionInfo.style.display = 'block';
        decisionInfo.innerHTML = `
          <div style="color: var(--amber-glow); font-weight: 700;">Reason: ${req.decisionReason || 'Signal pre-emption timings adjusted for peak traffic balance.'}</div>
          <div style="color: var(--cyan-primary); margin-top: 1px;">${req.signalsCount || 4} Intersections Adjusted</div>
        `;
      }
    } else if (req.tmcStatus === 'REJECTED') {
      if (btnSend) btnSend.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-critical';
        statusPill.innerText = `✕ TMC REQUEST REJECTED • ${req.id}`;
      }
      if (decisionInfo) {
        decisionInfo.style.display = 'block';
        decisionInfo.innerHTML = `
          <div style="color: var(--red-glow); font-weight: 700;">Reason: ${req.decisionReason || 'Corridor request denied by TMC operator.'}</div>
        `;
      }
    }

    if (window.TacticalMapManager) {
      window.TacticalMapManager.loadActiveRoute(hosp, req.vehicleId);
    }
  }

  startTmcPolling(requestId) {
    this.stopTmcPolling();
    this.activeTmcRequestId = requestId;

    console.log(`[TMC Poller] Starting live polling for ${requestId}...`);

    const poll = async () => {
      if (!this.activeTmcRequestId) return;

      try {
        const backendReq = await window.UrbanFlowAPI.getTmcRequest(this.activeTmcRequestId);
        if (!backendReq) return;

        console.log(`[TMC Poller] Polling ${this.activeTmcRequestId} -> Status: ${backendReq.status}`);
        const status = backendReq.status;

        if (status === 'APPROVED') {
          this.stopTmcPolling();
          window.UrbanFlowStore.currentEmsRequest.tmcStatus = 'APPROVED';
          window.UrbanFlowStore.currentEmsRequest.decisionReason = backendReq.decisionReason || 'Corridor authorized by TMC operator with green-wave signal priority.';
          window.UrbanFlowStore.currentEmsRequest.decisionTimestamp = backendReq.decisionTimestamp;
          if (backendReq.signalsCount) {
            window.UrbanFlowStore.currentEmsRequest.signalsCount = backendReq.signalsCount;
          }
          if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();
          this.renderCompletedPlan(window.UrbanFlowStore.currentEmsRequest);
        } else if (status === 'MODIFIED') {
          this.stopTmcPolling();
          window.UrbanFlowStore.currentEmsRequest.tmcStatus = 'MODIFIED';
          window.UrbanFlowStore.currentEmsRequest.decisionReason = backendReq.decisionReason || 'Signal pre-emption timings adjusted for peak traffic balance.';
          window.UrbanFlowStore.currentEmsRequest.decisionTimestamp = backendReq.decisionTimestamp;
          if (backendReq.signalsCount) {
            window.UrbanFlowStore.currentEmsRequest.signalsCount = backendReq.signalsCount;
          }
          if (window.AudioEngine) window.AudioEngine.playBlip();
          this.renderCompletedPlan(window.UrbanFlowStore.currentEmsRequest);
        } else if (status === 'REJECTED') {
          this.stopTmcPolling();
          window.UrbanFlowStore.currentEmsRequest.tmcStatus = 'REJECTED';
          window.UrbanFlowStore.currentEmsRequest.decisionReason = backendReq.decisionReason || 'Corridor request denied by TMC operator.';
          window.UrbanFlowStore.currentEmsRequest.decisionTimestamp = backendReq.decisionTimestamp;
          if (window.AudioEngine) window.AudioEngine.playBlip();
          this.renderCompletedPlan(window.UrbanFlowStore.currentEmsRequest);
        } else {
          // Still PENDING or UNDER_REVIEW
          window.UrbanFlowStore.currentEmsRequest.tmcStatus = 'PENDING_APPROVAL';
          this.renderCompletedPlan(window.UrbanFlowStore.currentEmsRequest);
        }
      } catch (err) {
        console.warn(`[TMC Poller] Polling error for ${this.activeTmcRequestId}:`, err);
      }
    };

    // Run interval every 2.5 seconds
    this.tmcPollingTimer = setInterval(poll, 2500);
  }

  stopTmcPolling() {
    if (this.tmcPollingTimer) {
      clearInterval(this.tmcPollingTimer);
      this.tmcPollingTimer = null;
      console.log(`[TMC Poller] Stopped live polling.`);
    }
  }

  async handleHospitalChange(mode, hospitalKey = 'cgh') {
    this.stopTmcPolling();

    const radioManual = document.getElementById('hosp-mode-manual');
    const manualSelect = document.getElementById('ems-manual-hospital-select');

    const formData = {
      emergencyType: document.getElementById('ems-type').value,
      vehicleType: document.getElementById('ems-vehicle-type').value,
      vehicleId: document.getElementById('ems-vehicle-id').value,
      origin: document.getElementById('ems-origin').value,
      patientCondition: document.getElementById('ems-condition').value,
      patientCount: parseInt(document.getElementById('ems-patients-count').value || 1),
      hospitalMode: mode,
      selectedHospitalKey: mode === 'MANUAL' ? (manualSelect ? manualSelect.value : hospitalKey) : 'cgh'
    };

    try {
      const response = await window.UrbanFlowStore.runEmergencyAnalysis(formData);
      this.activeTmcRequestId = response.requestId;
      const hosp = response.destinationHospital;

      // Update Node labels
      const hospNode = document.getElementById('node-hospital');
      if (hospNode) {
        const rt = hospNode.querySelector('.pipeline-node-result');
        if (rt) rt.innerText = `${hosp.shortName} (${mode === 'AUTO' ? 'AI Match' : 'Manual'})`;
      }

      const routeNode = document.getElementById('node-route');
      if (routeNode) {
        const rt = routeNode.querySelector('.pipeline-node-result');
        if (rt) rt.innerText = `${hosp.routeName.split('—')[0]} (${hosp.eta})`;
      }

      const sigNode = document.getElementById('node-signal');
      if (sigNode) {
        const rt = sigNode.querySelector('.pipeline-node-result');
        if (rt) rt.innerText = `${hosp.signalsCount} Priority Junctions`;
      }

      this.renderCompletedPlan(response);
    } catch (err) {
      console.error('Error updating hospital selection on backend:', err);
    }
  }

  async handleSendSignalToTmc() {
    try {
      const created = await window.UrbanFlowStore.sendSignalRequestToTmc();
      if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();
      
      const req = window.UrbanFlowStore.currentEmsRequest;
      this.renderCompletedPlan(req);

      // Start live polling for TMC decision on this specific request ID
      const reqId = created.id || req.id;
      this.startTmcPolling(reqId);

      if (window.TmcController) {
        await window.TmcController.renderQueue();
      }
    } catch (err) {
      console.error('Error sending signal request to TMC:', err);
    }
  }

  renderCurrentState() {
    if (this.currentState === 'COMPLETED') {
      const req = window.UrbanFlowStore.currentEmsRequest;
      this.renderCompletedPlan(req);
    }
  }

  resetToNewEmergency() {
    this.stopTmcPolling();
    this.setIdleState();
  }
}

window.EmergencyServicesWorkflow = new EmergencyServicesWorkflow();
