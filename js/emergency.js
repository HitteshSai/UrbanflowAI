/**
 * UrbanFlow AI — Emergency Services State Machine & Workflow Controller
 * Manages: IDLE -> ANALYZING (7-Agent Sequential Pipeline) -> RESULTS -> TMC DISPATCH -> RESET
 */

class EmergencyServicesWorkflow {
  constructor() {
    this.isAnalyzing = false;
    this.currentState = 'IDLE'; // 'IDLE', 'ANALYZING', 'COMPLETED'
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
    this.currentState = 'IDLE';
    this.isAnalyzing = false;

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
    const btnReset = document.getElementById('btn-new-emergency');

    if (planStrip) planStrip.style.opacity = '0.4';
    if (btnSend) btnSend.style.display = 'none';
    if (btnReset) btnReset.style.display = 'none';
    if (statusPill) {
      statusPill.className = 'badge badge-dim';
      statusPill.innerText = 'AWAITING AI ANALYSIS';
    }

    // Reset Placeholders in Plan
    this.updatePlanMetricsPlaceholder();

    // Map: Load Idle State (Pickup location marker only, no route)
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

    const currentReq = window.UrbanFlowStore.updateEmsRequest(formData);

    // Disable button & update label
    const btnAnalyze = document.getElementById('btn-analyze-emergency');
    if (btnAnalyze) {
      btnAnalyze.disabled = true;
      btnAnalyze.innerHTML = `⟳ ANALYZING EMERGENCY WITH 7 AGENTS...`;
    }

    // Run sequential 7-Agent pipeline
    await this.runSevenAgentPipeline(currentReq);
  }

  async runSevenAgentPipeline(req) {
    const hosp = req.destinationHospital || window.UrbanFlowStore.getHospitalData('cgh');
    const reasoningBox = document.getElementById('ai-reasoning-output');
    const progressText = document.getElementById('orchestrator-progress-text');
    const progressBar = document.getElementById('orchestrator-progress-bar');

    const agentSteps = [
      {
        id: 'node-severity',
        name: 'Severity Agent',
        statusText: '✓ COMPLETE',
        resultText: `${req.severityScore}/100 • ${req.priorityCode} ${req.priorityClass}`,
        log: `🧠 Severity Agent: Assessed vital risk (${req.vitalRisk}). Score: ${req.severityScore}/100 • Priority: ${req.priorityCode} ${req.priorityClass}.`
      },
      {
        id: 'node-traffic',
        name: 'Traffic Agent',
        statusText: '✓ COMPLETE',
        resultText: 'Perambur: Heavy (18 km/h)',
        log: '🚦 Traffic Agent: Live corridor congestion assessed. Perambur corridor average speed 18 km/h.'
      },
      {
        id: 'node-prediction',
        name: 'Prediction Agent',
        statusText: '✓ COMPLETE',
        resultText: 'Forecast: +14% buildup',
        log: '📈 Prediction Agent: 10-min forecast indicates growing bottleneck along arterial spine.'
      },
      {
        id: 'node-hospital',
        name: 'Hospital Agent',
        statusText: '✓ COMPLETE',
        resultText: `${hosp.shortName} (${req.hospitalMode === 'AUTO' ? 'AI Match' : 'Manual'})`,
        log: `🏥 Hospital Agent: Locked ${hosp.name} (${req.hospitalMode === 'AUTO' ? 'Facility match: Trauma + ICU' : 'Operator Selected'}).`
      },
      {
        id: 'node-route',
        name: 'Route Agent',
        statusText: '✓ COMPLETE',
        resultText: `${hosp.routeName.split('—')[0]} (${hosp.eta})`,
        log: `🧭 Route Agent: Computed fastest feasible route — ${hosp.routeName} (${hosp.distance}, ${hosp.eta}).`
      },
      {
        id: 'node-safety',
        name: 'Safety Agent',
        statusText: '✓ COMPLETE',
        resultText: 'Validated (0 Hazards)',
        log: '🛡️ Safety Agent: Validated turn geometries, road width, and active construction clearance.'
      },
      {
        id: 'node-signal',
        name: 'Signal Agent',
        statusText: '✓ COMPLETE',
        resultText: `${hosp.signalsCount} Priority Junctions`,
        log: `⚡ Signal Agent: Identified ${hosp.signalsCount} synchronized intersections for Green Wave pre-emption.`
      }
    ];

    for (let i = 0; i < agentSteps.length; i++) {
      const step = agentSteps[i];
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

      // Step-specific visual updates
      if (step.id === 'node-route' && window.TacticalMapManager) {
        window.TacticalMapManager.loadActiveRoute(hosp, req.vehicleId);
      }
    }

    // Finalize Pipeline
    this.currentState = 'COMPLETED';
    this.isAnalyzing = false;

    if (progressText) progressText.innerText = '✓ AI RESPONSE PLAN FINALIZED • 7 / 7 AGENTS COMPLETE';
    if (progressBar) progressBar.style.width = '100%';

    if (reasoningBox) {
      reasoningBox.innerHTML = `<span>✓ Multi-agent plan complete: Route ${hosp.routeName.split('—')[0]} to ${hosp.name} (${hosp.eta}, ${hosp.signalsCount} signals). Ready for TMC dispatch.</span><span class="status-dot active-green"></span>`;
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

    this.renderCompletedPlan(req, hosp);
  }

  renderCompletedPlan(req, hosp) {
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
    if (metricEta) metricEta.innerText = hosp.eta;
    if (metricSaved) metricSaved.innerText = `-${hosp.timeSaved}`;
    if (metricHosp) metricHosp.innerHTML = `${hosp.shortName} <span class="badge ${req.hospitalMode === 'AUTO' ? 'badge-success' : 'badge-purple'}" style="font-size:7.5px;">${req.hospitalMode === 'AUTO' ? 'AI MATCH' : 'MANUAL'}</span>`;
    if (metricRoute) metricRoute.innerText = `${hosp.routeName.split('—')[0]} (${hosp.signalsCount} Jcts)`;

    const btnSend = document.getElementById('btn-send-signal-tmc');
    const statusPill = document.getElementById('ems-tmc-status-pill');

    if (req.tmcStatus === 'NOT_SENT') {
      if (btnSend) {
        btnSend.style.display = 'inline-flex';
        btnSend.innerText = 'SEND SIGNAL PRIORITY REQUEST TO TMC ➔';
      }
      if (statusPill) {
        statusPill.className = 'badge badge-warning';
        statusPill.innerText = 'SIGNAL REQUEST READY FOR TMC';
      }
    } else if (req.tmcStatus === 'PENDING_APPROVAL') {
      if (btnSend) btnSend.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-cyan';
        statusPill.innerText = `✓ SENT TO TMC (${req.id}) • PENDING DECISION`;
      }
    } else if (req.tmcStatus === 'APPROVED') {
      if (btnSend) btnSend.style.display = 'none';
      if (statusPill) {
        statusPill.className = 'badge badge-success';
        statusPill.innerText = `🟢 TMC APPROVED (${req.id}) • GREEN WAVE ONLINE`;
      }
    }

    if (window.TacticalMapManager) {
      window.TacticalMapManager.loadActiveRoute(hosp, req.vehicleId);
    }
  }

