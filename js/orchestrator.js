/**
 * UrbanFlow AI — AI Orchestrator Visualizer
 * Renders the multi-agent pipeline flowchart showing execution dependencies
 * and live data flow between the 7 specialized agents.
 */

class OrchestratorVisualizer {
  constructor() {
    this.modal = null;
  }

  init() {
    this.modal = document.getElementById('orchestrator-modal');
  }

  openModal() {
    if (!this.modal) this.modal = document.getElementById('orchestrator-modal');
    if (this.modal) {
      this.modal.classList.add('open');
      if (window.AudioEngine) window.AudioEngine.playRadarSweep();
    }
  }

  closeModal() {
    if (this.modal) {
      this.modal.classList.remove('open');
    }
  }
}

window.OrchestratorVisualizer = new OrchestratorVisualizer();
