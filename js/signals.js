/**
 * UrbanFlow AI — Signal Priority Agent (Refined)
 * Coordinates simulated signal pre-emption along emergency corridor.
 */

class SignalPriorityModule {
  constructor() {
    this.container = null;
    this.isPlanApproved = true;
  }

  init(containerId = 'signals-plan-panel') {
    this.container = document.getElementById(containerId);
  }

  render(emergency) {
    if (!this.container || !emergency) return;

    const signals = emergency.signals || [
      { name: 'Jct. 3' }, { name: 'Jct. 5' }, { name: 'Jct. 7' }, { name: 'Jct. 9' }
    ];

    this.container.innerHTML = `
      <div class="panel-header" style="background: transparent; padding: 0 0 4px 0; border: none;">
        <div class="panel-title">
          <span>🚥</span>
          <span>SIGNAL PRIORITY PLAN</span>
        </div>
        <span class="badge ${this.isPlanApproved ? 'badge-success' : 'badge-warning'}">
          ${this.isPlanApproved ? '🟢 SIMULATED EMERGENCY PRIORITY ACTIVE' : 'PENDING APPROVAL'}
        </span>
      </div>

      <div style="font-size: 9.5px; color: var(--text-muted); font-family: var(--font-mono); margin: 2px 0 4px 0;">
        ${signals.length} intersections affected along Route B corridor
      </div>

      <div class="signal-junctions-chips">
        <div class="sig-chip">Jct. 3 — PRIORITY</div>
        <div class="sig-chip">Jct. 5 — PRIORITY</div>
        <div class="sig-chip">Jct. 7 — PRIORITY</div>
        <div class="sig-chip">Jct. 9 — PRIORITY</div>
      </div>

      <div style="display: flex; gap: 6px; margin-top: 6px;">
        <button id="btn-approve-signal" class="btn ${this.isPlanApproved ? 'btn-outline' : 'btn-success'}" style="flex: 1.5; font-size: 10px; padding: 5px 8px;">
          ${this.isPlanApproved ? '✓ PLAN APPROVED' : 'APPROVE SIMULATED SIGNAL PLAN'}
        </button>
        <button id="btn-modify-signal" class="btn btn-outline" style="flex: 1; font-size: 10px; padding: 5px 8px;">
          MODIFY
        </button>
      </div>
    `;

    const btnApprove = this.container.querySelector('#btn-approve-signal');
    const btnModify = this.container.querySelector('#btn-modify-signal');

    if (btnApprove) {
      btnApprove.addEventListener('click', () => {
        this.isPlanApproved = true;
        if (window.AudioEngine) window.AudioEngine.playGreenWaveChirp();
        this.render(emergency);
      });
    }

    if (btnModify) {
      btnModify.addEventListener('click', () => {
        this.isPlanApproved = false;
        this.render(emergency);
      });
    }
  }
}

window.SignalPriorityModule = new SignalPriorityModule();
