/* ==========================================================================
   TMS Enterprise — Router & Client-Side State Store
   Clean start: only real Product Master data pre-loaded; customers & tenders start empty.
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.App = (function () {
  const data = window.TMS.MockData;
  const STORAGE_KEY = 'bns_tms_workspace_v1';
  const PRODUCT_MASTER_STORAGE_KEY = 'bns_tms_product_master_v1';
  const IDB_NAME = 'bns_tms_db';
  const IDB_STORE = 'master_data';
  const IDB_PIP_KEY = 'pip_master_v1';
  const IDB_PRODUCT_KEY = 'product_master_v1';

  function normalizeRawPipRows(raw) {
    if (!Array.isArray(raw)) return [];
    const byPip = new Map();
    for (let i = 0; i < raw.length; i++) {
      const r = raw[i];
      let pipCode = '';
      let bnsCode = '';
      let category = '';
      let description = '';
      if (Array.isArray(r)) {
        pipCode = String(r[0] || '').trim();
        bnsCode = String(r[1] || '').trim();
        category = String(r[2] || '').trim();
        description = String(r[3] || '').trim();
      } else if (r && typeof r === 'object') {
        pipCode = String(r.pipCode || '').trim();
        bnsCode = String(r.bnsCode || '').trim();
        category = String(r.category || '').trim();
        description = String(r.description || '').trim();
      }
      if (!pipCode || !bnsCode) continue;
      byPip.set(pipCode.toUpperCase(), { pipCode, bnsCode, category, description });
    }
    return Array.from(byPip.values());
  }

  const initialPipMaster = normalizeRawPipRows(window.TMS.ExcelPipMaster || []);

  const state = {
    route: 'login',
    isAuthenticated: false,
    currentUser: JSON.parse(JSON.stringify(data.currentUser)),
    users: JSON.parse(JSON.stringify(data.teamUsers || [])),
    rolePermissions: JSON.parse(JSON.stringify(data.defaultRolePermissions || {})),
    activeTenderId: null,
    selectedCustomerId: null,
    selectedCustomerCategory: 'A',
    uploadedWorkbook: null, // { fileName, fileSize, tenderRef, rawArrayBuffer, sheets: [...] }
    activeSheetIdx: 0,
    hasUploadedExcel: false,
    activeTenderWorkbook: null,
    activeTenderSheetIdx: 0,
    columnMappings: {}, // keyed by Excel column header
    tenders: [],
    products: JSON.parse(JSON.stringify(data.productMaster)),
    productMasterSource: {
      fileName: 'New Microsoft Excel Worksheet.xlsx',
      sheetName: 'Sheet1',
      updatedAt: null
    },
    pipMaster: initialPipMaster,
    pipMasterSource: {
      fileName: initialPipMaster.length ? 'Pip Code Master file.xlsx' : 'Not uploaded',
      sheetName: 'Sheet1',
      updatedAt: null
    },
    customers: [],
    lineItems: [],
    activities: [],
    awardTracking: [],
    priceModifications: [],
    exportHistory: []
  };

  let pipToBnsMap = new Map();
  let bnsToPipsMap = new Map();

  function rebuildPipIndexes() {
    pipToBnsMap = new Map();
    bnsToPipsMap = new Map();
    const list = state.pipMaster || [];
    for (let i = 0; i < list.length; i++) {
      const rec = list[i];
      const pipKey = String(rec.pipCode || '').trim().toUpperCase();
      const bnsKey = String(rec.bnsCode || '').trim().toUpperCase();
      if (!pipKey || !bnsKey) continue;
      pipToBnsMap.set(pipKey, rec);
      let arr = bnsToPipsMap.get(bnsKey);
      if (!arr) {
        arr = [];
        bnsToPipsMap.set(bnsKey, arr);
      }
      arr.push(rec);
    }
  }
  rebuildPipIndexes();

  function openMasterDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    });
  }

  async function idbGet(key) {
    const db = await openMasterDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbSet(key, val) {
    const db = await openMasterDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || req.error);
    });
  }

  function serializeWorkbook(wb) {
    if (!wb) return null;
    return {
      fileName: wb.fileName,
      fileSize: wb.fileSize,
      tenderRef: wb.tenderRef,
      submitted: Boolean(wb.submitted),
      sheets: wb.sheets
    };
  }

  function saveState() {
    try {
      const payload = {
        isAuthenticated: state.isAuthenticated,
        currentUser: state.currentUser,
        users: state.users,
        rolePermissions: state.rolePermissions,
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
        uploadedWorkbook: serializeWorkbook(state.uploadedWorkbook),
        activeTenderWorkbook: serializeWorkbook(state.activeTenderWorkbook),
        activeTenderSheetIdx: state.activeTenderSheetIdx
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
      if (saved.activeTenderWorkbook && saved.activeTenderWorkbook.sheets) {
        state.activeTenderWorkbook = saved.activeTenderWorkbook;
        state.activeTenderSheetIdx = typeof saved.activeTenderSheetIdx === 'number' ? saved.activeTenderSheetIdx : 0;
      }
      if (typeof saved.isAuthenticated === 'boolean') state.isAuthenticated = saved.isAuthenticated;
      if (saved.currentUser && typeof saved.currentUser === 'object' && saved.currentUser.email) {
        state.currentUser = saved.currentUser;
        if (String(state.currentUser.email).toLowerCase() === 'tushar.patil@bnsgroup.co.uk') {
          state.currentUser.name = data.currentUser.name;
          state.currentUser.email = data.currentUser.email;
        }
      }
      if (Array.isArray(saved.users) && saved.users.length) {
        const defaultAdmin = (data.teamUsers || [])[0];
        const migrated = saved.users
          .filter(u => u && u.role !== 'Commercial Approver')
          .map(u => {
            if (String(u.email || '').toLowerCase() === 'tushar.patil@bnsgroup.co.uk' && defaultAdmin) {
              return { ...u, name: defaultAdmin.name, email: defaultAdmin.email, initials: defaultAdmin.initials };
            }
            return u;
          });
        (data.teamUsers || []).forEach(du => {
          if (!migrated.some(u => u && String(u.email || '').toLowerCase() === String(du.email || '').toLowerCase())) {
            migrated.unshift(JSON.parse(JSON.stringify(du)));
          }
        });
        state.users = migrated;
      }
      if (state.currentUser && state.currentUser.role === 'Commercial Approver') {
        state.isAuthenticated = false;
      }
      if (saved.rolePermissions && typeof saved.rolePermissions === 'object') {
        const defaults = JSON.parse(JSON.stringify(data.defaultRolePermissions || {}));
        const merged = {};
        Object.keys(defaults).forEach(role => {
          const savedRole = saved.rolePermissions[role] || {};
          const cleanSaved = {};
          Object.keys(defaults[role]).forEach(k => {
            if (typeof savedRole[k] === 'boolean') cleanSaved[k] = savedRole[k];
          });
          merged[role] = { ...defaults[role], ...cleanSaved };
        });
        state.rolePermissions = merged;
      }
      // Strip any legacy saved template arrays or deadlines from persisted records
      (state.customers || []).forEach(c => {
        if (c && 'templates' in c) delete c.templates;
      });
      (state.tenders || []).forEach(t => {
        if (t && 'deadline' in t) delete t.deadline;
      });
    } catch (e) {
      // Ignore corrupt saved state
    }

    try {
      const pmRaw = localStorage.getItem(PRODUCT_MASTER_STORAGE_KEY);
      if (pmRaw) {
        const pmSaved = JSON.parse(pmRaw);
        if (pmSaved && Array.isArray(pmSaved.products)) {
          state.products = pmSaved.products;
          if (pmSaved.source && typeof pmSaved.source === 'object') {
            state.productMasterSource = {
              fileName: pmSaved.source.fileName || 'Uploaded Product Master.xlsx',
              sheetName: pmSaved.source.sheetName || 'Sheet1',
              updatedAt: pmSaved.source.updatedAt || null
            };
          }
        }
      }
    } catch (e) {
      // Ignore corrupt saved product master
    }
  }

  function saveProductMaster() {
    const payload = {
      source: state.productMasterSource,
      products: state.products
    };
    try {
      localStorage.setItem(PRODUCT_MASTER_STORAGE_KEY, JSON.stringify(payload));
      return { ok: true };
    } catch (err) {
      idbSet(IDB_PRODUCT_KEY, payload).catch(() => { });
      return { ok: false, error: err && err.message ? err.message : 'Storage quota exceeded' };
    }
  }

  async function savePipMaster() {
    rebuildPipIndexes();
    try {
      await idbSet(IDB_PIP_KEY, {
        source: state.pipMasterSource,
        records: state.pipMaster
      });
      return { ok: true, storage: 'indexeddb' };
    } catch (err) {
      return { ok: false, storage: 'memory', error: err && err.message ? err.message : 'IndexedDB save failed' };
    }
  }

  async function hydrateMastersFromDb() {
    let changed = false;
    try {
      if (!localStorage.getItem(PRODUCT_MASTER_STORAGE_KEY)) {
        const savedPm = await idbGet(IDB_PRODUCT_KEY);
        if (savedPm && Array.isArray(savedPm.products)) {
          state.products = savedPm.products;
          if (savedPm.source) state.productMasterSource = savedPm.source;
          changed = true;
        }
      }
    } catch (e) { /* ignore */ }

    try {
      const savedPip = await idbGet(IDB_PIP_KEY);
      if (savedPip && Array.isArray(savedPip.records)) {
        state.pipMaster = savedPip.records;
        if (savedPip.source && typeof savedPip.source === 'object') {
          state.pipMasterSource = {
            fileName: savedPip.source.fileName || 'Uploaded PIP Master.xlsx',
            sheetName: savedPip.source.sheetName || 'Sheet1',
            updatedAt: savedPip.source.updatedAt || null
          };
        }
        rebuildPipIndexes();
        changed = true;
      }
    } catch (e) { /* ignore */ }

    if (changed) {
      render();
    }
  }

  function getRouteFromHash() {
    const h = (window.location.hash || '').replace(/^#\/?/, '').trim();
    if (h === 'dashboard') return 'customers';
    if (h && window.TMS.Screens[h]) return h;
    return 'login';
  }

  function hasPermission(permKey) {
    if (!state.currentUser) return false;
    if (state.currentUser.role === 'Admin') return true;
    const rolePerms = state.rolePermissions && state.rolePermissions[state.currentUser.role];
    return Boolean(rolePerms && rolePerms[permKey]);
  }

  function canAccessRoute(route) {
    if (route === 'login') return true;
    if (!state.isAuthenticated) return false;
    switch (route) {
      case 'customers':
      case 'dashboard':
        return hasPermission('manage_customers');
      case 'upload-tender':
      case 'product-mapping':
        return hasPermission('upload_map');
      case 'product-matching':
        return hasPermission('match_products');
      case 'tenders':
        return hasPermission('upload_map') || hasPermission('match_products') || hasPermission('edit_price') || hasPermission('approve_tender') || hasPermission('export_approved');
      case 'tender-processing':
        return hasPermission('edit_price') || hasPermission('match_products') || hasPermission('approve_tender') || hasPermission('export_approved');
      case 'tender-review':
        return hasPermission('upload_map') || hasPermission('match_products') || hasPermission('edit_price') || hasPermission('approve_tender') || hasPermission('export_approved');
      case 'product-master':
        return hasPermission('product_master');
      case 'pip-master':
        return hasPermission('pip_master');
      case 'settings':
        return true;
      default:
        return true;
    }
  }

  function getDefaultRouteForUser() {
    const candidates = ['customers', 'upload-tender', 'tenders', 'product-master', 'pip-master', 'settings'];
    return candidates.find(r => canAccessRoute(r)) || 'settings';
  }

  function loginWithCredentials(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPwd = String(password || '');
    const user = (state.users || []).find(u => String(u.email || '').trim().toLowerCase() === cleanEmail);
    if (!user || user.password !== cleanPwd) {
      return { ok: false, error: 'Invalid BNS work email or password.' };
    }
    if (user.status && user.status !== 'Active') {
      return { ok: false, error: 'This user account is currently inactive. Contact Admin.' };
    }
    user.lastActive = 'Online now';
    state.currentUser = {
      name: user.name,
      initials: user.initials || user.name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase(),
      email: user.email,
      role: user.role,
      title: user.title || user.role,
      department: user.department || 'BNS Group',
      phone: user.phone || ''
    };
    state.isAuthenticated = true;
    const nextRoute = getDefaultRouteForUser();
    if (nextRoute === 'settings' && !hasPermission('manage_users')) {
      window.TMS.Screens.settings.activeSection = 'profile';
    }
    navigate(nextRoute);
    return { ok: true, user: state.currentUser };
  }

  function logout() {
    state.isAuthenticated = false;
    navigate('login');
  }

  function navigate(route, opts = {}) {
    if (route !== 'login' && !state.isAuthenticated) {
      route = 'login';
    }
    if (!window.TMS.Screens[route] || route === 'dashboard') {
      route = route === 'login' ? 'login' : getDefaultRouteForUser();
    }
    if (opts.settingsTab) {
      window.TMS.Screens.settings.activeSection = opts.settingsTab;
    }
    if (route === 'upload-tender' && state.uploadedWorkbook && state.uploadedWorkbook.submitted) {
      state.uploadedWorkbook = null;
      state.hasUploadedExcel = false;
      state.activeSheetIdx = 0;
      state.columnMappings = {};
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

  function renderAccessDeniedHtml(route) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml } = window.TMS.Components;
    const homeRoute = getDefaultRouteForUser();
    return `
      <div class="card">
        <div class="empty-state" style="padding:56px 24px;">
          <div class="empty-state-icon" style="color:var(--color-warning-700);">${icon('shield', 28)}</div>
          <h4>Access Restricted for ${escapeHtml(state.currentUser ? state.currentUser.role : 'Current Role')}</h4>
          <p>Your account (<strong>${escapeHtml(state.currentUser ? state.currentUser.name : '')}</strong>) does not currently have permission to open <code>${escapeHtml(route)}</code>. Contact Admin (<strong>Tushar Patel</strong>) under <strong>Settings → Roles &amp; Permissions</strong> to enable this right.</p>
          <button class="btn btn-primary" data-nav="${homeRoute}">Go to Permitted Workspace</button>
        </div>
      </div>
    `;
  }

  function render() {
    if (state.route !== 'login' && !state.isAuthenticated) {
      state.route = 'login';
    }
    saveState();
    const root = document.getElementById('app-root');
    const screen = window.TMS.Screens[state.route] || window.TMS.Screens.customers;

    if (state.route === 'login') {
      root.innerHTML = screen.render(state);
      if (screen.bind) screen.bind(api);
      return;
    }

    const allowed = canAccessRoute(state.route);
    const screenHtml = allowed ? screen.render(state) : renderAccessDeniedHtml(state.route);
    root.innerHTML = window.TMS.Shell.renderShell(state, screenHtml, { hasPermission, canAccessRoute });
    window.TMS.Shell.bindShellEvents(api);
    bindNavLinks(root);
    if (allowed && screen.bind) screen.bind(api);
  }

  function init() {
    loadState();
    state.route = state.isAuthenticated ? getRouteFromHash() : 'login';
    if (state.isAuthenticated && state.route === 'login') {
      state.route = getDefaultRouteForUser();
    }
    window.addEventListener('beforeunload', saveState);
    window.addEventListener('hashchange', () => {
      const next = getRouteFromHash();
      if (next !== state.route) {
        state.route = next;
        render();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        window.TMS.Components.closeModal();
      }
    });

    document.addEventListener('click', () => {
      ['profile-popover', 'customer-suggest-menu'].forEach(id => {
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
    hydrateMastersFromDb();
  }

  const api = {
    state,
    navigate,
    render,
    bindNavLinks,
    saveState,
    saveProductMaster,
    savePipMaster,
    rebuildPipIndexes,
    getPipToBnsMap: () => pipToBnsMap,
    getBnsToPipsMap: () => bnsToPipsMap,
    hasPermission,
    canAccessRoute,
    getDefaultRouteForUser,
    loginWithCredentials,
    logout
  };

  return { init, ...api };
})();

document.addEventListener('DOMContentLoaded', window.TMS.App.init);
