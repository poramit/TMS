/* ==========================================================================
   SCREEN 7: Tender Processing Table
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['tender-processing'] = {
  uiState: {
    search: '',
    status: 'All',
    sortKey: 'sr',
    sortDir: 'asc',
    page: 1,
    pageSize: 7,
    editingSr: null
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, fmtCurrency, statusBadge, renderWorkflowStepper } = window.TMS.Components;
    const ui = this.uiState;

    if (!state.lineItems.length) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">Tender Processing &amp; Target Rework</h1>
            <p class="page-subtitle">Review matched BNS Codes, compare Group A/B/C prices, and adjust Final Tender Prices.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender Excel</button>
          </div>
        </div>
        ${renderWorkflowStepper(4)}
        <div class="card">
          <div class="empty-state" style="padding:56px 24px;">
            <div class="empty-state-icon">${icon('fileText', 26)}</div>
            <h4>No Active Tender Lines</h4>
            <p>Upload and map a customer Excel tender first to populate the Tender Processing Table.</p>
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender</button>
          </div>
        </div>
      `;
    }

    const filtered = state.lineItems.filter(item => {
      const q = ui.search.toLowerCase();
      const matchQ = !q || item.custCode.toLowerCase().includes(q) || item.custName.toLowerCase().includes(q) || (item.compCode && item.compCode.toLowerCase().includes(q)) || (item.compName && item.compName.toLowerCase().includes(q));
      const matchS = ui.status === 'All' || item.status === ui.status;
      return matchQ && matchS;
    });

    const sorted = [...filtered].sort((a, b) => {
      const va = a[ui.sortKey];
      const vb = b[ui.sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return ui.sortDir === 'asc' ? va - vb : vb - va;
      }
      return ui.sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });

    const totalPages = Math.max(1, Math.ceil(sorted.length / ui.pageSize));
    if (ui.page > totalPages) ui.page = totalPages;
    const startIdx = (ui.page - 1) * ui.pageSize;
    const pageRows = sorted.slice(startIdx, startIdx + ui.pageSize);

    const totalMasterVal = state.lineItems.reduce((s, r) => s + r.qty * r.masterPrice, 0);
    const totalFinalVal = state.lineItems.reduce((s, r) => s + r.qty * r.finalPrice, 0);
    const unmatchedCount = state.lineItems.filter(r => r.status === 'Unmatched').length;

    const activeCat = state.selectedCustomerCategory || 'A';
    const canEditPrice = window.TMS.App && window.TMS.App.hasPermission ? window.TMS.App.hasPermission('edit_price') : true;
    const canMatch = window.TMS.App && window.TMS.App.hasPermission ? window.TMS.App.hasPermission('match_products') : true;

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Tender Processing &amp; Target Rework — <span class="mono">${escapeHtml(state.activeTenderId)}</span></h1>
          <p class="page-subtitle">Showing <strong>Category ${activeCat}</strong> pricing from BNS Product Master. Compare against Target Price and edit <strong>Final Tender Price</strong> inline.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" data-nav="product-matching">${icon('gitCompare', 14)} Matching View</button>
          <button class="btn btn-primary" data-nav="tender-review">Review &amp; Approve ${icon('arrowRight', 15)}</button>
        </div>
      </div>

      ${renderWorkflowStepper(4)}

      ${window.TMS.Components.renderCustomerContextStrip(state, `${state.lineItems.length} Line Items`)}

      ${unmatchedCount > 0 ? `
        <div class="alert alert-warning" style="margin-bottom:16px; justify-content:space-between; align-items:center; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${icon('alertTriangle', 18)}
            <span><strong>${unmatchedCount} Unmatched Product(s) Highlighted:</strong> Rows highlighted in red have no BNS Code or Final Tender Price assigned.</span>
          </div>
          <button class="btn btn-warning-outline btn-sm" id="filter-unmatched-quick">Show Unmatched Only</button>
        </div>
      ` : ''}

      <div class="card">
        <div class="filter-bar">
          <div class="filter-group">
            <div class="search-field">
              <span class="search-field-icon">${icon('search', 14)}</span>
              <input type="text" id="proc-search" placeholder="Search PIP Code, BNS Code, or product..." value="${escapeHtml(ui.search)}">
            </div>
            <select id="proc-status-filter" class="filter-select" aria-label="Filter status">
              ${['All', 'Matched', 'Unmatched', 'Multiple Matches', 'Manual Review'].map(s => `<option value="${s}" ${ui.status === s ? 'selected' : ''}>Status: ${s}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex; align-items:center; gap:16px; font-size:12.5px;">
            <span style="color:var(--color-text-muted);">BNS Best Price Basis: <strong class="tabular-nums">${fmtCurrency(totalMasterVal)}</strong></span>
            <span style="color:var(--color-navy-800); background:var(--color-blue-50); padding:4px 10px; border-radius:6px; border:1px solid var(--color-blue-100);">
              Final Tender Total: <strong class="tabular-nums">${fmtCurrency(totalFinalVal)}</strong>
            </span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort-col="sr">Sr. No. ${icon('sort', 11)}</th>
                <th>PIP Code</th>
                <th>Product Description</th>
                <th class="sortable" data-sort-col="qty">Qty ${icon('sort', 11)}</th>
                <th>Pack Size</th>
                <th>BNS Code</th>
                <th>BNS Master Product</th>
                <th class="sortable" data-sort-col="masterPrice">BNS Best Price ${icon('sort', 11)}</th>
                <th class="sortable" data-sort-col="finalPrice">Final Tender Price ${icon('sort', 11)}</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.map(row => {
      const isEditing = ui.editingSr === row.sr;
      const rowCls = row.status === 'Unmatched' ? 'row-unmatched' : row.status === 'Manual Review' ? 'row-review' : '';
      const diffPct = row.masterPrice > 0 && row.finalPrice > 0
        ? (((row.finalPrice - row.masterPrice) / row.masterPrice) * 100).toFixed(1)
        : null;
      return `
                  <tr class="${rowCls}">
                    <td class="tabular-nums" style="font-weight:600;">${row.sr}</td>
                    <td class="mono" style="font-weight:600; color:${row.custCode.includes('No PIP') ? 'var(--color-warning-700)' : 'inherit'};">${escapeHtml(row.custCode)}</td>
                    <td style="max-width:200px;">${escapeHtml(row.custName)}</td>
                    <td class="tabular-nums" style="font-weight:600;">${row.qty}</td>
                    <td>${escapeHtml(row.unit)}</td>
                    <td>
                      ${row.compCode ? `<span class="mono" style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(row.compCode)}</span>` : `<span class="badge badge-error">Unassigned</span>`}
                    </td>
                    <td style="max-width:200px;">${row.compName ? escapeHtml(row.compName) : `<span style="color:var(--color-error-700); font-size:12px;">Requires BNS Code mapping</span>`}</td>
                    <td>
                      <div class="price-master-ref">${row.masterPrice > 0 ? fmtCurrency(row.masterPrice) : '—'}</div>
                      ${row.targetPrice ? `<div style="font-size:11px; color:var(--color-warning-700);">Target: ${fmtCurrency(row.targetPrice)}</div>` : ''}
                    </td>
                    <td>
                      ${isEditing ? `
                        <div style="display:flex; align-items:center; gap:5px;">
                          <input type="number" step="0.01" id="inline-price-input" class="form-control tabular-nums" style="width:98px; height:30px; font-size:13px;" value="${row.finalPrice}">
                          <button class="btn btn-success btn-sm" id="save-inline-price" data-sr="${row.sr}" style="padding:0 8px;">${icon('check', 13)}</button>
                        </div>
                      ` : `
                        <div style="display:flex; align-items:center; gap:6px;">
                          <span class="price-final-box">
                            ${row.finalPrice > 0 ? fmtCurrency(row.finalPrice) : '£0.00'}
                          </span>
                          ${diffPct !== null && Number(diffPct) !== 0 ? `
                            <span class="price-delta-tag ${Number(diffPct) > 0 ? 'price-delta-up' : 'price-delta-down'}">
                              ${Number(diffPct) > 0 ? '+' : ''}${diffPct}%
                            </span>
                          ` : ''}
                        </div>
                      `}
                    </td>
                    <td>${statusBadge(row.status)}</td>
                    <td>
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="btn btn-secondary btn-sm" data-edit-price="${row.sr}" ${canEditPrice ? '' : 'disabled title="Requires Edit Final Tender Prices permission"'} title="${canEditPrice ? 'Edit Final Tender Price' : 'Requires Edit Final Tender Prices permission'}">
                          ${icon('edit', 13)} Edit Price
                        </button>
                        <button class="btn btn-ghost btn-sm" data-remap-row="${row.sr}" ${canMatch ? '' : 'disabled title="Requires Match Tender Products permission"'} title="${canMatch ? 'Change Dmd Nm' : 'Requires Match Tender Products permission'}">
                          ${icon('gitCompare', 13)} Change Mapping
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
    }).join('')}
            </tbody>
          </table>
        </div>

        <div class="table-pagination">
          <span>Showing <strong>${sorted.length ? startIdx + 1 : 0}–${Math.min(startIdx + ui.pageSize, sorted.length)}</strong> of <strong>${sorted.length}</strong> line items</span>
          <div class="pagination-btns">
            <button class="page-btn" id="proc-prev-page" ${ui.page <= 1 ? 'disabled' : ''}>Prev</button>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
              <button class="page-btn ${p === ui.page ? 'active' : ''}" data-proc-page="${p}">${p}</button>
            `).join('')}
            <button class="page-btn" id="proc-next-page" ${ui.page >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;
  },

  bind(app) {
    const ui = this.uiState;

    const searchEl = document.getElementById('proc-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        ui.search = searchEl.value;
        ui.page = 1;
        app.render();
        const el = document.getElementById('proc-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
    }

    const statusEl = document.getElementById('proc-status-filter');
    if (statusEl) {
      statusEl.addEventListener('change', () => { ui.status = statusEl.value; ui.page = 1; app.render(); });
    }

    const quickUnmatched = document.getElementById('filter-unmatched-quick');
    if (quickUnmatched) {
      quickUnmatched.addEventListener('click', () => { ui.status = 'Unmatched'; ui.page = 1; app.render(); });
    }

    document.querySelectorAll('[data-sort-col]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sortCol;
        if (ui.sortKey === key) ui.sortDir = ui.sortDir === 'asc' ? 'desc' : 'asc';
        else { ui.sortKey = key; ui.sortDir = 'asc'; }
        app.render();
      });
    });

    document.querySelectorAll('[data-proc-page]').forEach(btn => {
      btn.addEventListener('click', () => { ui.page = Number(btn.dataset.procPage); app.render(); });
    });
    const prev = document.getElementById('proc-prev-page');
    const next = document.getElementById('proc-next-page');
    if (prev) prev.addEventListener('click', () => { ui.page = Math.max(1, ui.page - 1); app.render(); });
    if (next) next.addEventListener('click', () => { ui.page += 1; app.render(); });

    // Inline Price Editing
    document.querySelectorAll('[data-edit-price]').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.editingSr = Number(btn.dataset.editPrice);
        app.render();
        const inp = document.getElementById('inline-price-input');
        if (inp) inp.focus();
      });
    });

    const saveBtn = document.getElementById('save-inline-price');
    const inlineInp = document.getElementById('inline-price-input');
    const commitPrice = () => {
      if (!saveBtn || !inlineInp) return;
      const sr = Number(saveBtn.dataset.sr);
      const val = parseFloat(inlineInp.value);
      const row = app.state.lineItems.find(r => r.sr === sr);
      if (row && !isNaN(val) && val >= 0) {
        const oldPrice = row.finalPrice;
        row.finalPrice = val;
        app.state.priceModifications.unshift({
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          tenderId: app.state.activeTenderId || 'TND-NEW',
          productCode: row.compCode || row.custCode,
          masterPrice: row.masterPrice,
          oldPrice,
          newPrice: val,
          user: (app.state.currentUser && app.state.currentUser.name) || window.TMS.MockData.currentUser.name,
          reason: 'Inline Tender Processing adjustment'
        });
        ui.editingSr = null;
        window.TMS.Components.showToast('Final Tender Price updated', `Sr. #${sr} set to ${window.TMS.Components.fmtCurrency(val)}.`, 'success');
        app.render();
      }
    };
    if (saveBtn) saveBtn.addEventListener('click', commitPrice);
    if (inlineInp) {
      inlineInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') commitPrice();
        if (e.key === 'Escape') { ui.editingSr = null; app.render(); }
      });
    }

    // Reuse Product Master Picker
    document.querySelectorAll('[data-remap-row]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.TMS.Screens['product-matching'].openProductPicker(app, Number(btn.dataset.remapRow));
      });
    });
  }
};
