/* ==========================================================================
   TMS Enterprise — Persistent Application Shell (Sidebar + Top Navigation)
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.Shell = (function () {
  const icon = (name, size, cls) => window.TMS.Icons(name, size, cls);
  const { escapeHtml, openModal, showToast } = window.TMS.Components;

  const NAV_ITEMS = [
    { id: 'customers', label: 'Customer Management', icon: 'users' },
    { id: 'upload-tender', label: 'Upload Tender', icon: 'upload' },
    { id: 'tenders', label: 'Tender Management', icon: 'fileText', badgeKey: 'activeTenders' },
    { id: 'product-master', label: 'BNS Product Master', icon: 'database' },
    { id: 'pip-master', label: 'PIP Code Master', icon: 'link' }
  ];

  const ROUTE_META = {
    'dashboard': { section: 'Overview', title: 'Dashboard', nav: 'dashboard' },
    'tenders': { section: 'Operations', title: 'Tender Management', nav: 'tenders' },
    'upload-tender': { section: 'Tender Workflow', title: 'Upload Tender', nav: 'upload-tender' },
    'product-mapping': { section: 'Tender Workflow', title: 'Dynamic Excel Column Mapping', nav: 'upload-tender' },
    'product-matching': { section: 'Tender Workflow', title: 'Product Matching', nav: 'upload-tender' },
    'tender-processing': { section: 'Tender Workflow', title: 'Tender Processing Table', nav: 'tenders' },
    'tender-review': { section: 'Tender Workflow', title: 'Tender Review & Approval', nav: 'tenders' },
    'product-master': { section: 'Master Data', title: 'BNS Product Master', nav: 'product-master' },
    'pip-master': { section: 'Master Data', title: 'PIP Code Master', nav: 'pip-master' },
    'customers': { section: 'Master Data', title: 'Customer Management', nav: 'customers' },
    'settings': { section: 'Administration', title: 'Settings', nav: 'settings' }
  };

  function renderShell(state, contentHtml, access = null) {
    const user = state.currentUser || window.TMS.MockData.currentUser;
    const meta = ROUTE_META[state.route] || ROUTE_META['customers'];
    const unmatchedCount = state.lineItems.filter(i => i.status === 'Unmatched' || i.status === 'Manual Review').length;
    const activeTenders = state.tenders.length;
    const canRoute = (route) => (access && access.canAccessRoute ? access.canAccessRoute(route) : true);
    const hasPerm = (perm) => (access && access.hasPermission ? access.hasPermission(perm) : true);
    const visibleNavItems = NAV_ITEMS.filter(item => canRoute(item.id));

    const badges = {
      activeTenders: { text: activeTenders, cls: '' },
      unmatched: unmatchedCount > 0 ? { text: unmatchedCount, cls: 'nav-badge-warn' } : null
    };

    return `
      <div class="app-shell">
        <div class="sidebar-backdrop" id="sidebar-backdrop"></div>

        <!-- LEFT SIDEBAR -->
        <aside class="sidebar" id="app-sidebar" aria-label="Primary Navigation">
          <div class="sidebar-brand">
            <div class="brand-lockup" data-nav="customers">
              <div class="brand-mark">
                <img src="assets/bns-logo.jpg" alt="BNS Group Logo" class="brand-logo-img">
              </div>
              <div class="brand-text-wrap">
                <span class="brand-title">BNS Group</span>
                <span class="brand-subtitle">Tender Management</span>
              </div>
            </div>
            <button class="sidebar-close-btn" id="sidebar-close-btn" aria-label="Close navigation">
              ${icon('x', 18)}
            </button>
          </div>

          <div class="sidebar-nav-scroll">
            <div class="sidebar-section-label">Workspace</div>
            <ul class="sidebar-nav">
              ${visibleNavItems.map(item => {
                const isActive = meta.nav === item.id;
                const badge = item.badgeKey ? badges[item.badgeKey] : null;
                return `
                  <li>
                    <button class="nav-item-btn ${isActive ? 'active' : ''}" data-nav="${item.id}">
                      <span class="nav-item-left">
                        ${icon(item.icon, 17)}
                        <span class="nav-item-label">${item.label}</span>
                      </span>
                      ${badge ? `<span class="nav-badge ${badge.cls}">${badge.text}</span>` : ''}
                    </button>
                  </li>
                `;
              }).join('')}
            </ul>
          </div>

          <!-- BOTTOM SIDEBAR -->
          <div class="sidebar-footer">
            <div class="sidebar-user-card" data-nav="settings" data-settings-tab="profile">
              <div class="user-avatar-sm">${escapeHtml(user.initials || 'TP')}</div>
              <div class="sidebar-user-meta">
                <div class="sidebar-user-name">${escapeHtml(user.name)}</div>
                <div class="sidebar-user-role">${escapeHtml(user.role)}${user.title && user.title !== user.role ? ' • ' + escapeHtml(user.title) : ''}</div>
              </div>
            </div>
            <button class="nav-item-btn ${meta.nav === 'settings' ? 'active' : ''}" data-nav="settings">
              <span class="nav-item-left">${icon('settings', 16)}<span>Settings</span></span>
            </button>
            <button class="nav-item-btn" id="btn-help-support">
              <span class="nav-item-left">${icon('help', 16)}<span>Help & Support</span></span>
            </button>
            <button class="nav-item-btn" id="btn-logout">
              <span class="nav-item-left">${icon('logout', 16)}<span>Logout</span></span>
            </button>
          </div>
        </aside>

        <!-- MAIN WORKSPACE -->
        <div class="app-main">
          <!-- TOP NAVIGATION -->
          <header class="topbar">
            <div class="topbar-left">
              <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
                ${icon('menu', 18)}
              </button>
              <nav class="breadcrumb" aria-label="Breadcrumb">
                <span class="breadcrumb-link" data-nav="customers">TMS</span>
                <span>${icon('chevronRight', 13)}</span>
                <span class="breadcrumb-link">${meta.section}</span>
                <span>${icon('chevronRight', 13)}</span>
                <span class="breadcrumb-current">${meta.title}</span>
              </nav>
            </div>

            <div class="topbar-right">
              <div class="global-search-wrap">
                <span class="global-search-icon">${icon('search', 15)}</span>
                <input type="text" id="global-search-input" class="global-search-input" placeholder="Search tenders, SKUs, customers..." autocomplete="off">
                <span class="global-search-kbd">/</span>
                <div class="global-search-dropdown" id="global-search-dropdown"></div>
              </div>

              <!-- User Profile -->
              <div class="popover-anchor">
                <button class="topbar-profile-btn" id="btn-profile-menu">
                  <span class="user-avatar-sm" style="width:28px; height:28px; font-size:11px;">${user.initials}</span>
                  <span class="topbar-profile-name">${escapeHtml(user.name)}</span>
                </button>
                <div class="popover-menu sm" id="profile-popover">
                  <div style="padding:12px 14px; border-bottom:1px solid var(--color-border);">
                    <div style="font-weight:600; font-size:13px;">${escapeHtml(user.name)}</div>
                    <div style="font-size:12px; color:var(--color-text-muted);">${escapeHtml(user.email)}</div>
                  </div>
                  <div style="padding:6px;">
                    <button class="settings-nav-btn" data-nav="settings" data-settings-tab="profile">${icon('user', 15)} User Profile</button>
                    ${hasPerm('manage_users') ? `<button class="settings-nav-btn" data-nav="settings" data-settings-tab="roles">${icon('shield', 15)} Roles &amp; Permissions</button>` : ''}
                    <button class="settings-nav-btn" id="topbar-logout-btn" style="color:var(--color-error-700);">${icon('logout', 15)} Sign Out (Switch User)</button>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <!-- PAGE CONTENT -->
          <main class="page-content">
            ${contentHtml}
          </main>
        </div>
      </div>
    `;
  }

  function bindShellEvents(app) {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');

    const closeDrawer = () => {
      if (sidebar) sidebar.classList.remove('open');
      if (backdrop) backdrop.classList.remove('open');
    };

    const mobileBtn = document.getElementById('mobile-menu-btn');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', () => {
        sidebar.classList.add('open');
        backdrop.classList.add('open');
      });
    }
    const closeBtn = document.getElementById('sidebar-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    // Popovers
    const profBtn = document.getElementById('btn-profile-menu');
    const profPop = document.getElementById('profile-popover');

    if (profBtn && profPop) {
      profBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profPop.classList.toggle('open');
      });
    }

    // Global Search
    const searchInput = document.getElementById('global-search-input');
    const searchDrop = document.getElementById('global-search-dropdown');
    if (searchInput && searchDrop) {
      searchInput.addEventListener('click', (e) => e.stopPropagation());
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          searchDrop.classList.remove('open');
          return;
        }
        const tMatches = app.canAccessRoute('tenders') ? app.state.tenders.filter(t =>
          t.id.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q)
        ).slice(0, 3) : [];
        const pMatches = app.hasPermission('product_master') ? app.state.products.filter(p =>
          p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
        ).slice(0, 3) : [];
        const pipMatches = [];
        if (app.hasPermission('pip_master')) {
          const pipList = app.state.pipMaster || [];
          for (let i = 0; i < pipList.length && pipMatches.length < 3; i++) {
            const r = pipList[i];
            if ((r.pipCode && r.pipCode.toLowerCase().includes(q)) || (r.bnsCode && r.bnsCode.toLowerCase().includes(q))) {
              pipMatches.push(r);
            }
          }
        }
        const cMatches = app.hasPermission('manage_customers') ? app.state.customers.filter(c =>
          c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
        ).slice(0, 2) : [];

        if (!tMatches.length && !pMatches.length && !pipMatches.length && !cMatches.length) {
          searchDrop.innerHTML = `<div style="padding:14px; font-size:12.5px; color:var(--color-text-muted); text-align:center;">No matching tenders, products, PIP codes, or customers.</div>`;
        } else {
          searchDrop.innerHTML = `
            <div style="padding:6px;">
              ${tMatches.map(t => `
                <button class="settings-nav-btn" data-nav="tender-processing" style="justify-content:space-between;">
                  <span><strong>${escapeHtml(t.id)}</strong> — ${escapeHtml(t.customerName)}</span>
                  <span style="font-size:11px; color:var(--color-text-muted);">Tender</span>
                </button>
              `).join('')}
              ${pMatches.map(p => `
                <button class="settings-nav-btn" data-nav="product-master" style="justify-content:space-between;">
                  <span><span class="mono">${escapeHtml(p.code)}</span> — ${escapeHtml(p.name.slice(0, 26))}...</span>
                  <span style="font-size:11px; color:var(--color-text-muted);">Product</span>
                </button>
              `).join('')}
              ${pipMatches.map(r => `
                <button class="settings-nav-btn" data-nav="pip-master" style="justify-content:space-between;">
                  <span><span class="mono">${escapeHtml(r.pipCode)}</span> → <span class="mono">${escapeHtml(r.bnsCode)}</span></span>
                  <span style="font-size:11px; color:var(--color-text-muted);">PIP Code</span>
                </button>
              `).join('')}
              ${cMatches.map(c => `
                <button class="settings-nav-btn" data-nav="customers" style="justify-content:space-between;">
                  <span><strong>${escapeHtml(c.name)}</strong></span>
                  <span style="font-size:11px; color:var(--color-text-muted);">Customer</span>
                </button>
              `).join('')}
            </div>
          `;
          app.bindNavLinks(searchDrop);
        }
        searchDrop.classList.add('open');
      });
    }

    // Help & Support modal
    const helpBtn = document.getElementById('btn-help-support');
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        openModal({
          title: 'Help & Phase 1 UI Prototype Guide',
          bodyHtml: `
            <div class="alert alert-info" style="margin-bottom:14px;">
              <div>${icon('sparkles', 18)}</div>
              <div>
                <strong>Phase 1 — UI/UX Design & Interactive Frontend Prototype</strong><br>
                All screens use realistic sample procurement data. Excel parsing, product matching algorithms, database persistence, and exports are visually simulated for design validation.
              </div>
            </div>
            <h4 style="margin:0 0 8px; font-size:14px;">BNS Group Tender Workflow</h4>
            <ol style="margin:0; padding-left:18px; color:var(--color-text-secondary); line-height:1.7; font-size:13px;">
              <li><strong>Customer Management</strong>: Create customer profiles and assign Category <strong>A</strong>, <strong>B</strong>, or <strong>C</strong> pricing tiers.</li>
              <li><strong>Upload Tender</strong>: Select customer &amp; category first, then upload an <code>.xlsx</code> or <code>.csv</code> tender sheet.</li>
              <li><strong>Dynamic Column Mapping</strong>: Map all columns detected in the uploaded workbook to BNS TMS fields.</li>
              <li><strong>Product Matching</strong>: Match lines against the 2,622 BNS Product Master SKUs using PIP/BNS Code and Product Name.</li>
              <li><strong>Tender Processing &amp; Review</strong>: Adjust Final Tender Prices, approve quotes, and track outcomes.</li>
            </ol>
          `
        });
      });
    }

    // Logout -> Screen 1: Login Page
    const doLogout = () => {
      if (app.logout) app.logout();
      else app.navigate('login');
      showToast('Signed out', 'Returned to Login Page. You can sign in as Admin or Sales Team.', 'info');
    };
    const logoutBtn = document.getElementById('btn-logout');
    const topLogoutBtn = document.getElementById('topbar-logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', doLogout);
    if (topLogoutBtn) topLogoutBtn.addEventListener('click', doLogout);
  }

  return { renderShell, bindShellEvents };
})();
