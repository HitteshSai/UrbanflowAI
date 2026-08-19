/**
 * UrbanFlow AI — 7-Agent Status & Orchestration Engine
 * Coordinates and renders status of all 7 specialized agents.
 */

class AgentsStatusModule {
  constructor() {
    this.container = null;
  }

  init(containerId = 'multi-agent-status-panel') {
    this.container = document.getElementById(containerId);
  }

  render(emergency) {
    if (!this.container) return;

    const agents = [
      { id: 'traffic', name: 'Traffic Agent', icon: '🚦', class: '', summary: '✓ Traffic analyzed (Corridor clear)' },
      { id: 'prediction', name: 'Prediction Agent', icon: '📈', class: '', summary: '✓ 10-min dynamic forecast ready' },
      { id: 'route', name: 'Route Agent', icon: '🧭', class: '', summary: '✓ Route B selected (6.4 km)' },
      { id: 'safety', name: 'Safety Agent', icon: '🛡️', class: 'agent-safety', summary: '✓ Route safety validated' },
      { id: 'signals', name: 'Signal Agent', icon: '⚡', class: 'agent-signals', summary: '✓ 4 priority junctions synced' },
      { id: 'severity', name: 'Severity Agent', icon: '🧠', class: 'agent-severity', summary: `✓ Score: ${emergency.severityScore || 92}/100 (${emergency.priorityCode || 'P1'})` },
      { id: 'hospital', name: 'Hospital Agent', icon: '🏥', class: 'agent-hospital', summary: `✓ ${emergency.hospitalName ? emergency.hospitalName.split(' ')[0] : 'Chennai'} matched` }
    ];

    this.container.innerHTML = `
      <div class="panel-header" style="background: transparent; padding: 0 0 6px 0; border: none;">
        <div class="panel-title">
          <span>🤖</span>
          <span>AI AGENT STATUS (7 SPECIALIZED AGENTS)</span>
        </div>
        <span class="badge badge-cyan">ORCHESTRATOR ONLINE</span>
      </div>

      <div class="agents-grid-list">
        ${agents.map(a => `
          <div class="agent-status-row">
            <div class="agent-identity">
              <div class="agent-icon-box ${a.class}">${a.icon}</div>
              <span class="agent-name-text">${a.name}</span>
            </div>
            <div class="agent-summary-pill">${a.summary}</div>
          </div>
        `).join('')}
      </div>

      <button id="btn-open-orchestrator" class="orchestrator-banner-btn">
        <div style="display: flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 11px; font-weight: 800;">
          <span>⚡</span>
          <span>VIEW MULTI-AGENT ORCHESTRATION PIPELINE</span>
        </div>
        <span style="font-family: var(--font-mono); font-size: 11px; color: var(--cyan-primary);">EXPAND ➔</span>
      </button>
    `;

    // Hook Orchestrator Modal trigger
    const btnOpen = this.container.querySelector('#btn-open-orchestrator');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        if (window.OrchestratorVisualizer) {
          window.OrchestratorVisualizer.openModal();
        }
      });
    }
  }
}

window.AgentsStatusModule = new AgentsStatusModule();
