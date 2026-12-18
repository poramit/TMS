/* ==========================================================================
   TMS Enterprise — Reusable UI Component Helpers
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.Components = (function () {
  const icon = (name, size, cls) => window.TMS.Icons(name, size, cls);

  function fmtCurrency(val) {
    if (val === null || val === undefined || val === 0) return '£0.00';
    return '£' + Number(val).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadge(status) {
    const map = {
      'Matched': 'badge-success',
      'Approved': 'badge-success',
      'Exported': 'badge-success',
      'Active': 'badge-success',
      'Mapped': 'badge-success',
      'Automatically Suggested': 'badge-info',
      'Matching in Progress': 'badge-info',
      'Multiple Matches': 'badge-info',
      'Pending Review': 'badge-navy',
      'Manual Review': 'badge-warning',
      'Mapping Required': 'badge-warning',
      'Needs Review': 'badge-warning',
      'Manual Mapping': 'badge-warning',
      'Pending Upload': 'badge-neutral',
      'Discontinued': 'badge-neutral',
      'Unmapped': 'badge-error',
      'Unmatched': 'badge-error',
      'Returned': 'badge-error',
      'Price Missing': 'badge-error',
      'Awarded (78%)': 'badge-success',
      'Partially Awarded': 'badge-info',
      'Pending Outcome': 'badge-warning',
      'Lost': 'badge-error',
      'Lost (Price)': 'badge-error'
    };
    const cls = map[status] || 'badge-neutral';
    return `<span class="badge ${cls}"><span class="badge-dot"></span>${escapeHtml(status)}</span>`;
  }

  function renderWorkflowStepper(activeStep) {
    const steps = [
      { num: 1, label: 'Upload Excel', route: 'upload-tender' },
      { num: 2, label: 'Preview Excel', route: 'upload-tender' },
      { num: 3, label: 'Map Columns', route: 'product-mapping' },
      { num: 4, label: 'Match Products', route: 'product-matching' },
      { num: 5, label: 'Review Tender', route: 'tender-review' },
      { num: 6, label: 'Export', route: 'tender-review' }
    ];

    return `
      <div class="workflow-stepper" role="navigation" aria-label="Tender workflow steps">
        ${steps.map(s => {
          const state = s.num < activeStep ? 'done' : s.num === activeStep ? 'active' : '';
          return `
            <div class="step-item ${state}" data-nav="${s.route}" data-step="${s.num}">
              <div class="step-num">${s.num < activeStep ? icon('check', 14) : s.num}</div>
              <div class="step-text">
                <div class="step-kicker">Step ${s.num}</div>
                <div class="step-title">${s.label}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCustomerContextStrip(state, rightBadgeText = '') {
    const activeTender = (state.tenders || []).find(t => t.id === state.activeTenderId) || null;
    const custId = (activeTender && activeTender.customerId) || state.selectedCustomerId;
    const custNameFallback = activeTender && activeTender.customerName;
    const cust = (state.customers || []).find(c =>
      (custId && c.id === custId) || (custNameFallback && c.name === custNameFallback)
    ) || null;

    const customerName = (cust && cust.name) || custNameFallback || 'Customer';
    const category = (activeTender && activeTender.customerCategory) || (cust && cust.category) || state.selectedCustomerCategory || 'A';

    const wb = state.activeTenderWorkbook || state.uploadedWorkbook;
    const sheetIdx = state.activeTenderWorkbook ? (state.activeTenderSheetIdx || 0) : (state.activeSheetIdx || 0);
    const sheet = wb && wb.sheets ? (wb.sheets[sheetIdx] || wb.sheets[0]) : null;

    const fileName = (wb && wb.fileName) || (activeTender && activeTender.fileName) || '—';
    const sheetName = (sheet && sheet.name) || (activeTender && activeTender.sheetName) || 'Sheet1';
    const tenderRef = (activeTender && activeTender.reference) || (wb && wb.tenderRef) || '—';
    const lineCount = (state.lineItems && state.lineItems.length) || (sheet && sheet.rows) || (activeTender && activeTender.lineCount) || 0;
    const badgeText = rightBadgeText || `${lineCount} Line Items`;

    return `
      <div class="context-strip">
        <div class="context-strip-items">
          <div>
            <div class="context-kv-label">Selected Customer</div>
            <div class="context-kv-value">${escapeHtml(customerName)}</div>
          </div>
          <div>
            <div class="context-kv-label">Category</div>
            <div class="context-kv-value">Category ${escapeHtml(category)}</div>
          </div>
          <div>
            <div class="context-kv-label">Tender Reference</div>
            <div class="context-kv-value">${escapeHtml(tenderRef)}</div>
          </div>
          <div>
            <div class="context-kv-label">Excel File Name</div>
            <div class="context-kv-value mono">${escapeHtml(fileName)}</div>
          </div>
          <div>
            <div class="context-kv-label">Worksheet Name</div>
            <div class="context-kv-value mono">${escapeHtml(sheetName)}</div>
          </div>
        </div>
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.22);">
            ${escapeHtml(badgeText)}
          </span>
        </div>
      </div>
    `;
  }

  function showToast(title, desc = '', tone = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    el.innerHTML = `
      <div style="margin-top:1px;">${icon(tone === 'success' ? 'checkCircle' : tone === 'warning' ? 'alertTriangle' : tone === 'error' ? 'alertCircle' : 'sparkles', 16)}</div>
      <div style="flex:1; min-width:0;">
        <div style="font-weight:600; font-size:13px;">${escapeHtml(title)}</div>
        ${desc ? `<div style="font-size:12px; color:rgba(255,255,255,0.78); margin-top:2px;">${escapeHtml(desc)}</div>` : ''}
      </div>
    `;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 200ms';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  let activeModalOnClose = null;

  function openModal({ title, bodyHtml, footerHtml = '', size = '', onClose = null }) {
    const backdrop = document.getElementById('modal-backdrop');
    const panel = document.getElementById('modal-panel');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const footerEl = document.getElementById('modal-footer');

    activeModalOnClose = typeof onClose === 'function' ? onClose : null;
    panel.className = `modal-panel ${size}`;
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml || `<button class="btn btn-secondary" data-modal-close>Close</button>`;
    footerEl.style.display = 'flex';
    backdrop.classList.add('open');

    backdrop.querySelectorAll('[data-modal-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(false));
    });
  }

  function closeModal(skipOnClose = false) {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.remove('open');
    const cb = activeModalOnClose;
    activeModalOnClose = null;
    if (!skipOnClose && cb) cb();
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirm', confirmClass = 'btn-danger', onConfirm, onCancel }) {
    openModal({
      title,
      size: 'sm',
      bodyHtml: `<p style="margin:0; color:var(--color-text-secondary); line-height:1.6;">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button class="btn btn-secondary" data-modal-close>Cancel</button>
        <button class="btn ${confirmClass}" id="modal-confirm-action">${escapeHtml(confirmLabel)}</button>
      `,
      onClose: onCancel
    });
    const confirmBtn = document.getElementById('modal-confirm-action');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        closeModal(true);
        if (onConfirm) onConfirm();
      });
    }
  }

  function renderTableSkeleton(cols = 6, rows = 5) {
    let html = `<div style="padding:18px 20px; display:flex; flex-direction:column; gap:14px;">`;
    for (let r = 0; r < rows; r++) {
      html += `<div style="display:grid; grid-template-columns:repeat(${cols}, 1fr); gap:14px;">`;
      for (let c = 0; c < cols; c++) {
        html += `<div class="skeleton-line" style="width:${c === 1 ? '85%' : '65%'};"></div>`;
      }
      html += `</div>`;
    }
    html += `</div>`;
    return html;
  }

  return {
    fmtCurrency,
    escapeHtml,
    statusBadge,
    renderWorkflowStepper,
    renderCustomerContextStrip,
    showToast,
    openModal,
    closeModal,
    confirmDialog,
    renderTableSkeleton
  };
})();
