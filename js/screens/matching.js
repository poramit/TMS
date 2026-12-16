/* ==========================================================================
   SCREEN 6: Product Matching
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['product-matching'] = {
  filterStatus: 'All',

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, statusBadge, renderWorkflowStepper } = window.TMS.Components;

    const items = state.lineItems;
    if (!items.length) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">BNS Product Matching</h1>
            <p class="page-subtitle">Match uploaded tender line items against the ${state.products.length.toLocaleString()} BNS Product Master SKUs.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender Excel</button>
          </div>
        </div>
        ${renderWorkflowStepper(4)}
        <div class="card">
          <div class="empty-state" style="padding:56px 24px;">
            <div class="empty-state-icon">${icon('gitCompare', 26)}</div>
            <h4>No Tender Line Items to Match</h4>
            <p>Upload a customer Excel file and confirm column mapping first to match products against the BNS Product Master.</p>
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender</button>
          </div>
        </div>
      `;
    }
    const counts = {
      All: items.length,
      Matched: items.filter(i => i.status === 'Matched').length,
      Unmatched: items.filter(i => i.status === 'Unmatched').length,
      'Multiple Matches': items.filter(i => i.status === 'Multiple Matches').length,
      'Manual Review': items.filter(i => i.status === 'Manual Review').length
    };

    const filtered = this.filterStatus === 'All' ? items : items.filter(i => i.status === this.filterStatus);

    return `
        <div class="page-header">
        <div>
          <h1 class="page-title">BNS Product Matching — <span class="mono">${escapeHtml(state.activeTenderId)}</span></h1>
          <p class="page-subtitle">Match customer lines against the <strong>BNS Best Price Master</strong> using PIP Code + <code>Dmd Nm</code>, with guided fallback when PIP Code is missing.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" data-nav="product-mapping">${icon('arrowLeft', 14)} Column Mapping</button>
          <button class="btn btn-primary" data-nav="tender-processing">Open Tender Processing Table ${icon('arrowRight', 15)}</button>
        </div>
      </div>

      ${renderWorkflowStepper(4)}

      <!-- Status KPI Strip -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Line Items</span><span class="kpi-icon navy">${icon('layers', 16)}</span></div>
          <div class="kpi-value">${counts.All}</div>
          <div class="kpi-meta">From customer BOQ</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Matched</span><span class="kpi-icon green">${icon('checkCircle', 16)}</span></div>
          <div class="kpi-value">${counts.Matched}</div>
          <div class="kpi-meta">High-confidence SKU match</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Multiple Matches</span><span class="kpi-icon blue">${icon('gitCompare', 16)}</span></div>
          <div class="kpi-value">${counts['Multiple Matches']}</div>
          <div class="kpi-meta">Select preferred variant</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Manual Review</span><span class="kpi-icon amber">${icon('alertTriangle', 16)}</span></div>
          <div class="kpi-value">${counts['Manual Review']}</div>
          <div class="kpi-meta">Verify spec alignment</div>
        </div>
        <div class="kpi-card highlight-warn">
          <div class="kpi-top"><span class="kpi-label">Unmatched</span><span class="kpi-icon red">${icon('alertCircle', 16)}</span></div>
          <div class="kpi-value">${counts.Unmatched}</div>
          <div class="kpi-meta"><span class="kpi-delta-err">Needs manual selection</span></div>
        </div>
      </div>

      <!-- Reference-Style Product Matching Table -->
      <div class="match-card-shell">
        <div class="tabs-bar">
          ${Object.entries(counts).map(([label, cnt]) => `
            <button class="tab-btn ${this.filterStatus === label ? 'active' : ''}" data-match-tab="${label}">
              <span>${label}</span>
              <span class="tab-count">${cnt}</span>
            </button>
          `).join('')}
        </div>

        <div class="match-table-scroll">
          <table class="match-table">
            <thead>
              <tr>
                <th style="width:68px;">Include</th>
                <th>Customer Excel Product</th>
                <th style="text-align:center;">Match to</th>
                <th>BNS Product Master (BNS Code &amp; Name)</th>
                <th>Preview (Cat ${state.selectedCustomerCategory || 'A'} / Stock)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(item => {
                const isMatched = Boolean(item.compCode) && item.status === 'Matched';
                const activeCat = state.selectedCustomerCategory || 'A';
                const tierPrice = activeCat === 'B' ? item.priceB : activeCat === 'C' ? item.priceC : item.priceA;
                return `
                  <tr>
                    <td>
                      <input type="checkbox" class="match-checkbox" ${item.compCode ? 'checked' : ''} data-confirm-match="${item.sr}" aria-label="Include item ${item.sr}">
                    </td>
                    <td>
                      <div class="match-file-pill ${!item.compCode ? 'unrecognized' : ''}" style="max-width:290px;" title="${escapeHtml(item.custName)}">
                        <span class="mono" style="font-size:11.5px; font-weight:700; margin-right:6px;">${escapeHtml(item.custCode)}</span>
                        ${escapeHtml(item.custName)}
                      </div>
                      <div style="font-size:11px; color:var(--color-text-muted); margin-top:4px;">${escapeHtml(item.matchSource || '')} • Qty: ${item.qty}</div>
                    </td>
                    <td class="match-arrow-cell">
                      ${isMatched
                        ? `<span class="match-arrow-ok" title="Matched (${item.confidence}%)">
                             <svg width="36" height="14" viewBox="0 0 36 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="7" x2="33" y2="7"/><polyline points="28 2 34 7 28 12"/></svg>
                           </span>`
                        : `<span class="match-arrow-warn" title="Needs review or unmatched">!</span>`
                      }
                    </td>
                    <td style="min-width:260px;">
                      <div style="display:flex; gap:8px; align-items:center;">
                        <button type="button" class="btn btn-secondary btn-sm" style="flex:1; justify-content:space-between; height:36px; text-align:left;" data-pick-product="${item.sr}">
                          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                            ${item.compCode
                              ? `<strong class="mono">${escapeHtml(item.compCode)}</strong> — ${escapeHtml(item.compName)}`
                              : `<span style="color:var(--color-text-muted);">Search BNS Product Master...</span>`}
                          </span>
                          ${icon('search', 14)}
                        </button>
                        ${item.status !== 'Matched' && item.compCode ? `
                          <button class="btn btn-success btn-sm" data-confirm-match="${item.sr}" title="Confirm Match">
                            ${icon('check', 13)}
                          </button>
                        ` : ''}
                      </div>
                      <div style="font-size:11px; color:var(--color-text-muted); margin-top:4px;">
                        Confidence: <strong>${item.confidence ? item.confidence + '%' : '0%'}</strong>
                      </div>
                    </td>
                    <td>
                      <div class="match-preview-lines tabular-nums">
                        <div><strong>${tierPrice ? window.TMS.Components.fmtCurrency(tierPrice) : '—'}</strong> (Cat ${activeCat})</div>
                        <div style="color:var(--color-text-muted);">Stock: ${item.stock ? Number(item.stock).toLocaleString() : '—'} • ${item.active !== false ? 'Active (Y)' : 'Inactive'}</div>
                      </div>
                    </td>
                    <td>${statusBadge(item.status)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:18px; flex-wrap:wrap; gap:12px;">
        <button class="btn btn-secondary" data-nav="product-mapping">${icon('arrowLeft', 14)} Back to Column Mapping</button>
        <button class="btn btn-primary" data-nav="tender-processing" style="min-width:160px;">
          <span>Continue to Processing</span>
          ${icon('arrowRight', 15)}
        </button>
      </div>
    `;
  },

  openProductPicker(app, srNo) {
    const item = app.state.lineItems.find(i => i.sr === srNo);
    if (!item) return;
    const { escapeHtml, fmtCurrency, openModal, closeModal, showToast, statusBadge } = window.TMS.Components;
    const icon = (n, s) => window.TMS.Icons(n, s);
    const activeCat = app.state.selectedCustomerCategory || 'A';

    openModal({
      title: `Product Selection (BNS Product Master) — ${item.custCode}`,
      size: 'lg',
      bodyHtml: `
        <div class="alert alert-info" style="margin-bottom:14px; justify-content:space-between; align-items:center; flex-wrap:wrap;">
          <div style="display:flex; align-items:flex-start; gap:10px;">
            <div>${icon('fileText', 16)}</div>
            <div>
              <strong>Customer Item:</strong> ${escapeHtml(item.custName)}<br>
              <span style="font-size:12px; color:var(--color-text-secondary);">${escapeHtml(item.custDesc)} • Qty: ${item.qty}</span>
            </div>
          </div>
          <span class="badge badge-navy">Customer Category ${activeCat} Pricing Applied</span>
        </div>
        <div class="search-field" style="margin-bottom:14px;">
          <span class="search-field-icon">${icon('search', 14)}</span>
          <input type="text" id="picker-master-search" placeholder="Search PIP Code, BNS Code, Product Name, or Category across ${app.state.products.length.toLocaleString()} SKUs...">
        </div>
        <div class="table-wrap" style="max-height:360px; overflow-y:auto; border:1px solid var(--color-border); border-radius:8px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>PIP Code</th>
                <th>BNS Code</th>
                <th>Product Name</th>
                <th>Group A</th>
                <th>Group B</th>
                <th>Group C</th>
                <th>Stock</th>
                <th>Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="picker-master-rows"></tbody>
          </table>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" data-modal-close>Cancel</button>`
    });

    const bnsToPipsMap = app.getBnsToPipsMap ? app.getBnsToPipsMap() : new Map();

    const renderRows = (q = '') => {
      const tbody = document.getElementById('picker-master-rows');
      const query = q.trim().toLowerCase();
      const matches = app.state.products.filter(p => {
        if (!query) return true;
        const linkedPips = p.code ? (bnsToPipsMap.get(String(p.code).toUpperCase()) || []) : [];
        return (p.pipCode && p.pipCode.toLowerCase().includes(query)) ||
          (p.code && p.code.toLowerCase().includes(query)) ||
          (p.name && p.name.toLowerCase().includes(query)) ||
          (p.category && p.category.toLowerCase().includes(query)) ||
          linkedPips.some(lp => lp.pipCode && lp.pipCode.toLowerCase().includes(query));
      }).slice(0, 60);

      tbody.innerHTML = matches.map(p => {
        const isActive = p.active !== false && p.status === 'Active';
        const linkedPips = p.code ? (bnsToPipsMap.get(String(p.code).toUpperCase()) || []) : [];
        return `
          <tr>
            <td class="mono" style="font-weight:600;">
              ${escapeHtml(p.pipCode || p.code)}
              ${linkedPips.length ? `<div style="font-size:10.5px; color:var(--color-blue-600); font-weight:500;">+${linkedPips.length} PIP${linkedPips.length > 1 ? 's' : ''}</div>` : ''}
            </td>
            <td class="mono" style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(p.code)}</td>
            <td>
              <div style="font-weight:500;">${escapeHtml(p.name)}</div>
              <div style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(p.category || '')}</div>
            </td>
            <td class="tabular-nums" style="font-weight:${activeCat === 'A' ? '700' : '500'}; ${activeCat === 'A' ? 'background:var(--color-blue-50);' : ''}">${fmtCurrency(p.priceA)}</td>
            <td class="tabular-nums" style="font-weight:${activeCat === 'B' ? '700' : '500'}; ${activeCat === 'B' ? 'background:var(--color-blue-50);' : ''}">${fmtCurrency(p.priceB)}</td>
            <td class="tabular-nums" style="font-weight:${activeCat === 'C' ? '700' : '500'}; ${activeCat === 'C' ? 'background:var(--color-blue-50);' : ''}">${fmtCurrency(p.priceC)}</td>
            <td class="tabular-nums">${Number(p.stock || 0).toLocaleString()}</td>
            <td>${isActive ? statusBadge('Active') : `<span class="badge badge-neutral">Inactive</span>`}</td>
            <td style="text-align:right;">
              <button class="btn btn-primary btn-sm" data-choose-sku="${escapeHtml(p.code)}">Select</button>
            </td>
          </tr>
        `;
      }).join('') || `<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--color-text-muted);">No matching products found.</td></tr>`;

      tbody.querySelectorAll('[data-choose-sku]').forEach(b => {
        b.addEventListener('click', () => {
          const prod = app.state.products.find(p => p.code === b.dataset.chooseSku);
          if (!prod) return;
          const tierPrice = activeCat === 'B' ? prod.priceB : activeCat === 'C' ? prod.priceC : prod.priceA;
          item.compCode = prod.code;
          item.compName = prod.name;
          item.priceA = prod.priceA;
          item.priceB = prod.priceB;
          item.priceC = prod.priceC;
          item.stock = prod.stock;
          item.active = prod.active !== false;
          item.masterPrice = tierPrice;
          item.finalPrice = tierPrice;
          item.confidence = 100;
          item.status = 'Matched';
          item.manualOverride = true;
          closeModal();
          showToast('Product mapped', `${item.custCode} → ${prod.code} (Group ${activeCat}: ${fmtCurrency(tierPrice)}).`, 'success');
          app.render();
        });
      });
    };

    renderRows('');
    const searchEl = document.getElementById('picker-master-search');
    if (searchEl) searchEl.addEventListener('input', () => renderRows(searchEl.value));
  },

  bind(app) {
    document.querySelectorAll('[data-match-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.filterStatus = btn.dataset.matchTab;
        app.render();
      });
    });

    document.querySelectorAll('[data-pick-product]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.openProductPicker(app, Number(btn.dataset.pickProduct));
      });
    });

    document.querySelectorAll('[data-confirm-match]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sr = Number(btn.dataset.confirmMatch);
        const item = app.state.lineItems.find(i => i.sr === sr);
        if (!item) return;
        if (!item.compCode) {
          this.openProductPicker(app, sr);
          return;
        }
        item.status = 'Matched';
        item.confidence = Math.max(item.confidence, 96);
        window.TMS.Components.showToast('Match confirmed', `${item.custCode} marked as Matched.`, 'success');
        app.render();
      });
    });
  }
};
