/* ==========================================================================
   SCREEN 2: Dashboard (Dynamic Counts — Clean Start with Real Product Master)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.dashboard = {
  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { fmtCurrency, escapeHtml, statusBadge } = window.TMS.Components;

    const totalTenders = state.tenders.length;
    const pendingTenders = state.tenders.filter(t => ['Pending Upload', 'Mapping Required'].includes(t.status)).length;
    const inProgress = state.tenders.filter(t => ['Matching in Progress', 'Pending Review'].includes(t.status)).length;
    const completedTenders = state.tenders.filter(t => ['Approved', 'Exported'].includes(t.status)).length;
    const unmatchedLive = state.lineItems.filter(i => i.status === 'Unmatched').length;

    const totalProducts = state.products.length;
    const activeProducts = state.products.filter(p => p.active !== false && p.status === 'Active').length;

    const statusCounts = [
      { label: 'Completed / Exported', count: completedTenders, color: '#16A34A' },
      { label: 'Matching & Pricing', count: state.tenders.filter(t => t.status === 'Matching in Progress').length, color: '#2563EB' },
      { label: 'Pending Review', count: state.tenders.filter(t => t.status === 'Pending Review').length, color: '#142D4E' },
      { label: 'Column Mapping Required', count: pendingTenders, color: '#D97706' },
      { label: 'Returned', count: state.tenders.filter(t => t.status === 'Returned').length, color: '#DC2626' }
    ];

    const monthlyStats = window.TMS.MockData.monthlyStats.map((m, idx) =>
      idx === 5 ? { ...m, received: totalTenders, completed: completedTenders } : m
    );
    const maxVal = Math.max(...monthlyStats.map(m => m.received), 10);

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">BNS Group — Tender &amp; Pricing Dashboard</h1>
          <p class="page-subtitle">BNS Product Master loaded (${totalProducts.toLocaleString()} SKUs). Create customers with Category A/B/C and upload tender sheets to begin.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" data-nav="customers">${icon('users', 15)} Customer Management</button>
          <button class="btn btn-secondary" data-nav="product-master">${icon('database', 15)} BNS Product Master</button>
          <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender</button>
        </div>
      </div>

      <!-- 5 Summary KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card clickable" data-nav="tenders">
          <div class="kpi-top">
            <span class="kpi-label">Total Tenders</span>
            <span class="kpi-icon navy">${icon('fileText', 17)}</span>
          </div>
          <div class="kpi-value">${totalTenders}</div>
          <div class="kpi-meta">${totalTenders ? 'Active in workspace' : 'No tenders uploaded yet'}</div>
        </div>

        <div class="kpi-card clickable" data-nav="customers">
          <div class="kpi-top">
            <span class="kpi-label">Customers</span>
            <span class="kpi-icon blue">${icon('users', 17)}</span>
          </div>
          <div class="kpi-value">${state.customers.length}</div>
          <div class="kpi-meta">${state.customers.length ? 'Category A / B / C configured' : 'Create from Customer Mgmt'}</div>
        </div>

        <div class="kpi-card clickable" data-nav="product-master">
          <div class="kpi-top">
            <span class="kpi-label">BNS Product Master</span>
            <span class="kpi-icon green">${icon('database', 17)}</span>
          </div>
          <div class="kpi-value">${totalProducts.toLocaleString()}</div>
          <div class="kpi-meta"><span class="kpi-delta-up">${activeProducts.toLocaleString()} active</span> SKUs loaded</div>
        </div>

        <div class="kpi-card clickable" data-nav="tender-processing">
          <div class="kpi-top">
            <span class="kpi-label">In Progress / Completed</span>
            <span class="kpi-icon amber">${icon('clock', 17)}</span>
          </div>
          <div class="kpi-value">${inProgress} / ${completedTenders}</div>
          <div class="kpi-meta">Processing &amp; approved</div>
        </div>

        <div class="kpi-card clickable ${unmatchedLive ? 'highlight-warn' : ''}" data-nav="product-matching">
          <div class="kpi-top">
            <span class="kpi-label">Unmatched Products</span>
            <span class="kpi-icon red">${icon('alertTriangle', 17)}</span>
          </div>
          <div class="kpi-value">${unmatchedLive}</div>
          <div class="kpi-meta">${unmatchedLive ? '<span class="kpi-delta-err">Needs BNS Code</span>' : 'No pending unmatched lines'}</div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="dashboard-grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Monthly Tender Statistics</h3>
              <p class="card-subtitle">Tenders uploaded vs. completed &amp; exported</p>
            </div>
            <div style="display:flex; align-items:center; gap:14px; font-size:12px; color:var(--color-text-secondary);">
              <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:10px; height:10px; border-radius:2px; background:#142D4E;"></span> Received</span>
              <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:10px; height:10px; border-radius:2px; background:#2563EB;"></span> Completed</span>
            </div>
          </div>
          <div class="card-body">
            <svg viewBox="0 0 560 210" style="width:100%; height:auto; display:block;" role="img" aria-label="Monthly Tender Statistics Bar Chart">
              ${[0, 5, 10].map(val => {
                const y = 175 - (val / maxVal) * 145;
                return `
                  <line x1="36" y1="${y}" x2="545" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3"/>
                  <text x="28" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748B">${val}</text>
                `;
              }).join('')}

              ${monthlyStats.map((m, idx) => {
                const groupX = 56 + idx * 82;
                const hRec = (m.received / maxVal) * 145;
                const hComp = (m.completed / maxVal) * 145;
                return `
                  <g>
                    <rect x="${groupX}" y="${175 - hRec}" width="22" height="${Math.max(2, hRec)}" rx="4" fill="#142D4E"></rect>
                    <rect x="${groupX + 26}" y="${175 - hComp}" width="22" height="${Math.max(2, hComp)}" rx="4" fill="#2563EB"></rect>
                    <text x="${groupX + 11}" y="${175 - hRec - 5}" text-anchor="middle" font-size="10" font-weight="600" fill="#142D4E">${m.received}</text>
                    <text x="${groupX + 37}" y="${175 - hComp - 5}" text-anchor="middle" font-size="10" font-weight="600" fill="#2563EB">${m.completed}</text>
                    <text x="${groupX + 24}" y="196" text-anchor="middle" font-size="11.5" font-weight="500" fill="#475569">${m.month}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Tender Status Overview</h3>
              <p class="card-subtitle">Live distribution across workflow stages (${totalTenders} total)</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-nav="reports">Reports</button>
          </div>
          <div class="card-body">
            <div class="status-bar-list">
              ${statusCounts.map(s => {
                const pct = totalTenders ? Math.round((s.count / totalTenders) * 100) : 0;
                return `
                  <div class="status-bar-row">
                    <div class="status-bar-meta">
                      <span style="font-weight:500; color:var(--color-text-primary);">${s.label}</span>
                      <span class="tabular-nums" style="font-weight:600; color:var(--color-text-secondary);">${s.count} <span style="font-weight:400; color:var(--color-text-muted);">(${pct}%)</span></span>
                    </div>
                    <div class="status-progress-track">
                      <div class="status-progress-fill" style="width:${pct}%; background:${s.color};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Row: Recent Tenders + Recent Activities -->
      <div class="dashboard-grid-bottom">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Tenders</h3>
              <p class="card-subtitle">Tenders uploaded in this session</p>
            </div>
            <button class="btn btn-secondary btn-sm" data-nav="tenders">Manage All</button>
          </div>
          ${state.tenders.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tender ID</th>
                    <th>Customer</th>
                    <th>Lines</th>
                    <th>Est. Value</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${state.tenders.slice(0, 5).map(t => `
                    <tr>
                      <td>
                        <div style="font-weight:600; color:var(--color-navy-800);" class="mono">${escapeHtml(t.id)}</div>
                        <div style="font-size:11.5px; color:var(--color-text-muted);">${escapeHtml(t.reference)}</div>
                      </td>
                      <td>${escapeHtml(t.customerName)}</td>
                      <td class="tabular-nums">${t.lineCount}</td>
                      <td class="tabular-nums" style="font-weight:600;">${t.value ? fmtCurrency(t.value) : '—'}</td>
                      <td>${statusBadge(t.status)}</td>
                      <td><button class="btn btn-secondary btn-sm" data-open-tender="${escapeHtml(t.id)}">Open</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="empty-state" style="padding:36px 20px;">
              <div class="empty-state-icon">${icon('fileText', 22)}</div>
              <h4>No Tenders Uploaded Yet</h4>
              <p>Create a customer and upload an Excel tender workbook to see live tender processing here.</p>
              <button class="btn btn-primary btn-sm" data-nav="upload-tender">${icon('upload', 14)} Upload First Tender</button>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Activities</h3>
              <p class="card-subtitle">Live audit feed for customers, uploads &amp; approvals</p>
            </div>
          </div>
          ${state.activities.length ? `
            <div class="activity-list">
              ${state.activities.slice(0, 6).map(a => `
                <div class="activity-item">
                  <div class="activity-dot" style="background:var(--color-blue-100); color:var(--color-blue-700);">
                    ${icon(a.icon || 'fileText', 15)}
                  </div>
                  <div style="flex:1; min-width:0;">
                    <div style="font-size:13px; font-weight:500; color:var(--color-text-primary);">${escapeHtml(a.title)}</div>
                    <div style="font-size:12px; color:var(--color-text-muted); margin-top:2px;">${escapeHtml(a.meta)}</div>
                  </div>
                  <span style="font-size:11.5px; color:var(--color-text-subtle); white-space:nowrap;">${a.time}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:36px 20px;">
              <div class="empty-state-icon">${icon('clock', 22)}</div>
              <h4>No Activity Yet</h4>
              <p>Actions such as creating customers, uploading tenders, and approving quotes will appear here.</p>
            </div>
          `}
        </div>
      </div>
    `;
  },

  bind(app) {
    document.querySelectorAll('[data-open-tender]').forEach(btn => {
      btn.addEventListener('click', () => {
        app.state.activeTenderId = btn.dataset.openTender;
        app.navigate('tender-processing');
      });
    });
  }
};