  handleHospitalChange(mode, hospitalKey = 'cgh') {
    const req = window.UrbanFlowStore.currentEmsRequest;
    req.hospitalMode = mode;
    req.selectedHospitalKey = mode === 'MANUAL' ? hospitalKey : window.UrbanFlowStore.computeAutoHospital(req);
    const hosp = window.UrbanFlowStore.getHospitalData(req.selectedHospitalKey);
    req.destinationHospital = hosp;

    // Update Hospital Node in Pipeline
    const hospNode = document.getElementById('node-hospital');
    if (hospNode) {
      const rt = hospNode.querySelector('.pipeline-node-result');
      if (rt) rt.innerText = `${hosp.shortName} (${mode === 'AUTO' ? 'AI Match' : 'Manual'})`;
    }

    // Update Route Node in Pipeline
    const routeNode = document.getElementById('node-route');
    if (routeNode) {
      const rt = routeNode.querySelector('.pipeline-node-result');
      if (rt) rt.innerText = `${hosp.routeName.split('—')[0]} (${hosp.eta})`;
    }

    // Update Signal Node in Pipeline
    const sigNode = document.getElementById('node-signal');
    if (sigNode) {
      const rt = sigNode.querySelector('.pipeline-node-result');
      if (rt) rt.innerText = `${hosp.signalsCount} Priority Junctions`;
    }

    // Re-render plan & map
    this.renderCompletedPlan(req, hosp);
  }

  handleSendSignalToTmc() {
    const req = window.UrbanFlowStore.sendSignalRequestToTmc();
    const hosp = req.destinationHospital || window.UrbanFlowStore.getHospitalData('cgh');
    if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();
    this.renderCompletedPlan(req, hosp);

    if (window.TmcController) {
      window.TmcController.renderQueue();
    }
  }

  resetToNewEmergency() {
    this.setIdleState();
  }
}

window.EmergencyServicesWorkflow = new EmergencyServicesWorkflow();
