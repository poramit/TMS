/* ==========================================================================
   SCREEN 3: Tender Management
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.tenders = {
  uiState: {
    search: '',
    status: 'All',
    customer: 'All',
    category: 'All',
    dateRange: 'All'
  },

  getTenderCategory(t, customers) {
    if (t && t.customerCategory) return t.customerCategory;
    const cust = (customers || []).find(c => c.id === t.customerId || c.name === t.customerName);
    return (cust && cust.category) || 'A';
  },

  categoryBadge(cat) {
    const c = cat || 'A';
    return `<span class="badge badge-navy">Category ${c}</span>`;
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, statusBadge } = window.TMS.Components;
    const ui = this.uiState;

    const statuses = ['All', 'Pending Upload', 'Mapping Required', 'Matching in Progress', 'Pending Review', 'Approved', 'Exported', 'Returned'];
    const customers = ['All', ...Array.from(new Set(state.tenders.map(t => t.customerName)))];

    const filtered = state.tenders.filter(t => {
      const q = ui.search.toLowerCase();
      const cat = this.getTenderCategory(t, state.customers);
      const matchQ = !q || t.id.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q) || t.assignedTo.toLowerCase().includes(q);
      const matchS = ui.status === 'All' || t.status === ui.status;
      const matchC = ui.customer === 'All' || t.customerName === ui.customer;
      const matchCat = ui.category === 'All' || cat === ui.category;
      const matchD = ui.dateRange === 'All' ||
        (ui.dateRange === 'Dec2026' && t.tenderDate.startsWith('2026-12')) ||
        (ui.dateRange === 'Nov2026' && t.tenderDate.startsWith('2026-11'));
      return matchQ && matchS && matchC && matchCat && matchD;
    });

    let bodyHtml = '';
    if (filtered.length === 0) {
      const noTendersYet = state.tenders.length === 0;
      bodyHtml = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon('fileText', 24)}</div>
          <h4>${noTendersYet ? 'No tenders created yet' : 'No tenders match your current filters'}</h4>
          <p>${noTendersYet
            ? 'All customer and tender records start empty. Select or create a customer and upload an Excel workbook to start a live tender.'
            : 'Try adjusting your search query, customer, or status filters, or upload a new customer tender Excel workbook.'}</p>
          <div style="display:flex; gap:10px; margin-top:6px;">
            ${noTendersYet ? '' : '<button class="btn btn-secondary" id="reset-tender-filters">Reset Filters</button>'}
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender</button>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tender ID</th>
                <th>Tender Reference</th>
                <th>Customer</th>
                <th>Customer Category</th>
                <th>Tender Date</th>
                <th>Uploaded By</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(t => {
                const cat = this.getTenderCategory(t, state.customers);
                return `
                <tr>
                  <td><span class="mono" style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(t.id)}</span></td>
                  <td><span style="font-weight:500;">${escapeHtml(t.reference)}</span></td>
                  <td>
                    <div style="font-weight:500;">${escapeHtml(t.customerName)}</div>
                    <div style="font-size:11.5px; color:var(--color-text-muted);">${escapeHtml(t.fileName)}</div>
                  </td>
                  <td>${this.categoryBadge(cat)}</td>
                  <td class="tabular-nums">${escapeHtml(t.tenderDate)}</td>
                  <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span class="user-avatar-sm" style="width:26px; height:26px; font-size:10.5px; background:var(--color-navy-700);">${escapeHtml(t.assigneeInitials)}</span>
                      <span>${escapeHtml(t.assignedTo)}</span>
                    </div>
                  </td>
                  <td>${statusBadge(t.status)}</td>
                  <td>
                    <div class="table-actions" style="justify-content:flex-end;">
                      <button class="icon-btn" title="View Tender Summary" data-view-tender="${escapeHtml(t.id)}">${icon('eye', 14)}</button>
                      <button class="icon-btn" title="Edit Tender Metadata" data-edit-tender="${escapeHtml(t.id)}">${icon('edit', 14)}</button>
                      <button class="icon-btn danger" title="Delete Tender" data-delete-tender="${escapeHtml(t.id)}">${icon('trash', 14)}</button>
                      <button class="btn btn-primary btn-sm" data-process-tender="${escapeHtml(t.id)}">
                        ${icon('play', 12)} Process Tender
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
          <span>Showing <strong>1–${filtered.length}</strong> of <strong>${filtered.length}</strong> tenders</span>
          <div class="pagination-btns">
            <button class="page-btn" disabled>Prev</button>
            <button class="page-btn active">1</button>
            <button class="page-btn" disabled>Next</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Tender Management</h1>
          <p class="page-subtitle">Manage incoming pharmacy &amp; buying-group RFQs across Sales Team, Tender Team, Target Price Rework, and Award Outcome tracking.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="btn-new-tender">${icon('plus', 15)} New Tender</button>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="filter-group">
            <div class="search-field">
              <span class="search-field-icon">${icon('search', 14)}</span>
              <input type="text" id="tenders-search" placeholder="Search ID, reference, customer..." value="${escapeHtml(ui.search)}">
            </div>
            <select id="tenders-status-filter" class="filter-select" aria-label="Filter by Status">
              ${statuses.map(s => `<option value="${s}" ${ui.status === s ? 'selected' : ''}>Status: ${s}</option>`).join('')}
            </select>
            <select id="tenders-customer-filter" class="filter-select" aria-label="Filter by Customer">
              ${customers.map(c => `<option value="${escapeHtml(c)}" ${ui.customer === c ? 'selected' : ''}>Customer: ${escapeHtml(c)}</option>`).join('')}
            </select>
            <select id="tenders-category-filter" class="filter-select" aria-label="Filter by Category">
              <option value="All" ${ui.category === 'All' ? 'selected' : ''}>Category: All</option>
              <option value="A" ${ui.category === 'A' ? 'selected' : ''}>Category A</option>
              <option value="B" ${ui.category === 'B' ? 'selected' : ''}>Category B</option>
              <option value="C" ${ui.category === 'C' ? 'selected' : ''}>Category C</option>
            </select>
            <select id="tenders-date-filter" class="filter-select" aria-label="Filter by Date">
              <option value="All" ${ui.dateRange === 'All' ? 'selected' : ''}>Date: All Dates</option>
              <option value="Dec2026" ${ui.dateRange === 'Dec2026' ? 'selected' : ''}>December 2026</option>
              <option value="Nov2026" ${ui.dateRange === 'Nov2026' ? 'selected' : ''}>November 2026</option>
            </select>
          </div>
          <button class="btn btn-secondary btn-sm" data-nav="upload-tender">${icon('upload', 14)} Upload Excel BOQ</button>
        </div>
        ${bodyHtml}
      </div>
    `;
  },

  bind(app) {
    const ui = this.uiState;

    const search = document.getElementById('tenders-search');
    if (search) {
      search.addEventListener('input', () => {
        ui.search = search.value;
        app.render();
        const el = document.getElementById('tenders-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
    }

    const bindSelect = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { ui[key] = el.value; app.render(); });
    };
    bindSelect('tenders-status-filter', 'status');
    bindSelect('tenders-customer-filter', 'customer');
    bindSelect('tenders-category-filter', 'category');
    bindSelect('tenders-date-filter', 'dateRange');

    const resetBtn = document.getElementById('reset-tender-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ui.search = ''; ui.status = 'All'; ui.customer = 'All'; ui.category = 'All'; ui.dateRange = 'All';
        app.render();
      });
    }

    // New Tender Modal
    const newBtn = document.getElementById('btn-new-tender');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        window.TMS.Components.openModal({
          title: 'Create New Tender',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Customer <span class="req">*</span></label>
                ${app.state.customers.length ? `
                  <select id="new-t-cust" class="form-select">
                    ${app.state.customers.map(c => `<option value="${c.name}">${c.name} (Category ${c.category || 'A'})</option>`).join('')}
                  </select>
                ` : `
                  <input id="new-t-cust" class="form-control" placeholder="Enter new customer name">
                `}
              </div>
              <div class="form-group">
                <label class="form-label">Tender Reference <span class="req">*</span></label>
                <input id="new-t-ref" class="form-control" value="RFQ-NEW-2026-108">
              </div>
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Uploaded By (Sales / Tender Team)</label>
                <select id="new-t-owner" class="form-select">
                  ${(app.state.users || []).map(u => `<option>${window.TMS.Components.escapeHtml(u.name)}</option>`).join('')}
                </select>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-new-tender-btn">Create &amp; Upload Excel</button>
          `
        });
        document.getElementById('save-new-tender-btn').addEventListener('click', () => {
          const cust = document.getElementById('new-t-cust').value;
          const custObj = app.state.customers.find(c => c.name === cust);
          const ref = document.getElementById('new-t-ref').value || 'RFQ-NEW-2026';
          const owner = document.getElementById('new-t-owner').value;
          const nextNum = String(app.state.tenders.length + 1).padStart(3, '0');
          const newId = `TND-${new Date().getFullYear()}-${nextNum}`;
          app.state.tenders.unshift({
            id: newId,
            reference: ref,
            customerId: custObj ? custObj.id : 'CUST-001',
            customerName: cust,
            customerCategory: custObj ? (custObj.category || 'A') : 'A',
            tenderDate: new Date().toISOString().slice(0, 10),
            assignedTo: owner,
            assigneeInitials: owner.split(' ').map(x => x[0]).join(''),
            status: 'Pending Upload',
            lineCount: 0,
            unmatchedCount: 0,
            value: 0,
            fileName: 'Awaiting BOQ File',
            sheetName: '—'
          });
          app.state.activeTenderId = newId;
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('Tender created', `${newId} created. Proceed to Upload Excel.`, 'success');
          app.navigate('upload-tender');
        });
      });
    }

    // View / Edit / Delete / Process actions
    document.querySelectorAll('[data-view-tender]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = app.state.tenders.find(x => x.id === btn.dataset.viewTender);
        if (!t) return;
        const cat = this.getTenderCategory(t, app.state.customers);
        window.TMS.Components.openModal({
          title: `Tender Details — ${t.id}`,
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; font-size:13.5px;">
              <div><div class="form-label">Customer</div><div>${window.TMS.Components.escapeHtml(t.customerName)}</div></div>
              <div><div class="form-label">Customer Category</div><div>${this.categoryBadge(cat)}</div></div>
              <div><div class="form-label">Reference</div><div>${window.TMS.Components.escapeHtml(t.reference)}</div></div>
              <div><div class="form-label">Excel Workbook</div><div class="mono">${t.fileName}</div></div>
              <div><div class="form-label">Active Worksheet</div><div class="mono">${t.sheetName}</div></div>
              <div><div class="form-label">Team Stage</div><div>${t.teamStage || 'Tender Team'}</div></div>
              <div><div class="form-label">Target Price Given?</div><div>${t.hasTargetPrice ? '<span class="badge badge-info">Yes — Rework Enabled</span>' : 'No'}</div></div>
              <div><div class="form-label">Uploaded By</div><div>${window.TMS.Components.escapeHtml(t.uploadedBy || t.assignedTo)}</div></div>
              <div><div class="form-label">Award Outcome</div><div>${window.TMS.Components.statusBadge(t.awardOutcome || t.status)}</div></div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Close</button>
            <button class="btn btn-primary" id="modal-go-process">Open Processing Workflow</button>
          `
        });
        document.getElementById('modal-go-process').addEventListener('click', () => {
          app.state.activeTenderId = t.id;
          window.TMS.Components.closeModal();
          app.navigate('tender-processing');
        });
      });
    });

    document.querySelectorAll('[data-edit-tender]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = app.state.tenders.find(x => x.id === btn.dataset.editTender);
        if (!t) return;
        window.TMS.Components.openModal({
          title: `Edit Tender — ${t.id}`,
          bodyHtml: `
            <div style="display:grid; gap:14px;">
              <div class="form-group">
                <label class="form-label">Tender Reference</label>
                <input id="edit-t-ref" class="form-control" value="${t.reference}">
              </div>
              <div class="form-group">
                <label class="form-label">Uploaded By</label>
                <select id="edit-t-owner" class="form-select">
                  ${(app.state.users || []).map(u => u.name).map(u => `<option ${(t.uploadedBy || t.assignedTo) === u ? 'selected' : ''}>${window.TMS.Components.escapeHtml(u)}</option>`).join('')}
                </select>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-edit-tender">Save Changes</button>
          `
        });
        document.getElementById('save-edit-tender').addEventListener('click', () => {
          t.reference = document.getElementById('edit-t-ref').value;
          const nextOwner = document.getElementById('edit-t-owner').value;
          t.assignedTo = nextOwner;
          t.uploadedBy = nextOwner;
          t.assigneeInitials = nextOwner.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('Tender updated', `${t.id} metadata updated in prototype.`, 'success');
          app.render();
        });
      });
    });

    document.querySelectorAll('[data-delete-tender]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.deleteTender;
        window.TMS.Components.confirmDialog({
          title: 'Delete Tender',
          message: `Are you sure you want to remove tender ${id} from the prototype workspace? This action can be restored by refreshing the prototype.`,
          confirmLabel: 'Delete Tender',
          onConfirm: () => {
            app.state.tenders = app.state.tenders.filter(x => x.id !== id);
            window.TMS.Components.showToast('Tender removed', `${id} removed from workspace.`, 'warning');
            app.render();
          }
        });
      });
    });

    document.querySelectorAll('[data-process-tender]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = app.state.tenders.find(x => x.id === btn.dataset.processTender);
        app.state.activeTenderId = t.id;
        if (t.status === 'Pending Upload') app.navigate('upload-tender');
        else if (t.status === 'Mapping Required') app.navigate('product-mapping');
        else if (['Pending Review', 'Approved', 'Exported'].includes(t.status)) app.navigate('tender-review');
        else app.navigate('tender-processing');
      });
    });
  }
};
