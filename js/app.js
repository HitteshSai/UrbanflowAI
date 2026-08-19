/**
 * UrbanFlow AI — Master Router, Theme Manager & Lifecycle Controller
 */

class ThemeManager {
  constructor() {
    this.theme = localStorage.getItem('urbanflow-theme') || 'dark';
  }

  init() {
    this.applyTheme(this.theme);
    this.bindThemeButtons();
  }

  applyTheme(theme) {
    this.theme = theme;
    localStorage.setItem('urbanflow-theme', theme);
    document.body.setAttribute('data-theme', theme);

    // Update all theme toggle buttons
    const btns = document.querySelectorAll('.btn-theme-toggle');
    btns.forEach(b => {
      b.innerHTML = theme === 'dark' ? '☾' : '☀';
      b.title = theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme';
    });

    // Notify Map Manager
    if (window.TacticalMapManager) {
      window.TacticalMapManager.setTheme(theme);
    }
  }

  toggleTheme() {
    const nextTheme = this.theme === 'dark' ? 'light' : 'dark';
    if (window.AudioEngine) window.AudioEngine.playBlip();
    this.applyTheme(nextTheme);
  }

  bindThemeButtons() {
    document.querySelectorAll('.btn-theme-toggle').forEach(b => {
      b.addEventListener('click', () => this.toggleTheme());
    });
  }
}

class AppRouter {
  constructor() {
    this.currentView = 'splash';
  }

  init() {
    this.bindNavigation();
    this.showView('splash');

    // Global resize handler to keep Leaflet maps responsive
    window.addEventListener('resize', () => {
      if (window.TacticalMapManager) {
        window.TacticalMapManager.resizeMaps();
      }
    });
  }

  showView(viewName) {
    this.currentView = viewName;
    document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));

    const target = document.getElementById(viewName.startsWith('screen-') || viewName.startsWith('view-') ? viewName : `screen-${viewName}`);
    if (target) {
      target.classList.add('active');
    }

    if (viewName === 'view-emergency-services') {
      if (window.EmergencyServicesWorkflow) {
        window.EmergencyServicesWorkflow.init();
      }
      setTimeout(() => {
        if (window.TacticalMapManager && window.TacticalMapManager.emsMap) {
          window.TacticalMapManager.emsMap.invalidateSize();
        }
      }, 150);
    } else if (viewName === 'view-tmc') {
      if (window.TmcController) {
        window.TmcController.init();
      }
      setTimeout(() => {
        if (window.TacticalMapManager && window.TacticalMapManager.tmcMap) {
          window.TacticalMapManager.tmcMap.invalidateSize();
        }
      }, 150);
    }
  }

  bindNavigation() {
    // 1. Splash -> Login
    const btnEnter = document.getElementById('btn-splash-enter');
    if (btnEnter) {
      btnEnter.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('screen-login');
      });
    }

    // 2. Login -> Emergency Services
    const btnEms = document.getElementById('btn-select-ems');
    if (btnEms) {
      btnEms.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('view-emergency-services');
      });
    }

    // 3. Login -> TMC Console
    const btnTmc = document.getElementById('btn-select-tmc');
    if (btnTmc) {
      btnTmc.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('view-tmc');
      });
    }

    // 4. Back to Splash from Login
    const btnBackSplash = document.getElementById('btn-back-splash');
    if (btnBackSplash) {
      btnBackSplash.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('screen-splash');
      });
    }

    // 5. Logout Buttons (Return to Role Login)
    const btnLogoutEms = document.getElementById('btn-logout-ems');
    if (btnLogoutEms) {
      btnLogoutEms.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('screen-login');
      });
    }

    const btnLogoutTmc = document.getElementById('btn-logout-tmc');
    if (btnLogoutTmc) {
      btnLogoutTmc.addEventListener('click', () => {
        if (window.AudioEngine) window.AudioEngine.playBlip();
        this.showView('screen-login');
      });
    }
  }
}

window.ThemeManager = new ThemeManager();
window.AppRouter = new AppRouter();

document.addEventListener('DOMContentLoaded', () => {
  window.ThemeManager.init();
  window.AppRouter.init();
});
