/* ==========================================================================
   SCREEN 12: Settings (User Profile, User Management & Live Role Permissions)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.settings = {
  activeSection: 'profile', // 'profile' | 'users' | 'roles' | 'company' | 'preferences'

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, statusBadge } = window.TMS.Components;
    const user = (state && state.currentUser) || window.TMS.MockData.currentUser;
    const canManageUsers = window.TMS.App && window.TMS.App.hasPermission
      ? window.TMS.App.hasPermission('manage_users')
      : user.role === 'Admin';

    const allSections = [
      { id: 'profile', label: 'User Profile', icon: 'user', adminOnly: false },
      { id: 'users', label: 'User Management', icon: 'users', adminOnly: true },
      { id: 'roles', label: 'Roles & Permissions', icon: 'shield', adminOnly: true },
      { id: 'company', label: 'Company Information', icon: 'building', adminOnly: true },
      { id: 'preferences', label: 'Application Preferences', icon: 'settings', adminOnly: true }
    ];
    const sections = allSections.filter(s => canManageUsers || !s.adminOnly);
    if (!sections.some(s => s.id === this.activeSection)) {
      this.activeSection = 'profile';
    }

    const permDefs = window.TMS.MockData.permissionDefs || [];
    const rolePerms = (state && state.rolePermissions) || window.TMS.MockData.defaultRolePermissions || {};
    const roleList = ['Admin', 'Sales Team', 'Tender Team', 'Commercial Approver'];
    const usersList = (state && Array.isArray(state.users)) ? state.users : (window.TMS.MockData.teamUsers || []);

    let panelHtml = '';
    if (this.activeSection === 'profile') {
      const myPerms = user.role === 'Admin'
        ? permDefs.map(p => ({ ...p, granted: true }))
        : permDefs.map(p => ({ ...p, granted: Boolean(rolePerms[user.role] && rolePerms[user.role][p.key]) }));

      panelHtml = `
        <div class="card">
          <div class="card-header"><h3 class="card-title">User Profile</h3></div>
          <div class="card-body" style="display:grid; gap:16px;">
            <div style="display:flex; align-items:center; gap:16px;">
              <div class="user-avatar-sm" style="width:56px; height:56px; font-size:18px;">${escapeHtml(user.initials || 'TP')}</div>
              <div>
                <div style="font-weight:700; font-size:16px;">${escapeHtml(user.name)}</div>
                <div style="color:var(--color-text-muted); font-size:13px;">${escapeHtml(user.role)}${user.title && user.title !== user.role ? ' • ' + escapeHtml(user.title) : ''} • ${escapeHtml(user.department || 'BNS Group')}</div>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              <div class="form-group"><label class="form-label">Full Name</label><input id="prof-name" class="form-control" value="${escapeHtml(user.name)}"></div>
              <div class="form-group"><label class="form-label">Work Email</label><input class="form-control" value="${escapeHtml(user.email)}" disabled></div>
              <div class="form-group"><label class="form-label">Phone</label><input id="prof-phone" class="form-control" value="${escapeHtml(user.phone || '')}"></div>
              <div class="form-group"><label class="form-label">Assigned Role</label><input class="form-control" value="${escapeHtml(user.role)}" disabled></div>
            </div>
            <div style="padding:12px 14px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-bg-subtle);">
              <div style="font-size:12.5px; font-weight:600; margin-bottom:8px; color:var(--color-text-primary);">Active Rights for ${escapeHtml(user.role)}</div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${myPerms.map(p => `
                  <span class="badge ${p.granted ? 'badge-success' : 'badge-neutral'}">
                    ${p.granted ? '✓' : '✕'} ${escapeHtml(p.label)}
                  </span>
                `).join('')}
              </div>
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <button class="btn btn-primary" id="btn-save-profile">Save Profile</button>
            </div>
          </div>
        </div>
      `;
    } else if (this.activeSection === 'users') {
      panelHtml = `
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">User Management</h3><p class="card-subtitle">Manage Admin, Sales Team, Tender Team, and Commercial Approver accounts</p></div>
            <button class="btn btn-primary btn-sm" id="btn-invite-user">${icon('plus', 14)} Add User</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Title</th><th>Status</th><th style="text-align:right;">Actions</th></tr></thead>
              <tbody>
                ${usersList.map(u => `
                  <tr>
                    <td style="font-weight:600;">${escapeHtml(u.name)}</td>
                    <td class="mono" style="color:var(--color-text-secondary); font-size:12.5px;">${escapeHtml(u.email)}</td>
                    <td><span class="badge ${u.role === 'Admin' ? 'badge-navy' : 'badge-info'}">${escapeHtml(u.role)}</span></td>
                    <td style="color:var(--color-text-secondary);">${escapeHtml(u.title || u.role)}</td>
                    <td>${statusBadge(u.status || 'Active')}</td>
                    <td>
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="icon-btn" title="Edit User & Role" data-edit-user="${escapeHtml(u.email)}">${icon('edit', 14)}</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (this.activeSection === 'roles') {
      panelHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Roles and Permissions Matrix</h3>
              <p class="card-subtitle">Admin controls live access rights for Sales Team (e.g., Amit Porwal), Tender Team, and Commercial Approver</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Permission</th>
                  ${roleList.map(r => `<th>${escapeHtml(r)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${permDefs.map(perm => `
                  <tr>
                    <td style="font-weight:500;">${escapeHtml(perm.label)}</td>
                    ${roleList.map(role => {
                      const isAdmin = role === 'Admin';
                      const checked = isAdmin || Boolean(rolePerms[role] && rolePerms[role][perm.key]);
                      return `
                        <td>
                          <input
                            type="checkbox"
                            data-perm-role="${escapeHtml(role)}"
                            data-perm-key="${escapeHtml(perm.key)}"
                            ${checked ? 'checked' : ''}
                            ${isAdmin ? 'disabled title="Admin always retains full access"' : ''}
                            style="accent-color:var(--color-blue-600); width:16px; height:16px; cursor:${isAdmin ? 'not-allowed' : 'pointer'};"
                          >
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="card-footer" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
            <span style="font-size:12px; color:var(--color-text-muted);">Changes apply immediately to all users in each role (sign in as Amit Porwal to verify Sales Team rights).</span>
            <button class="btn btn-primary btn-sm" id="btn-save-role-perms">Update Permissions</button>
          </div>
        </div>
      `;
    } else if (this.activeSection === 'company') {
      panelHtml = `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Company Information — BNS Group</h3></div>
          <div class="card-body" style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group" style="grid-column:1 / -1;"><label class="form-label">Legal Company Name</label><input class="form-control" value="BNS Group Ltd (Pharmaceutical Wholesale &amp; Tenders)"></div>
            <div class="form-group"><label class="form-label">UK VAT / MHRA WDA(H) Ref</label><input class="form-control mono" value="GB-WDA-48291-BNS"></div>
            <div class="form-group"><label class="form-label">Primary Tender Currency</label><select class="form-select"><option selected>GBP (£)</option><option>EUR (€)</option><option>USD ($)</option></select></div>
            <div class="form-group" style="grid-column:1 / -1;"><label class="form-label">Headquarters Address</label><input class="form-control" value="BNS Distribution Centre, Unit 14, Crawley Business Park, UK"></div>
            <div style="grid-column:1 / -1; display:flex; justify-content:flex-end;">
              <button class="btn btn-primary" data-save-settings>Save Company Details</button>
            </div>
          </div>
        </div>
      `;
    } else {
      panelHtml = `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Application Preferences</h3></div>
          <div class="card-body" style="display:grid; gap:16px;">
            <div class="form-group">
              <label class="form-label">Auto-Match Confidence Threshold (80%)</label>
              <input type="range" min="50" max="98" value="80" style="accent-color:var(--color-blue-600);">
              <span class="form-hint">Matches below this confidence score are automatically flagged for Manual Review.</span>
            </div>
            <div class="form-group">
              <label class="form-label">Fallback Matching When PIP Code Is Blank</label>
              <select class="form-select" style="max-width:340px;"><option selected>Match via NHS dm+d ID &amp; Dmd Nm (Product Name)</option><option>Match via Dmd Nm Only</option></select>
            </div>
            <label style="display:flex; align-items:center; gap:8px; font-size:13.5px;">
              <input type="checkbox" checked style="accent-color:var(--color-blue-600);"> Preserve customer workbook formulas and formatting during export
            </label>
            <div style="display:flex; justify-content:flex-end;">
              <button class="btn btn-primary" data-save-settings>Save Preferences</button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Configure user profile, team permissions, company metadata, and matching preferences.</p>
        </div>
      </div>

      <div class="settings-layout">
        <nav class="settings-nav" aria-label="Settings sections">
          ${sections.map(s => `
            <button class="settings-nav-btn ${this.activeSection === s.id ? 'active' : ''}" data-settings-sec="${s.id}">
              ${icon(s.icon, 16)}
              <span>${s.label}</span>
            </button>
          `).join('')}
        </nav>
        <div>${panelHtml}</div>
      </div>
    `;
  },

  bind(app) {
    document.querySelectorAll('[data-settings-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeSection = btn.dataset.settingsSec;
        app.render();
      });
    });

    const saveProfileBtn = document.getElementById('btn-save-profile');
    if (saveProfileBtn) {
      saveProfileBtn.addEventListener('click', () => {
        const name = (document.getElementById('prof-name') && document.getElementById('prof-name').value.trim()) || app.state.currentUser.name;
        const phone = (document.getElementById('prof-phone') && document.getElementById('prof-phone').value.trim()) || '';
        app.state.currentUser.name = name;
        app.state.currentUser.phone = phone;
        app.state.currentUser.initials = name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
        const uRec = (app.state.users || []).find(u => u.email.toLowerCase() === app.state.currentUser.email.toLowerCase());
        if (uRec) {
          uRec.name = name;
          uRec.phone = phone;
          uRec.initials = app.state.currentUser.initials;
        }
        window.TMS.Components.showToast('Profile updated', 'Saved profile details.', 'success');
        app.render();
      });
    }

    const savePermsBtn = document.getElementById('btn-save-role-perms');
    if (savePermsBtn) {
      savePermsBtn.addEventListener('click', () => {
        const nextPerms = JSON.parse(JSON.stringify(app.state.rolePermissions || {}));
        document.querySelectorAll('[data-perm-role][data-perm-key]').forEach(chk => {
          const role = chk.dataset.permRole;
          const key = chk.dataset.permKey;
          if (!role || !key || role === 'Admin') return;
          if (!nextPerms[role]) nextPerms[role] = {};
          nextPerms[role][key] = chk.checked;
        });
        app.state.rolePermissions = nextPerms;
        app.saveState();
        window.TMS.Components.showToast('Permissions updated', 'Role rights saved and applied across the system.', 'success');
        app.render();
      });
    }

    document.querySelectorAll('[data-save-settings]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.TMS.Components.showToast('Settings saved', 'Preferences updated.', 'success');
      });
    });

    const inv = document.getElementById('btn-invite-user');
    if (inv) {
      inv.addEventListener('click', () => {
        window.TMS.Components.openModal({
          title: 'Add New User',
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group"><label class="form-label">Full Name <span class="req">*</span></label><input id="nu-name" class="form-control" placeholder="e.g., Meera Iyer"></div>
              <div class="form-group"><label class="form-label">Work Email <span class="req">*</span></label><input id="nu-email" type="email" class="form-control" placeholder="meera.iyer@bnsgroup.co.uk"></div>
              <div class="form-group"><label class="form-label">Password <span class="req">*</span></label><input id="nu-pass" type="text" class="form-control" value="Sales@123"></div>
              <div class="form-group"><label class="form-label">Role</label>
                <select id="nu-role" class="form-select">
                  <option value="Sales Team" selected>Sales Team</option>
                  <option value="Tender Team">Tender Team</option>
                  <option value="Commercial Approver">Commercial Approver</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">Job Title</label><input id="nu-title" class="form-control" placeholder="e.g., Sales Member"></div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="send-invite-btn">Create User</button>
          `
        });
        document.getElementById('send-invite-btn').addEventListener('click', () => {
          const name = document.getElementById('nu-name').value.trim();
          const email = document.getElementById('nu-email').value.trim();
          const password = document.getElementById('nu-pass').value;
          const role = document.getElementById('nu-role').value;
          const title = document.getElementById('nu-title').value.trim() || role;
          if (!name || !email || !password) {
            window.TMS.Components.showToast('Missing fields', 'Name, email, and password are required.', 'error');
            return;
          }
          if ((app.state.users || []).some(u => u.email.toLowerCase() === email.toLowerCase())) {
            window.TMS.Components.showToast('Duplicate email', 'A user with this email already exists.', 'error');
            return;
          }
          app.state.users.push({
            name,
            initials: name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase(),
            email,
            password,
            role,
            title,
            department: role === 'Sales Team' ? 'BNS Group • Pharmacy Sales' : 'BNS Group • Tender & Pricing',
            phone: '',
            status: 'Active',
            lastActive: 'Just added'
          });
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('User created', `${name} (${role}) can now sign in with ${email}.`, 'success');
          app.render();
        });
      });
    }

    document.querySelectorAll('[data-edit-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        const emailKey = String(btn.dataset.editUser || '').toLowerCase();
        const u = (app.state.users || []).find(x => String(x.email || '').toLowerCase() === emailKey);
        if (!u) return;
        const { escapeHtml } = window.TMS.Components;
        window.TMS.Components.openModal({
          title: `Edit User — ${u.name}`,
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group"><label class="form-label">Work Email</label><input class="form-control" value="${escapeHtml(u.email)}" disabled></div>
              <div class="form-group"><label class="form-label">Role</label>
                <select id="eu-role" class="form-select">
                  ${['Admin', 'Sales Team', 'Tender Team', 'Commercial Approver'].map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label class="form-label">Title</label><input id="eu-title" class="form-control" value="${escapeHtml(u.title || u.role)}"></div>
              <div class="form-group"><label class="form-label">Password</label><input id="eu-pass" type="text" class="form-control" value="${escapeHtml(u.password || '')}"></div>
              <div class="form-group"><label class="form-label">Status</label>
                <select id="eu-status" class="form-select">
                  <option value="Active" ${u.status !== 'Inactive' ? 'selected' : ''}>Active</option>
                  <option value="Inactive" ${u.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                </select>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-edit-user">Save User</button>
          `
        });

        document.getElementById('save-edit-user').addEventListener('click', () => {
          u.role = document.getElementById('eu-role').value;
          u.title = document.getElementById('eu-title').value.trim() || u.role;
          u.password = document.getElementById('eu-pass').value;
          u.status = document.getElementById('eu-status').value;
          if (app.state.currentUser && app.state.currentUser.email.toLowerCase() === u.email.toLowerCase()) {
            app.state.currentUser.role = u.role;
            app.state.currentUser.title = u.title;
          }
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('User updated', `${u.name} (${u.role}) updated.`, 'success');
          app.render();
        });
      });
    });
  }
};
