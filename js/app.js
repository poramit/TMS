/* ==========================================================================
   TMS Enterprise — Router & Client-Side State Store
   Clean start: only real Product Master data pre-loaded; customers & tenders start empty.
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.App = (function () {
  const data = window.TMS.MockData;
  const STORAGE_KEY = 'bns_tms_workspace_v1';

  const state = {
    route: 'login',
    activeTenderId: null,
    selectedCustomerId: null,
    selectedCustomerCategory: 'A',
    uploadedWorkbook: null, // { fileName, fileSize, tenderRef, rawArrayBuffer, sheets: [...] }
    activeSheetIdx: 0,
    hasUploadedExcel: false,
    columnMappings: {}, // keyed by Excel column header
    tenders: [],
    products: JSON.parse(JSON.stringify(data.productMaster)),
    customers: [],
    lineItems: [],
    activities: [],
    awardTracking: [],
    priceModifications: [],
    exportHistory: []
  };

  function serializeWorkbook(wb) {
    if (!wb) return null;
    return {
      fileName: wb.fileName,
      fileSize: wb.fileSize,
      tenderRef: wb.tenderRef,
      sheets: wb.sheets
    };
  }

  function saveState() {
    try {
      const payload = {
        activeTenderId: state.activeTenderId,
        selectedCustomerId: state.selectedCustomerId,
        selectedCustomerCategory: state.selectedCustomerCategory,
        activeSheetIdx: state.activeSheetIdx,
        hasUploadedExcel: state.hasUploadedExcel,
        columnMappings: state.columnMappings,
        tenders: state.tenders,
        customers: state.customers,
        lineItems: state.lineItems,
        activities: state.activities,
        awardTracking: state.awardTracking,
        priceModifications: state.priceModifications,
        exportHistory: state.exportHistory,
        uploadedWorkbook: serializeWorkbook(state.uploadedWorkbook)
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (quotaErr) {
        // If a large uploaded workbook hits storage quota, still persist core records
        payload.uploadedWorkbook = null;
        payload.hasUploadedExcel = false;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      }
    } catch (e) {
      // Ignore storage failures (e.g., restricted private mode)
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      if (Array.isArray(saved.customers)) state.customers = saved.customers;
      if (Array.isArray(saved.tenders)) state.tenders = saved.tenders;
      if (Array.isArray(saved.lineItems)) state.lineItems = saved.lineItems;
      if (Array.isArray(saved.activities)) state.activities = saved.activities;
      if (Array.isArray(saved.awardTracking)) state.awardTracking = saved.awardTracking;
      if (Array.isArray(saved.priceModifications)) state.priceModifications = saved.priceModifications;
      if (Array.isArray(saved.exportHistory)) state.exportHistory = saved.exportHistory;
      if (saved.activeTenderId !== undefined) state.activeTenderId = saved.activeTenderId;
      if (saved.selectedCustomerId !== undefined) state.selectedCustomerId = saved.selectedCustomerId;
      if (saved.selectedCustomerCategory) state.selectedCustomerCategory = saved.selectedCustomerCategory;
      if (typeof saved.activeSheetIdx === 'number') state.activeSheetIdx = saved.activeSheetIdx;
      if (saved.columnMappings && typeof saved.columnMappings === 'object') state.columnMappings = saved.columnMappings;
      if (saved.uploadedWorkbook && saved.uploadedWorkbook.sheets) {
        state.uploadedWorkbook = saved.uploadedWorkbook;
        state.hasUploadedExcel = Boolean(saved.hasUploadedExcel);
      }
    } catch (e) {
      // Ignore corrupt saved state
    }
  }

  function getRouteFromHash() {
    const h = (window.location.hash || '').replace(/^#\/?/, '').trim();
    if (h === 'dashboard') return 'customers';
    if (h && window.TMS.Screens[h]) return h;
    return 'login';
  }

  function navigate(route, opts = {}) {
    if (!window.TMS.Screens[route] || route === 'dashboard') route = 'customers';
    if (opts.settingsTab) {
      window.TMS.Screens.settings.activeSection = opts.settingsTab;
    }
    state.route = route;
    if (window.location.hash !== '#' + route) {
      window.location.hash = '#' + route;
    }
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function bindNavLinks(root = document) {
    root.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = el.dataset.nav;
        const settingsTab = el.dataset.settingsTab;
        navigate(target, { settingsTab });
      });
    });
  }

  function render() {
    saveState();
    const root = document.getElementById('app-root');
    const screen = window.TMS.Screens[state.route] || window.TMS.Screens.customers;

    if (state.route === 'login') {
      root.innerHTML = screen.render(state);
      if (screen.bind) screen.bind(api);
      return;
    }

    const screenHtml = screen.render(state);
    root.innerHTML = window.TMS.Shell.renderShell(state, screenHtml);
    window.TMS.Shell.bindShellEvents(api);
    bindNavLinks(root);
    if (screen.bind) screen.bind(api);
  }

  function init() {
    loadState();
    state.route = getRouteFromHash();
    window.addEventListener('beforeunload', saveState);
    window.addEventListener('hashchange', () => {
      const next = getRouteFromHash();
      if (next !== state.route) {
        state.route = next;
        render();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        const search = document.getElementById('global-search-input');
        if (search) {
          e.preventDefault();
          search.focus();
        }
      }
      if (e.key === 'Escape') {
        window.TMS.Components.closeModal();
      }
    });

    document.addEventListener('click', () => {
      ['profile-popover', 'global-search-dropdown', 'customer-suggest-menu'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    });

    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) window.TMS.Components.closeModal();
      });
    }

    render();
  }

  const api = { state, navigate, render, bindNavLinks, saveState };

  return { init, ...api };
})();

document.addEventListener('DOMContentLoaded', window.TMS.App.init);
