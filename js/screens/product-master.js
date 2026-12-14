/* ==========================================================================
   SCREEN 8: BNS Product Master (Loaded from New Microsoft Excel Worksheet.xlsx)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['product-master'] = {
  uiState: {
    search: '',
    category: 'All',
    status: 'All',
    page: 1,
    pageSize: 20
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, fmtCurrency, statusBadge } = window.TMS.Components;
    const ui = this.uiState;

    const categories = ['All', ...Array.from(new Set(state.products.map(p => p.category).filter(Boolean))).sort()];
    const filtered = state.products.filter(p => {
      const q = ui.search.toLowerCase();
      const matchQ = !q ||
        (p.pipCode && p.pipCode.toLowerCase().includes(q)) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q));
      const matchC = ui.category === 'All' || p.category === ui.category;
      const isAct = p.active !== false && p.status === 'Active';
      const matchS = ui.status === 'All' || (ui.status === 'Active' ? isAct : !isAct);
      return matchQ && matchC && matchS;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / ui.pageSize));
    if (ui.page > totalPages) ui.page = totalPages;
    const startIdx = (ui.page - 1) * ui.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + ui.pageSize);

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">BNS Product Master</h1>
          <p class="page-subtitle">Loaded from <code>New Microsoft Excel Worksheet.xlsx</code> (${state.products.length.toLocaleString()} SKUs) — PIP Code, BNS Code, Product Name, Group A/B/C Prices, Stock &amp; Active Status.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="btn-upload-master">${icon('upload', 15)} Upload Product Master</button>
          <button class="btn btn-primary" id="btn-add-product">${icon('plus', 15)} Add Product</button>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="filter-group">
            <div class="search-field">
              <span class="search-field-icon">${icon('search', 14)}</span>
              <input type="text" id="pm-search" placeholder="Search PIP Code, BNS Code, Product Name..." value="${escapeHtml(ui.search)}">
            </div>
            <select id="pm-cat-filter" class="filter-select">
              ${categories.map(c => `<option value="${escapeHtml(c)}" ${ui.category === c ? 'selected' : ''}>Category: ${escapeHtml(c)}</option>`).join('')}
            </select>
            <select id="pm-status-filter" class="filter-select">
              <option value="All" ${ui.status === 'All' ? 'selected' : ''}>Active: All</option>
              <option value="Active" ${ui.status === 'Active' ? 'selected' : ''}>Active: Yes (Y)</option>
              <option value="Inactive" ${ui.status === 'Inactive' ? 'selected' : ''}>Active: No (N)</option>
            </select>
          </div>
          <span style="font-size:12.5px; color:var(--color-text-muted);">
            Showing <strong>${filtered.length ? startIdx + 1 : 0}–${Math.min(startIdx + ui.pageSize, filtered.length)}</strong> of <strong>${filtered.length.toLocaleString()}</strong> SKUs
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>PIP Code</th>
                <th>BNS Code</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Group A Price</th>
                <th>Group B Price</th>
                <th>Group C Price</th>
                <th>Stock</th>
                <th>Active</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.map(p => {
                const isActive = p.active !== false && p.status === 'Active';
                return `
                  <tr>
                    <td class="mono" style="font-weight:600;">${escapeHtml(p.pipCode || p.code)}</td>
                    <td class="mono" style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(p.code)}</td>
                    <td style="font-weight:500; min-width:220px;">${escapeHtml(p.name)}</td>
                    <td><span class="badge badge-neutral">${escapeHtml(p.category || '—')}</span></td>
                    <td class="tabular-nums" style="font-weight:600;">${fmtCurrency(p.priceA)}</td>
                    <td class="tabular-nums" style="font-weight:600; color:var(--color-blue-700);">${fmtCurrency(p.priceB)}</td>
                    <td class="tabular-nums" style="font-weight:600; color:var(--color-success-700);">${fmtCurrency(p.priceC)}</td>
                    <td class="tabular-nums">${Number(p.stock || 0).toLocaleString()}</td>
                    <td>${isActive ? statusBadge('Active') : `<span class="badge badge-neutral">Inactive (N)</span>`}</td>
                    <td>
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="icon-btn" title="Edit Product" data-edit-sku="${escapeHtml(p.code)}">${icon('edit', 14)}</button>
                        <button class="icon-btn danger" title="Remove SKU" data-del-sku="${escapeHtml(p.code)}">${icon('trash', 14)}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="table-pagination">
          <span>Page <strong>${ui.page}</strong> of <strong>${totalPages}</strong> (${filtered.length.toLocaleString()} total records)</span>
          <div class="pagination-btns">
            <button class="page-btn" id="pm-first-page" ${ui.page <= 1 ? 'disabled' : ''}>First</button>
            <button class="page-btn" id="pm-prev-page" ${ui.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button class="page-btn active">${ui.page}</button>
            <button class="page-btn" id="pm-next-page" ${ui.page >= totalPages ? 'disabled' : ''}>Next</button>
            <button class="page-btn" id="pm-last-page" ${ui.page >= totalPages ? 'disabled' : ''}>Last</button>
          </div>
        </div>
      </div>
    `;
  },

  bind(app) {
    const ui = this.uiState;
    const search = document.getElementById('pm-search');
    if (search) {
      search.addEventListener('input', () => {
        ui.search = search.value;
        ui.page = 1;
        app.render();
        const el = document.getElementById('pm-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
    }
    const cat = document.getElementById('pm-cat-filter');
    if (cat) cat.addEventListener('change', () => { ui.category = cat.value; ui.page = 1; app.render(); });
    const st = document.getElementById('pm-status-filter');
    if (st) st.addEventListener('change', () => { ui.status = st.value; ui.page = 1; app.render(); });

    const first = document.getElementById('pm-first-page');
    const prev = document.getElementById('pm-prev-page');
    const next = document.getElementById('pm-next-page');
    const last = document.getElementById('pm-last-page');
    if (first) first.addEventListener('click', () => { ui.page = 1; app.render(); });
    if (prev) prev.addEventListener('click', () => { ui.page = Math.max(1, ui.page - 1); app.render(); });
    if (next) next.addEventListener('click', () => { ui.page += 1; app.render(); });
    if (last) last.addEventListener('click', () => { ui.page = 9999; app.render(); });

    // Upload Product Master Excel Preview Modal (matching New Microsoft Excel Worksheet.xlsx)
    const uploadBtn = document.getElementById('btn-upload-master');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', () => {
        const icon = (n, s) => window.TMS.Icons(n, s);
        window.TMS.Components.openModal({
          title: 'Upload BNS Product Master (.XLSX)',
          size: 'lg',
          bodyHtml: `
            <div class="dropzone" style="padding:18px; margin-bottom:16px;">
              <div class="dropzone-icon" style="width:42px; height:42px;">${icon('upload', 20)}</div>
              <div style="font-weight:600;">New Microsoft Excel Worksheet.xlsx (Sheet1 • 2,622 SKUs)</div>
              <div style="font-size:12px; color:var(--color-text-muted);">Detected columns: <code>Code</code>, <code>DESCRIPTION</code>, <code>Category</code>, <code>A</code>, <code>B</code>, <code>C</code>, <code>Stock</code>, <code>Statues</code></div>
            </div>
            <div class="excel-preview-frame">
              <table class="excel-grid">
                <thead>
                  <tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>G</th><th>H</th></tr>
                </thead>
                <tbody>
                  <tr class="excel-row-header"><td class="excel-row-num">1</td><td>Code</td><td>DESCRIPTION</td><td>Category</td><td>A</td><td>B</td><td>C</td><td>Stock</td><td>Statues</td></tr>
                  <tr><td class="excel-row-num">2</td><td class="mono">5866B</td><td>Azilect 1mg Tablets 28</td><td>Parallel Import</td><td>69.50</td><td>16.35</td><td>16.35</td><td>21</td><td>Y</td></tr>
                  <tr><td class="excel-row-num">3</td><td class="mono">4458</td><td>Vitamin BPC Capsules 1000</td><td>Generics</td><td>16.80</td><td>16.75</td><td>16.75</td><td>21</td><td>Y</td></tr>
                  <tr><td class="excel-row-num">4</td><td class="mono">0130</td><td>Amlodipine 5mg Tablets 28</td><td>Generics</td><td>0.85</td><td>0.08</td><td>0.08</td><td>209293</td><td>Y</td></tr>
                </tbody>
              </table>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Close</button>
            <button class="btn btn-primary" id="confirm-master-import">Confirm Master Refresh</button>
          `
        });
        document.getElementById('confirm-master-import').addEventListener('click', () => {
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('BNS Product Master refreshed', 'All 2,622 SKUs from New Microsoft Excel Worksheet.xlsx are active.', 'success');
        });
      });
    }

    // Add Product Modal
    const addBtn = document.getElementById('btn-add-product');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        window.TMS.Components.openModal({
          title: 'Add Product to BNS Product Master',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">PIP Code <span class="req">*</span></label>
                <input id="np-pip" class="form-control mono" placeholder="e.g., 0918S">
              </div>
              <div class="form-group">
                <label class="form-label">BNS Code <span class="req">*</span></label>
                <input id="np-code" class="form-control mono" placeholder="e.g., 0918S">
              </div>
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Product Name <span class="req">*</span></label>
                <input id="np-name" class="form-control" placeholder="e.g., Atorvastatin 20mg Tablets 28">
              </div>
              <div class="form-group">
                <label class="form-label">Category</label>
                <input id="np-cat" class="form-control" value="Generics">
              </div>
              <div class="form-group">
                <label class="form-label">Stock</label>
                <input id="np-stock" type="number" class="form-control" value="100">
              </div>
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Group Category Prices (£)</label>
                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                  <div><span style="font-size:11px; color:var(--color-text-muted);">Group A</span><input id="np-pa" type="number" step="0.01" class="form-control" value="1.50"></div>
                  <div><span style="font-size:11px; color:var(--color-text-muted);">Group B</span><input id="np-pb" type="number" step="0.01" class="form-control" value="1.20"></div>
                  <div><span style="font-size:11px; color:var(--color-text-muted);">Group C</span><input id="np-pc" type="number" step="0.01" class="form-control" value="1.15"></div>
                </div>
              </div>
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Product Active Status</label>
                <select id="np-active" class="form-select">
                  <option value="Y" selected>Y — Active</option>
                  <option value="N">N — Inactive</option>
                </select>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-new-sku">Add Product</button>
          `
        });
        document.getElementById('save-new-sku').addEventListener('click', () => {
          const isActive = document.getElementById('np-active').value === 'Y';
          app.state.products.unshift({
            pipCode: document.getElementById('np-pip').value.trim(),
            code: document.getElementById('np-code').value.trim(),
            name: document.getElementById('np-name').value.trim(),
            category: document.getElementById('np-cat').value.trim(),
            priceA: parseFloat(document.getElementById('np-pa').value) || 0,
            priceB: parseFloat(document.getElementById('np-pb').value) || 0,
            priceC: parseFloat(document.getElementById('np-pc').value) || 0,
            stock: parseInt(document.getElementById('np-stock').value, 10) || 0,
            active: isActive,
            status: isActive ? 'Active' : 'Inactive'
          });
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('Product added', 'Added new SKU to BNS Product Master.', 'success');
          app.render();
        });
      });
    }

    document.querySelectorAll('[data-del-sku]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.delSku;
        window.TMS.Components.confirmDialog({
          title: 'Remove Product SKU',
          message: `Remove ${code} from BNS Product Master?`,
          confirmLabel: 'Remove',
          onConfirm: () => {
            app.state.products = app.state.products.filter(p => p.code !== code);
            app.render();
          }
        });
      });
    });

    document.querySelectorAll('[data-edit-sku]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = app.state.products.find(x => x.code === btn.dataset.editSku);
        if (!p) return;
        window.TMS.Components.openModal({
          title: `Edit Product — ${p.code}`,
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group"><label class="form-label">Product Name</label><input id="ep-name" class="form-control" value="${window.TMS.Components.escapeHtml(p.name)}"></div>
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                <div class="form-group"><label class="form-label">Group A (£)</label><input id="ep-pa" type="number" step="0.01" class="form-control" value="${p.priceA}"></div>
                <div class="form-group"><label class="form-label">Group B (£)</label><input id="ep-pb" type="number" step="0.01" class="form-control" value="${p.priceB}"></div>
                <div class="form-group"><label class="form-label">Group C (£)</label><input id="ep-pc" type="number" step="0.01" class="form-control" value="${p.priceC}"></div>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <div class="form-group"><label class="form-label">Stock</label><input id="ep-stock" type="number" class="form-control" value="${p.stock}"></div>
                <div class="form-group"><label class="form-label">Active</label>
                  <select id="ep-active" class="form-select">
                    <option value="Y" ${p.active !== false ? 'selected' : ''}>Y (Active)</option>
                    <option value="N" ${p.active === false ? 'selected' : ''}>N (Inactive)</option>
                  </select>
                </div>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-edit-sku">Update SKU</button>
          `
        });
        document.getElementById('save-edit-sku').addEventListener('click', () => {
          p.name = document.getElementById('ep-name').value;
          p.priceA = parseFloat(document.getElementById('ep-pa').value) || 0;
          p.priceB = parseFloat(document.getElementById('ep-pb').value) || 0;
          p.priceC = parseFloat(document.getElementById('ep-pc').value) || 0;
          p.stock = parseInt(document.getElementById('ep-stock').value, 10) || 0;
          p.active = document.getElementById('ep-active').value === 'Y';
          p.status = p.active ? 'Active' : 'Inactive';
          window.TMS.Components.closeModal();
          app.render();
        });
      });
    });
  }
};
