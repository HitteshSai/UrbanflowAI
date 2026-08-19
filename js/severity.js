/**
 * UrbanFlow AI — Severity Agent Module (Refined)
 * Answers: "How severe is this emergency & why is it P1?"
 */

class SeverityAgentModule {
  constructor() {
    this.container = null;
  }

  init(containerId = 'severity-agent-panel') {
    this.container = document.getElementById(containerId);
  }

  render(emergency) {
    if (!this.container || !emergency) return;

    const score = emergency.severityScore || 92;
    const priorityClass = emergency.severityClass || 'CRITICAL';
    const priorityCode = emergency.priorityCode || 'P1';

    this.container.innerHTML = `
      <div class="panel-header" style="background: transparent; padding: 0 0 4px 0; border: none;">
        <div class="panel-title">
          <span>🧠</span>
          <span>SEVERITY ASSESSMENT</span>
        </div>
        <span class="badge badge-critical">${priorityCode} — IMMEDIATE RESPONSE</span>
      </div>

      <div class="severity-hero-row">
        <div class="severity-score-badge">
          <span>${score}</span>
          <span style="font-size: 8px; color: var(--text-dim); display: block;">/ 100</span>
        </div>
        <div class="severity-meta-group">
          <span class="severity-class-title">${priorityClass} PRIORITY</span>
          <div class="severity-clinical-facts">
            Patient: <strong style="color: #fca5a5;">${emergency.patientCondition.split('(')[0]}</strong>
          </div>
          <div class="severity-clinical-facts">
            Vital Risk: <strong style="color: var(--red-glow);">${emergency.vitalRisk || 'High (94%)'}</strong> • Public Risk: <strong style="color: var(--amber-glow);">${emergency.publicRisk || 'Moderate'}</strong>
          </div>
        </div>
      </div>
    `;
  }
}

window.SeverityAgentModule = new SeverityAgentModule();
