/**
 * UrbanFlow AI — Hospital Agent Module (Refined)
 * Answers: "Which hospital is best for the patient's condition?"
 * Core Rule: Nearest hospital is not always the best hospital.
 */

class HospitalAgentModule {
  constructor() {
    this.container = null;
  }

  init(containerId = 'hospital-agent-panel') {
    this.container = document.getElementById(containerId);
  }

  async render(emergency) {
    if (!this.container) return;

    this.container.innerHTML = `
      <div class="panel-header" style="background: transparent; padding: 0 0 4px 0; border: none;">
        <div class="panel-title">
          <span>🏥</span>
          <span>HOSPITAL RECOMMENDATION</span>
        </div>
        <span class="badge badge-success">BEST FACILITY MATCH</span>
      </div>

      <div style="display: flex; gap: 6px; margin: 4px 0 6px 0;">
        <span class="badge badge-cyan" style="font-size: 8.5px;">PATIENT: Critical Trauma</span>
        <span class="badge badge-purple" style="font-size: 8.5px;">REQUIRED: Trauma Unit + ICU</span>
      </div>

      <!-- Recommended Hospital -->
      <div class="hospital-rec-box">
        <div class="hospital-rec-title">
          <span>Chennai General Hospital (RGGGH)</span>
          <span class="badge badge-success">✓ RECOMMENDED</span>
        </div>
        <div class="hospital-spec-chips">
          <span>ETA: <strong>12 min</strong></span>
          <span>•</span>
          <span>Dist: <strong>5.8 km</strong></span>
          <span>•</span>
          <span>ICU: <strong>AVAILABLE</strong></span>
          <span>•</span>
          <span>TRAUMA: <strong>AVAILABLE</strong></span>
          <span>•</span>
          <span>CAPACITY: <strong>68%</strong></span>
        </div>
      </div>

      <!-- Alternative Hospital Comparison -->
      <div class="hospital-alt-box">
        <div>
          <strong style="color: var(--text-main);">Stanley Govt Hospital</strong>
          <span style="color: var(--text-dim);"> • 4.2 km (10 min) • ICU: LIMITED</span>
        </div>
        <span style="color: var(--amber-glow); font-size: 8.5px;">✕ Less suitable (High ICU Load)</span>
      </div>
    `;
  }
}

window.HospitalAgentModule = new HospitalAgentModule();
