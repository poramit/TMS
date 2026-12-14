/* ==========================================================================
   SCREEN 1: Login Page (BNS Group — Tender Management System)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens.login = {
  render() {
    const icon = (n, s) => window.TMS.Icons(n, s);
    return `
      <div class="login-page">
        <!-- Left Corporate Brand Panel -->
        <div class="login-hero">
          <div style="display:flex; align-items:center; gap:12px; position:relative; z-index:1;">
            <div class="brand-mark" style="width:40px; height:40px;">
              ${icon('layers', 22)}
            </div>
            <div>
              <div style="font-size:18px; font-weight:700; letter-spacing:0.02em;">BNS Group — TMS</div>
              <div style="font-size:11.5px; color:rgba(255,255,255,0.65); text-transform:uppercase; letter-spacing:0.06em;">Tender Management System</div>
            </div>
          </div>

          <div class="login-hero-content">
            <div class="login-hero-kicker">
              ${icon('sparkles', 14)}
              <span>BNS Group Sales &amp; Tender Operations</span>
            </div>
            <h1>From customer pharmacy Excel to BNS Best Price quote — in one unified workflow.</h1>
            <p>
              Eliminate manual BNS Code lookups across Sales and Tender Teams. Ingest customer Excel schedules (even when PIP codes are missing), match against the BNS Best Price Master, rework target prices, and track Awarded vs. Lost outcomes.
            </p>
            <div class="login-feature-list">
              <div class="login-feature-item">
                <div class="login-feature-icon">${icon('spreadsheet', 16)}</div>
                <div>
                  <div style="font-weight:600; font-size:13.5px;">Handles Missing PIP Codes &amp; Varying Descriptions</div>
                  <div style="font-size:12.5px; color:rgba(255,255,255,0.72);">Matches via PIP Code, NHS dm+d / Substitute ID, and Product Name (<code>Dmd Nm</code>).</div>
                </div>
              </div>
              <div class="login-feature-item">
                <div class="login-feature-icon">${icon('gitCompare', 16)}</div>
                <div>
                  <div style="font-weight:600; font-size:13.5px;">BNS Best Price, Target Rework &amp; Award Visibility</div>
                  <div style="font-size:12.5px; color:rgba(255,255,255,0.72);">Seamless handoff between Sales Team and Tender Team with post-submission win/loss tracking.</div>
                </div>
              </div>
            </div>
          </div>

          <div style="font-size:12px; color:rgba(255,255,255,0.55); position:relative; z-index:1;">
            BNS Group Pharmaceutical Supply • Phase 1 Interactive UI Prototype
          </div>
        </div>

        <!-- Right Sign-In Form -->
        <div class="login-form-pane">
          <div class="login-card">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:18px;">
              <span class="badge badge-navy">BNS Group Portal</span>
              <span class="badge badge-info">UI Prototype</span>
            </div>
            <h2>Welcome back</h2>
            <p class="login-card-sub">Sign in to the BNS Group TMS workspace to process customer pharmacy tenders.</p>

            <form id="login-form" style="display:flex; flex-direction:column; gap:16px;">
              <div class="form-group">
                <label class="form-label" for="login-email">BNS Work Email</label>
                <input id="login-email" type="email" class="form-control" value="aarav.patel@bnsgroup.co.uk" required>
              </div>

              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <label class="form-label" for="login-password">Password</label>
                  <a href="#" id="forgot-password-link" style="font-size:12px; font-weight:500;">Forgot password?</a>
                </div>
                <div style="position:relative;">
                  <input id="login-password" type="password" class="form-control" style="width:100%; padding-right:42px;" value="••••••••••••" required>
                  <button type="button" id="toggle-pwd-btn" class="btn-ghost" style="position:absolute; right:4px; top:3px; height:30px; width:34px; border:none; border-radius:5px; cursor:pointer; display:flex; align-items:center; justify-content:center;" aria-label="Toggle password visibility">
                    ${icon('eye', 15)}
                  </button>
                </div>
              </div>

              <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--color-text-secondary); cursor:pointer;">
                <input type="checkbox" checked style="accent-color:var(--color-blue-600); width:15px; height:15px;">
                <span>Remember me on this workstation</span>
              </label>

              <button type="submit" class="btn btn-primary btn-lg" style="width:100%; margin-top:4px;">
                <span>Sign In to BNS TMS</span>
                ${icon('arrowRight', 16)}
              </button>
            </form>

            <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--color-border); font-size:12px; color:var(--color-text-muted); text-align:center;">
              Prototype Demo: Click <strong>Sign In to BNS TMS</strong> to enter the workspace.
            </div>
          </div>
        </div>
      </div>
    `;
  },

  bind(app) {
    const form = document.getElementById('login-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        app.navigate('dashboard');
        window.TMS.Components.showToast('Signed in as Aarav Patel', 'BNS Group Tender Team workspace loaded.', 'success');
      });
    }

    const pwdInput = document.getElementById('login-password');
    const toggleBtn = document.getElementById('toggle-pwd-btn');
    if (pwdInput && toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        pwdInput.type = pwdInput.type === 'password' ? 'text' : 'password';
      });
    }

    const forgot = document.getElementById('forgot-password-link');
    if (forgot) {
      forgot.addEventListener('click', (e) => {
        e.preventDefault();
        window.TMS.Components.openModal({
          title: 'Reset BNS TMS Password',
          size: 'sm',
          bodyHtml: `
            <p style="margin:0 0 14px; font-size:13.5px; color:var(--color-text-secondary);">
              Enter your BNS Group corporate email address to simulate a password recovery notification.
            </p>
            <div class="form-group">
              <label class="form-label">Work Email</label>
              <input type="email" class="form-control" value="aarav.patel@bnsgroup.co.uk">
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="send-reset-btn">Send Reset Link</button>
          `
        });
        const sendBtn = document.getElementById('send-reset-btn');
        if (sendBtn) {
          sendBtn.addEventListener('click', () => {
            window.TMS.Components.closeModal();
            window.TMS.Components.showToast('Reset link simulated', 'Password recovery UI confirmation displayed.', 'info');
          });
        }
      });
    }
  }
};
