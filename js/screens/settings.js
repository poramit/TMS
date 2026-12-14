/* ==========================================================================
   SCREEN 12: Settings (5 Sub-Screens)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.settings = {
  activeSection: 'profile', // 'profile' | 'users' | 'roles' | 'company' | 'preferences'

  render() {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, statusBadge } = window.TMS.Components;
    const user = window.TMS.MockData.currentUser;
    const sections = [
      { id: 'profile', label: 'User Profile', icon: 'user' },
      { id: 'users', label: 'User Management', icon: 'users' },
      { id: 'roles', label: 'Roles & Permissions', icon: 'shield' },
      { id: 'company', label: 'Company Information', icon: 'building' },
      { id: 'preferences', label: 'Application Preferences', icon: 'settings' }
    ];

    let panelHtml = '';
    if (this.activeSection === 'profile') {
      panelHtml = `
        <div class="card">
          <div class="card-header"><h3 class="card-title">User Profile</h3></div>
          <div class="card-body" style="display:grid; gap:16px;">
            <div style="display:flex; align-items:center; gap:16px;">
              <div class="user-avatar-sm" style="width:56px; height:56px; font-size:18px;">${user.initials}</div>
              <div>
                <div style="font-weight:700; font-size:16px;">${escapeHtml(user.name)}</div>
                <div style="color:var(--color-text-muted); font-size:13px;">${escapeHtml(user.role)} • ${escapeHtml(user.department)}</div>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" value="${escapeHtml(user.name)}"></div>
              <div class="form-group"><label class="form-label">Work Email</label><input class="form-control" value="${escapeHtml(user.email)}"></div>
              <div class="form-group"><label class="form-label">Phone</label><input class="form-control" value="${escapeHtml(user.phone)}"></div>
              <div class="form-group"><label class="form-label">Role</label><input class="form-control" value="${escapeHtml(user.role)}" disabled></div>
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <button class="btn btn-primary" data-save-settings>Save Profile</button>
            </div>
          </div>
        </div>
      `;
    } else if (this.activeSection === 'users') {
      panelHtml = `
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">User Management</h3><p class="card-subtitle">Manage procurement analysts, catalog leads, and commercial approvers</p></div>
            <button class="btn btn-primary btn-sm" id="btn-invite-user">${icon('plus', 14)} Invite User</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Last Active</th><th>Status</th></tr></thead>
              <tbody>
                ${window.TMS.MockData.teamUsers.map(u => `
                  <tr>
                    <td style="font-weight:600;">${escapeHtml(u.name)}</td>
                    <td style="color:var(--color-text-secondary);">${escapeHtml(u.email)}</td>
                    <td><span class="badge badge-navy">${escapeHtml(u.role)}</span></td>
                    <td style="color:var(--color-text-muted);">${escapeHtml(u.lastActive)}</td>
                    <td>${statusBadge(u.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (this.activeSection === 'roles') {
      const perms = [
        ['Upload & Map Customer Excel', true, true, true, false],
        ['Edit Final Tender Prices', true, true, true, false],
        ['Modify BNS Product Master', true, false, false, false],
        ['Approve & Export Completed Tenders', true, false, true, false],
        ['Manage Users & System Settings', true, false, false, false]
      ];
      panelHtml = `
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">Roles and Permissions Matrix</h3><p class="card-subtitle">Access control policies across TMS enterprise roles</p></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Permission</th><th>Admin</th><th>Sales Team</th><th>Tender Team</th><th>Commercial Approver</th></tr></thead>
              <tbody>
                ${perms.map(([name, ...vals]) => `
                  <tr>
                    <td style="font-weight:500;">${name}</td>
                    ${vals.map(v => `<td><input type="checkbox" ${v ? 'checked' : ''} style="accent-color:var(--color-blue-600); width:16px; height:16px;"></td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="card-footer" style="display:flex; justify-content:flex-end;">
            <button class="btn btn-primary btn-sm" data-save-settings>Update Permissions</button>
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

    document.querySelectorAll('[data-save-settings]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.TMS.Components.showToast('Settings saved', 'UI prototype preferences updated.', 'success');
      });
    });

    const inv = document.getElementById('btn-invite-user');
    if (inv) {
      inv.addEventListener('click', () => {
        window.TMS.Components.openModal({
          title: 'Invite Team Member',
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" placeholder="e.g., Meera Iyer"></div>
              <div class="form-group"><label class="form-label">Work Email</label><input class="form-control" placeholder="meera.iyer@apexindustrial.com"></div>
              <div class="form-group"><label class="form-label">Role</label><select class="form-select"><option>Tender Analyst</option><option>Commercial Approver</option><option>Catalog Specialist</option></select></div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="send-invite-btn">Send Invite</button>
          `
        });
        document.getElementById('send-invite-btn').addEventListener('click', () => {
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('Invitation simulated', 'User invite modal confirmed (UI prototype).', 'info');
        });
      });
    }
  }
};
