/* ==========================================================================
   SCREEN 11: Reports (Dynamic — Reflects Real Session Tenders & Product Master)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.reports = {
  activeTab: 'tender-wise',

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, fmtCurrency, statusBadge } = window.TMS.Components;
    const tabs = [
      { id: 'tender-wise', label: 'Tender-wise Reports' },
      { id: 'award-tracking', label: 'Awarded vs. Lost Outcomes' },
      { id: 'customer-wise', label: 'Customer-wise Reports' },
      { id: 'matching', label: 'Product Matching Reports' },
      { id: 'unmatched', label: 'Unmatched / Missing PIP Reports' },
      { id: 'price-history', label: 'Price Modification History' },
      { id: 'export-history', label: 'Export History' }
    ];

    const totalPipeline = state.tenders.reduce((s, t) => s + (t.value || 0), 0);
    const totalLines = state.lineItems.length;
    const matchedLines = state.lineItems.filter(i => i.status === 'Matched').length;
    const matchRate = totalLines ? ((matchedLines / totalLines) * 100).toFixed(1) + '%' : '—';

    let tabBody = '';
    if (this.activeTab === 'tender-wise') {
      tabBody = state.tenders.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Tender ID</th><th>Customer</th><th>Line Items</th><th>Unmatched</th><th>Tender Value</th><th>Award Outcome</th><th>Status</th></tr></thead>
            <tbody>
              ${state.tenders.map(t => `
                <tr>
                  <td class="mono" style="font-weight:600;">${escapeHtml(t.id)}</td>
                  <td>${escapeHtml(t.customerName)}</td>
                  <td class="tabular-nums">${t.lineCount}</td>
                  <td class="tabular-nums">${t.unmatchedCount}</td>
                  <td class="tabular-nums" style="font-weight:600;">${t.value ? fmtCurrency(t.value) : '—'}</td>
                  <td>${statusBadge(t.awardOutcome || 'Pending Outcome')}</td>
                  <td>${statusBadge(t.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No tenders recorded yet.</p></div>`;
    } else if (this.activeTab === 'award-tracking') {
      tabBody = state.awardTracking.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Tender ID</th><th>Customer</th><th>Submitted Date</th><th>Quoted Lines</th><th>Awarded Lines</th><th>Lost Lines</th><th>Awarded Value</th><th>Outcome</th></tr></thead>
            <tbody>
              ${state.awardTracking.map(a => `
                <tr>
                  <td class="mono" style="font-weight:600;">${escapeHtml(a.tenderId)}</td>
                  <td>${escapeHtml(a.customer)}</td>
                  <td class="tabular-nums">${escapeHtml(a.submittedDate)}</td>
                  <td class="tabular-nums">${a.quotedLines}</td>
                  <td class="tabular-nums" style="color:var(--color-success-700); font-weight:600;">${a.awardedLines}</td>
                  <td class="tabular-nums" style="color:var(--color-error-700); font-weight:600;">${a.lostLines}</td>
                  <td class="tabular-nums" style="font-weight:600;">${fmtCurrency(a.awardedValue)}</td>
                  <td>${statusBadge(a.outcome)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No post-submission award outcomes recorded yet.</p></div>`;
    } else if (this.activeTab === 'customer-wise') {
      tabBody = state.customers.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Customer</th><th>Code</th><th>Category</th><th>Saved Templates</th><th>Total Tenders</th></tr></thead>
            <tbody>
              ${state.customers.map(c => `
                <tr>
                  <td style="font-weight:600;">${escapeHtml(c.name)}</td>
                  <td class="mono">${escapeHtml(c.code)}</td>
                  <td><span class="badge badge-navy">Category ${escapeHtml(c.category || 'A')}</span></td>
                  <td>${c.templates.length}</td>
                  <td class="tabular-nums">${c.totalTenders}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No customers created yet. Add customers in Customer Management to view customer-wise reports.</p></div>`;
    } else if (this.activeTab === 'matching') {
      const reviewCnt = state.lineItems.filter(i => i.status === 'Manual Review' || i.status === 'Multiple Matches').length;
      const unmatchedCnt = state.lineItems.filter(i => i.status === 'Unmatched').length;
      tabBody = `
        <div style="padding:20px;">
          <div class="kpi-grid kpi-grid-4">
            <div class="kpi-card"><span class="kpi-label">Matched Lines</span><div class="kpi-value" style="color:var(--color-success-700);">${matchedLines}</div></div>
            <div class="kpi-card"><span class="kpi-label">Manual Review / Multiple</span><div class="kpi-value">${reviewCnt}</div></div>
            <div class="kpi-card"><span class="kpi-label">Unmatched Lines</span><div class="kpi-value" style="color:var(--color-error-700);">${unmatchedCnt}</div></div>
            <div class="kpi-card"><span class="kpi-label">Match Rate</span><div class="kpi-value">${matchRate}</div></div>
          </div>
          <p style="color:var(--color-text-muted); font-size:13px; margin:0;">Matching runs directly against the ${state.products.length.toLocaleString()} SKUs loaded from <code>New Microsoft Excel Worksheet.xlsx</code>.</p>
        </div>
      `;
    } else if (this.activeTab === 'unmatched') {
      const unmatched = state.lineItems.filter(i => i.status === 'Unmatched' || i.status === 'Manual Review');
      tabBody = unmatched.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Tender ID</th><th>Customer SKU</th><th>Customer Description</th><th>Qty</th><th>Status</th></tr></thead>
            <tbody>
              ${unmatched.map(u => `
                <tr class="row-unmatched">
                  <td class="mono">${escapeHtml(state.activeTenderId || '—')}</td>
                  <td class="mono" style="font-weight:600;">${escapeHtml(u.custCode)}</td>
                  <td>${escapeHtml(u.custName)}</td>
                  <td class="tabular-nums">${u.qty}</td>
                  <td>${statusBadge(u.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No unmatched or review-flagged products in the current workspace.</p></div>`;
    } else if (this.activeTab === 'price-history') {
      tabBody = state.priceModifications.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Tender ID</th><th>BNS Code</th><th>Master Price</th><th>Old Price</th><th>New Final Price</th><th>Modified By</th><th>Reason</th></tr></thead>
            <tbody>
              ${state.priceModifications.map(p => `
                <tr>
                  <td class="tabular-nums" style="color:var(--color-text-muted);">${escapeHtml(p.date)}</td>
                  <td class="mono">${escapeHtml(p.tenderId)}</td>
                  <td class="mono" style="font-weight:600;">${escapeHtml(p.productCode)}</td>
                  <td class="tabular-nums">${fmtCurrency(p.masterPrice)}</td>
                  <td class="tabular-nums">${fmtCurrency(p.oldPrice)}</td>
                  <td class="tabular-nums" style="font-weight:700; color:var(--color-navy-800);">${fmtCurrency(p.newPrice)}</td>
                  <td>${escapeHtml(p.user)}</td>
                  <td style="color:var(--color-text-secondary);">${escapeHtml(p.reason)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No price modifications recorded yet.</p></div>`;
    } else {
      tabBody = state.exportHistory.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Exported At</th><th>Tender ID</th><th>Customer</th><th>Exported Filename</th><th>Format Preserved</th><th>Exported By</th><th>Value</th></tr></thead>
            <tbody>
              ${state.exportHistory.map(e => `
                <tr>
                  <td class="tabular-nums">${escapeHtml(e.date)}</td>
                  <td class="mono">${escapeHtml(e.tenderId)}</td>
                  <td>${escapeHtml(e.customer)}</td>
                  <td class="mono" style="font-weight:600;">${escapeHtml(e.fileName)}</td>
                  <td><span class="badge badge-success">${escapeHtml(e.formatPreserved)}</span></td>
                  <td>${escapeHtml(e.exportedBy)}</td>
                  <td class="tabular-nums" style="font-weight:600;">${fmtCurrency(e.value)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><p>No tender exports recorded yet.</p></div>`;
    }

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Reports &amp; Audit Analytics</h1>
          <p class="page-subtitle">Live reporting across tenders, customers, BNS Product Master matching, price edits, and exports.</p>
        </div>
      </div>

      <div class="kpi-grid kpi-grid-4">
        <div class="kpi-card"><span class="kpi-label">Tender Pipeline Value</span><div class="kpi-value">${fmtCurrency(totalPipeline)}</div><div class="kpi-meta">${state.tenders.length} tender(s)</div></div>
        <div class="kpi-card"><span class="kpi-label">Product Master SKUs</span><div class="kpi-value">${state.products.length.toLocaleString()}</div><div class="kpi-meta">Real Excel catalog loaded</div></div>
        <div class="kpi-card"><span class="kpi-label">Price Modifications</span><div class="kpi-value">${state.priceModifications.length}</div><div class="kpi-meta">Logged in session</div></div>
        <div class="kpi-card"><span class="kpi-label">Exports Logged</span><div class="kpi-value">${state.exportHistory.length}</div><div class="kpi-meta">Audit trail ready</div></div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">Customer Tender Volume</h3>
            <p class="card-subtitle">Comparison of processed tenders by created customer</p>
          </div>
        </div>
        <div class="card-body">
          ${state.customers.length ? `
            <svg viewBox="0 0 700 140" style="width:100%; height:auto; display:block;" role="img" aria-label="Customer Tender Volume Chart">
              ${state.customers.map((c, idx) => {
                const y = 12 + idx * 25;
                const barW = Math.max(8, (c.totalTenders / 10) * 420);
                return `
                  <text x="0" y="${y + 13}" font-size="11.5" font-weight="500" fill="#334155">${escapeHtml(c.name)}</text>
                  <rect x="200" y="${y}" width="420" height="16" rx="4" fill="#F1F5F9"/>
                  <rect x="200" y="${y}" width="${barW}" height="16" rx="4" fill="${idx % 2 === 0 ? '#142D4E' : '#2563EB'}"/>
                  <text x="${208 + barW}" y="${y + 12}" font-size="11.5" font-weight="600" fill="#0F172A">${c.totalTenders} tender(s)</text>
                `;
              }).join('')}
            </svg>
          ` : `<div style="padding:18px; text-align:center; color:var(--color-text-muted); font-size:13px;">Add customers in Customer Management to populate customer-wise tender volume charts.</div>`}
        </div>
      </div>

      <div class="card">
        <div class="tabs-bar">
          ${tabs.map(t => `
            <button class="tab-btn ${this.activeTab === t.id ? 'active' : ''}" data-report-tab="${t.id}">${t.label}</button>
          `).join('')}
        </div>
        ${tabBody}
      </div>
    `;
  },

  bind(app) {
    document.querySelectorAll('[data-report-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.reportTab;
        app.render();
      });
    });
  }
};
