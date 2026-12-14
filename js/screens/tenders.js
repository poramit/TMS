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
    dateRange: 'All',
    viewMode: 'normal' // 'normal' | 'loading' | 'empty'
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, statusBadge, renderTableSkeleton } = window.TMS.Components;
    const ui = this.uiState;

    const statuses = ['All', 'Pending Upload', 'Mapping Required', 'Matching in Progress', 'Pending Review', 'Approved', 'Exported', 'Returned'];
    const customers = ['All', ...Array.from(new Set(state.tenders.map(t => t.customerName)))];

    const filtered = state.tenders.filter(t => {
      const q = ui.search.toLowerCase();
      const matchQ = !q || t.id.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q) || t.assignedTo.toLowerCase().includes(q);
      const matchS = ui.status === 'All' || t.status === ui.status;
      const matchC = ui.customer === 'All' || t.customerName === ui.customer;
      const matchD = ui.dateRange === 'All' ||
        (ui.dateRange === 'Dec2026' && t.tenderDate.startsWith('2026-12')) ||
        (ui.dateRange === 'Nov2026' && t.tenderDate.startsWith('2026-11'));
      return matchQ && matchS && matchC && matchD;
    });

    let bodyHtml = '';
    if (ui.viewMode === 'loading') {
      bodyHtml = renderTableSkeleton(7, 5);
    } else if (ui.viewMode === 'empty' || filtered.length === 0) {
      const noTendersYet = state.tenders.length === 0 && ui.viewMode !== 'empty';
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
                <th>Tender Date</th>
                <th>Deadline</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(t => `
                <tr>
                  <td><span class="mono" style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(t.id)}</span></td>
                  <td><span style="font-weight:500;">${escapeHtml(t.reference)}</span></td>
                  <td>
                    <div style="font-weight:500;">${escapeHtml(t.customerName)}</div>
                    <div style="font-size:11.5px; color:var(--color-text-muted);">${escapeHtml(t.fileName)}</div>
                  </td>
                  <td class="tabular-nums">${escapeHtml(t.tenderDate)}</td>
                  <td class="tabular-nums">
                    <span>${escapeHtml(t.deadline)}</span>
                    ${t.deadline <= '2026-12-11' && t.status !== 'Approved' && t.status !== 'Exported' ? `<span class="badge badge-error" style="margin-left:6px; padding:1px 6px; font-size:10.5px;">Due Soon</span>` : ''}
                  </td>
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
              `).join('')}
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
          <div style="display:flex; align-items:center; gap:4px; background:#fff; border:1px solid var(--color-border); border-radius:7px; padding:3px;">
            <span style="font-size:11.5px; color:var(--color-text-muted); padding:0 6px;">UI State:</span>
            <button class="btn btn-sm ${ui.viewMode === 'normal' ? 'btn-navy' : 'btn-ghost'}" data-tender-view="normal">Data</button>
            <button class="btn btn-sm ${ui.viewMode === 'loading' ? 'btn-navy' : 'btn-ghost'}" data-tender-view="loading">Loading</button>
            <button class="btn btn-sm ${ui.viewMode === 'empty' ? 'btn-navy' : 'btn-ghost'}" data-tender-view="empty">Empty</button>
          </div>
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
    bindSelect('tenders-date-filter', 'dateRange');

    document.querySelectorAll('[data-tender-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.viewMode = btn.dataset.tenderView;
        app.render();
      });
    });

    const resetBtn = document.getElementById('reset-tender-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ui.search = ''; ui.status = 'All'; ui.customer = 'All'; ui.dateRange = 'All'; ui.viewMode = 'normal';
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
              <div class="form-group">
                <label class="form-label">Submission Deadline <span class="req">*</span></label>
                <input id="new-t-deadline" type="date" class="form-control" value="2026-12-24">
              </div>
              <div class="form-group" style="grid-column:1 / -1;">
                <label class="form-label">Assign To (Sales / Tender Team)</label>
                <select id="new-t-owner" class="form-select">
                  <option>Aarav Patel</option>
                  <option>Hannah Reid</option>
                  <option>Oliver Grant</option>
                  <option>Priya Sharma</option>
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
          const ref = document.getElementById('new-t-ref').value || 'RFQ-NEW-2026';
          const deadline = document.getElementById('new-t-deadline').value || '2026-12-24';
          const owner = document.getElementById('new-t-owner').value;
          const nextNum = String(app.state.tenders.length + 1).padStart(3, '0');
          const newId = `TND-${new Date().getFullYear()}-${nextNum}`;
          app.state.tenders.unshift({
            id: newId,
            reference: ref,
            customerId: 'CUST-001',
            customerName: cust,
            tenderDate: '2026-12-10',
            deadline,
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
        window.TMS.Components.openModal({
          title: `Tender Details — ${t.id}`,
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; font-size:13.5px;">
              <div><div class="form-label">Customer</div><div>${t.customerName}</div></div>
              <div><div class="form-label">Reference</div><div>${t.reference}</div></div>
              <div><div class="form-label">Excel Workbook</div><div class="mono">${t.fileName}</div></div>
              <div><div class="form-label">Active Worksheet</div><div class="mono">${t.sheetName}</div></div>
              <div><div class="form-label">Team Stage</div><div>${t.teamStage || 'Tender Team'}</div></div>
              <div><div class="form-label">Target Price Given?</div><div>${t.hasTargetPrice ? '<span class="badge badge-info">Yes — Rework Enabled</span>' : 'No'}</div></div>
              <div><div class="form-label">Assigned To</div><div>${t.assignedTo}</div></div>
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
                <label class="form-label">Deadline</label>
                <input id="edit-t-deadline" type="date" class="form-control" value="${t.deadline}">
              </div>
              <div class="form-group">
                <label class="form-label">Assigned To</label>
                <select id="edit-t-owner" class="form-select">
                  ${['Aarav Patel', 'Hannah Reid', 'Oliver Grant', 'Priya Sharma'].map(u => `<option ${t.assignedTo === u ? 'selected' : ''}>${u}</option>`).join('')}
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
          t.deadline = document.getElementById('edit-t-deadline').value;
          t.assignedTo = document.getElementById('edit-t-owner').value;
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
        else if (t.status === 'Pending Review' || t.status === 'Approved') app.navigate('tender-review');
        else app.navigate('tender-processing');
      });
    });
  }
};
