/* ==========================================================================
   SCREEN 9: Customer Management (Empty-start + Category A / B / C Radio)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.customers = {
  selectedId: null,

  categoryBadge(cat) {
    const c = cat || 'A';
    const cls = c === 'A' ? 'badge-navy' : c === 'B' ? 'badge-info' : 'badge-success';
    return `<span class="badge ${cls}">Category ${c}</span>`;
  },

  openAddCustomerModal(app, onCreated) {
    const { openModal, closeModal, showToast } = window.TMS.Components;
    openModal({
      title: 'Add New Customer',
      size: 'sm',
      bodyHtml: `
        <div style="display:grid; gap:13px;">
          <div class="form-group">
            <label class="form-label">Customer / Pharmacy Name <span class="req">*</span></label>
            <input id="nc-name" class="form-control" placeholder="e.g., City Pharmacy Ltd">
          </div>
          <div class="form-group">
            <label class="form-label">Customer A/c No <span class="req">*</span></label>
            <input id="nc-code" class="form-control mono" placeholder="e.g., CUST-001">
          </div>
          <div class="form-group">
            <label class="form-label">Customer Category Type <span class="req">*</span></label>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-top:2px;">
              ${['A', 'B', 'C'].map((cat, idx) => `
                <label style="display:flex; align-items:center; justify-content:center; gap:7px; padding:9px 10px; border:1px solid var(--color-border-strong); border-radius:7px; cursor:pointer; background:var(--color-bg-subtle); font-weight:600; font-size:13px;">
                  <input type="radio" name="nc-category" value="${cat}" ${idx === 0 ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                  <span>Group ${cat}</span>
                </label>
              `).join('')}
            </div>
            <span class="form-hint">Determines whether Group A, B, or C pricing is pulled from BNS Product Master.</span>
          </div>
          <div class="form-group">
            <label class="form-label">Contact Person</label>
            <input id="nc-contact" class="form-control" placeholder="e.g., Contact Name">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input id="nc-email" class="form-control" placeholder="buying@customer.co.uk">
            </div>
            <div class="form-group">
              <label class="form-label">Phone</label>
              <input id="nc-phone" class="form-control" placeholder="+44 ...">
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" data-modal-close>Cancel</button>
        <button class="btn btn-primary" id="save-new-cust">Save Customer</button>
      `
    });

    document.getElementById('save-new-cust').addEventListener('click', () => {
      const name = document.getElementById('nc-name').value.trim();
      const code = document.getElementById('nc-code').value.trim();
      if (!name || !code) {
        showToast('Required fields missing', 'Please enter Customer Name and Customer A/c No.', 'error');
        return;
      }
      const catEl = document.querySelector('input[name="nc-category"]:checked');
      const category = catEl ? catEl.value : 'A';
      const maxId = app.state.customers.reduce((m, c) => {
        const n = parseInt(String(c.id || '').replace(/\D+/g, ''), 10);
        return isNaN(n) ? m : Math.max(m, n);
      }, 0);
      const id = 'CUST-' + String(maxId + 1).padStart(3, '0');
      const newCustomer = {
        id,
        name,
        code: code.toUpperCase(),
        category,
        contact: document.getElementById('nc-contact').value.trim() || '—',
        email: document.getElementById('nc-email').value.trim() || '—',
        phone: document.getElementById('nc-phone').value.trim() || '—',
        totalTenders: 0,
        templates: []
      };
      app.state.customers.push(newCustomer);
      this.selectedId = id;
      closeModal();
      showToast('Customer created', `${name} (Category ${category}) added.`, 'success');
      if (onCreated) onCreated(newCustomer);
      else app.render();
    });
  },

  openEditCustomerModal(app, cust) {
    if (!cust) return;
    const { openModal, closeModal, showToast, escapeHtml } = window.TMS.Components;
    const contactVal = cust.contact && cust.contact !== '—' ? cust.contact : '';
    const emailVal = cust.email && cust.email !== '—' ? cust.email : '';
    const phoneVal = cust.phone && cust.phone !== '—' ? cust.phone : '';

    openModal({
      title: `Edit Customer Account — ${cust.name}`,
      size: 'sm',
      bodyHtml: `
        <div style="display:grid; gap:13px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label class="form-label">Customer Name</label>
              <input class="form-control" value="${escapeHtml(cust.name)}" disabled>
            </div>
            <div class="form-group">
              <label class="form-label">Customer A/c No</label>
              <input class="form-control mono" value="${escapeHtml(cust.code)}" disabled>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Customer Category Type <span class="req">*</span></label>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-top:2px;">
              ${['A', 'B', 'C'].map(cat => `
                <label style="display:flex; align-items:center; justify-content:center; gap:7px; padding:9px 10px; border:1px solid var(--color-border-strong); border-radius:7px; cursor:pointer; background:var(--color-bg-subtle); font-weight:600; font-size:13px;">
                  <input type="radio" name="ec-category" value="${cat}" ${(cust.category || 'A') === cat ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                  <span>Group ${cat}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Contact Person</label>
            <input id="ec-contact" class="form-control" placeholder="e.g., Contact Name" value="${escapeHtml(contactVal)}">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input id="ec-email" type="email" class="form-control" placeholder="buying@customer.co.uk" value="${escapeHtml(emailVal)}">
            </div>
            <div class="form-group">
              <label class="form-label">Phone</label>
              <input id="ec-phone" class="form-control" placeholder="+44 ..." value="${escapeHtml(phoneVal)}">
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" data-modal-close>Cancel</button>
        <button class="btn btn-primary" id="save-edit-cust">Save Changes</button>
      `
    });

    document.getElementById('save-edit-cust').addEventListener('click', () => {
      const catEl = document.querySelector('input[name="ec-category"]:checked');
      const nextCat = catEl ? catEl.value : (cust.category || 'A');
      const prevCat = cust.category || 'A';
      const nextContact = document.getElementById('ec-contact').value.trim() || '—';
      const nextEmail = document.getElementById('ec-email').value.trim() || '—';
      const nextPhone = document.getElementById('ec-phone').value.trim() || '—';

      const applySave = () => {
        cust.category = nextCat;
        cust.contact = nextContact;
        cust.email = nextEmail;
        cust.phone = nextPhone;
        if (app.state.selectedCustomerId === cust.id) {
          app.state.selectedCustomerCategory = cust.category;
        }
        showToast('Customer updated', `${cust.name} (Category ${cust.category}) account info saved.`, 'success');
        app.render();
      };

      closeModal(true);
      if (nextCat !== prevCat) {
        window.TMS.Components.confirmDialog({
          title: 'Confirm Category Change',
          message: `Change ${cust.name}'s Customer Category from Group ${prevCat} to Group ${nextCat}? This changes the BNS Product Master pricing tier used for this customer.`,
          confirmLabel: `Confirm Group ${nextCat}`,
          confirmClass: 'btn-primary',
          onConfirm: applySave,
          onCancel: () => app.render()
        });
      } else {
        applySave();
      }
    });
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml } = window.TMS.Components;
    const customers = state.customers || [];
    const selected = customers.find(c => c.id === this.selectedId) || customers[0] || null;
    const canEditCustomer = window.TMS.App && window.TMS.App.hasPermission
      ? window.TMS.App.hasPermission('edit_customer')
      : true;

    if (!customers.length) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">Customer Management</h1>
            <p class="page-subtitle">Create customer accounts with Group A, B, or C pricing categories and manage saved Excel templates.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" id="btn-add-customer">${icon('plus', 15)} Add Customer</button>
          </div>
        </div>

        <div class="card">
          <div class="empty-state" style="padding:56px 24px;">
            <div class="empty-state-icon">${icon('users', 26)}</div>
            <h4>No Customers Added Yet</h4>
            <p>Start fresh by creating your first customer account and assigning their pricing category (<strong>Group A</strong>, <strong>Group B</strong>, or <strong>Group C</strong>).</p>
            <button class="btn btn-primary" id="btn-empty-add-customer" style="margin-top:6px;">
              ${icon('plus', 15)} Create First Customer
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Customer Management</h1>
          <p class="page-subtitle">Manage customer procurement contacts, Group A/B/C pricing categories, and saved Excel mapping templates.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="btn-add-customer">${icon('plus', 15)} Add Customer</button>
        </div>
      </div>

      <div class="customer-split-grid">
        <!-- Customer Listing -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Registered Customers</h3>
              <p class="card-subtitle">Select a customer row to inspect details &amp; saved Excel templates</p>
            </div>
            <span class="badge badge-navy">${customers.length} Account${customers.length > 1 ? 's' : ''}</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Customer A/c No</th>
                  <th>Category</th>
                  <th>Contact Person</th>
                  <th>Saved Templates</th>
                  <th>Total Tenders</th>
                </tr>
              </thead>
              <tbody>
                ${customers.map(c => `
                  <tr style="cursor:pointer; ${selected && c.id === selected.id ? 'background:var(--color-blue-50);' : ''}" data-select-cust="${c.id}">
                    <td>
                      <div style="font-weight:600; color:var(--color-navy-800);">${escapeHtml(c.name)}</div>
                      <div style="font-size:11.5px; color:var(--color-text-muted);">${escapeHtml(c.email)}</div>
                    </td>
                    <td class="mono" style="font-weight:600;">${escapeHtml(c.code)}</td>
                    <td>${this.categoryBadge(c.category)}</td>
                    <td>
                      <div>${escapeHtml(c.contact)}</div>
                      <div style="font-size:11.5px; color:var(--color-text-muted);">${escapeHtml(c.phone)}</div>
                    </td>
                    <td>
                      <span class="badge badge-info">${c.templates.length} Template${c.templates.length === 1 ? '' : 's'}</span>
                    </td>
                    <td class="tabular-nums" style="font-weight:600;">${c.totalTenders}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Customer Details & Category Edit + Saved Templates -->
        ${selected ? `
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${escapeHtml(selected.name)}</h3>
                <p class="card-subtitle">A/c No: <span class="mono">${escapeHtml(selected.code)}</span> • ${selected.totalTenders} tenders</p>
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                ${this.categoryBadge(selected.category)}
                ${canEditCustomer ? `
                  <button class="btn btn-secondary btn-sm" id="btn-edit-cust" title="Edit Customer Account Info">${icon('edit', 13)} Edit Info</button>
                  <button class="icon-btn danger" id="btn-del-cust" title="Delete Customer">${icon('trash', 14)}</button>
                ` : ''}
              </div>
            </div>
            <div class="card-body" style="display:flex; flex-direction:column; gap:16px;">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:12px; background:var(--color-bg-subtle); border:1px solid var(--color-border); border-radius:8px; font-size:12.5px;">
                <div><span style="color:var(--color-text-muted); display:block;">Contact Person</span><strong>${escapeHtml(selected.contact)}</strong></div>
                <div><span style="color:var(--color-text-muted); display:block;">Phone</span><strong>${escapeHtml(selected.phone)}</strong></div>
                <div style="grid-column:1 / -1;"><span style="color:var(--color-text-muted); display:block;">Email</span><strong>${escapeHtml(selected.email)}</strong></div>
              </div>

              <!-- Customer Category Radio Toggle -->
              <div class="form-group">
                <label class="form-label">Customer Category Type (Pricing Tier)</label>
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
                  ${['A', 'B', 'C'].map(cat => `
                    <label style="display:flex; align-items:center; justify-content:center; gap:7px; padding:8px; border:1px solid ${selected.category === cat ? 'var(--color-blue-600)' : 'var(--color-border)'}; border-radius:7px; cursor:${canEditCustomer ? 'pointer' : 'not-allowed'}; background:${selected.category === cat ? 'var(--color-blue-50)' : '#fff'}; font-weight:600; font-size:13px; ${canEditCustomer ? '' : 'opacity:0.75;'}">
                      <input type="radio" name="detail-cust-cat" value="${cat}" ${selected.category === cat ? 'checked' : ''} ${canEditCustomer ? '' : 'disabled'} style="accent-color:var(--color-blue-600);">
                      <span>Group ${cat}</span>
                    </label>
                  `).join('')}
                </div>
                ${!canEditCustomer ? `<span class="form-hint">Editing customer account info requires Admin or Tender Team rights.</span>` : ''}
              </div>

              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <strong style="font-size:13.5px;">Saved Excel Templates (${selected.templates.length})</strong>
                  <button class="btn btn-secondary btn-sm" data-nav="upload-tender">Upload Tender</button>
                </div>

                ${selected.templates.length ? `
                  <div style="display:flex; flex-direction:column; gap:10px;">
                    ${selected.templates.map(tpl => `
                      <div class="template-card">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                          <div>
                            <div style="font-weight:600; font-size:13.5px; color:var(--color-navy-800);">${escapeHtml(tpl.name)}</div>
                            <div style="font-size:12px; color:var(--color-text-muted); margin-top:2px;">
                              Sheet: <span class="mono">${escapeHtml(tpl.sheet)}</span> • Header Row #${tpl.headerRow}
                            </div>
                          </div>
                          ${tpl.isDefault ? `<span class="badge badge-success">Default</span>` : `<span class="badge badge-neutral">Saved</span>`}
                        </div>
                        <div class="template-chip-list">
                          ${tpl.mappings.map(m => `<span class="template-chip">${escapeHtml(m)}</span>`).join('')}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div style="padding:14px; border:1px dashed var(--color-border-strong); border-radius:8px; text-align:center; font-size:12.5px; color:var(--color-text-muted);">
                    No saved Excel templates yet. Upload a tender and save column mappings to create one.
                  </div>
                `}
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  },

  bind(app) {
    document.querySelectorAll('[data-select-cust]').forEach(row => {
      row.addEventListener('click', () => {
        this.selectedId = row.dataset.selectCust;
        app.render();
      });
    });

    const addBtn = document.getElementById('btn-add-customer');
    const emptyAddBtn = document.getElementById('btn-empty-add-customer');
    if (addBtn) addBtn.addEventListener('click', () => this.openAddCustomerModal(app));
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', () => this.openAddCustomerModal(app));

    const canEditCustomer = app.hasPermission ? app.hasPermission('edit_customer') : true;

    const editBtn = document.getElementById('btn-edit-cust');
    if (editBtn && canEditCustomer) {
      editBtn.addEventListener('click', () => {
        const cust = app.state.customers.find(c => c.id === (this.selectedId || (app.state.customers[0] && app.state.customers[0].id)));
        if (cust) this.openEditCustomerModal(app, cust);
      });
    }

    document.querySelectorAll('input[name="detail-cust-cat"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (!canEditCustomer) return;
        const cust = app.state.customers.find(c => c.id === (this.selectedId || (app.state.customers[0] && app.state.customers[0].id)));
        if (!cust) return;
        const prevCat = cust.category || 'A';
        const nextCat = radio.value;
        if (nextCat === prevCat) return;

        window.TMS.Components.confirmDialog({
          title: 'Confirm Category Change',
          message: `Change ${cust.name}'s Customer Category from Group ${prevCat} to Group ${nextCat}? This changes the BNS Product Master pricing tier used for this customer.`,
          confirmLabel: `Confirm Group ${nextCat}`,
          confirmClass: 'btn-primary',
          onConfirm: () => {
            cust.category = nextCat;
            if (app.state.selectedCustomerId === cust.id) {
              app.state.selectedCustomerCategory = cust.category;
            }
            window.TMS.Components.showToast('Category updated', `${cust.name} set to Group ${cust.category}.`, 'info');
            app.render();
          },
          onCancel: () => {
            app.render();
          }
        });
      });
    });

    const delBtn = document.getElementById('btn-del-cust');
    if (delBtn && canEditCustomer) {
      delBtn.addEventListener('click', () => {
        const cust = app.state.customers.find(c => c.id === (this.selectedId || (app.state.customers[0] && app.state.customers[0].id)));
        if (!cust) return;
        window.TMS.Components.confirmDialog({
          title: 'Remove Customer',
          message: `Remove ${cust.name} (${cust.code}) from Customer Management?`,
          confirmLabel: 'Remove',
          onConfirm: () => {
            app.state.customers = app.state.customers.filter(c => c.id !== cust.id);
            this.selectedId = app.state.customers[0] ? app.state.customers[0].id : null;
            if (app.state.selectedCustomerId === cust.id) {
              app.state.selectedCustomerId = this.selectedId;
            }
            app.render();
          }
        });
      });
    }
  }
};
