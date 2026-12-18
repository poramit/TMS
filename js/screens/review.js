/* ==========================================================================
   SCREEN 10: Tender Review and Approval (+ Step 6 Export Preview)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['tender-review'] = {
  approved: false,

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, fmtCurrency, statusBadge, renderWorkflowStepper, renderCustomerContextStrip } = window.TMS.Components;

    const items = state.lineItems;
    if (!items.length) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">Tender Review &amp; Approval</h1>
            <p class="page-subtitle">Upload, map, and match a tender Excel file first to review commercial pricing and export.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender Excel</button>
          </div>
        </div>
        ${renderWorkflowStepper(5)}
        <div class="card">
          <div class="empty-state" style="padding:56px 24px;">
            <div class="empty-state-icon">${icon('checkCircle', 26)}</div>
            <h4>No Tender Ready for Review</h4>
            <p>Once you upload a customer Excel workbook and complete mapping/matching, the summary and approval controls will appear here.</p>
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender</button>
          </div>
        </div>
      `;
    }
    const totalProducts = items.length;
    const matchedProducts = items.filter(i => i.status === 'Matched').length;
    const unmatchedProducts = items.filter(i => i.status === 'Unmatched').length;
    const missingPrices = items.filter(i => !i.finalPrice || i.finalPrice <= 0).length;
    const manuallyMatched = items.filter(i => i.manualOverride).length;

    const activeTender = state.tenders.find(x => x.id === state.activeTenderId);
    const isApproved = activeTender ? ['Approved', 'Exported'].includes(activeTender.status) : this.approved;
    const canApprove = window.TMS.App && window.TMS.App.hasPermission ? window.TMS.App.hasPermission('approve_tender') : true;
    const canExport = window.TMS.App && window.TMS.App.hasPermission ? window.TMS.App.hasPermission('export_approved') : true;
    const canExportNow = canExport && isApproved;
    const exportDisabledReason = !canExport
      ? 'Requires Export Approved Tender Excel permission'
      : (!isApproved ? 'Export is enabled once this tender is approved' : '');

    const tenderValue = items.reduce((s, i) => s + i.qty * i.finalPrice, 0);

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Tender Review &amp; Approval — <span class="mono">${escapeHtml(state.activeTenderId)}</span></h1>
          <p class="page-subtitle">Final executive verification of matched SKUs, exceptions, and commercial pricing prior to native Excel export.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" data-nav="tender-processing">${icon('arrowLeft', 14)} Back to Processing Table</button>
          <button class="btn btn-navy" id="btn-export-preview" ${canExportNow ? '' : `disabled title="${escapeHtml(exportDisabledReason)}"`}>${icon('download', 15)} Export (.XLSX)</button>
        </div>
      </div>

      ${renderWorkflowStepper(isApproved ? 6 : 5)}

      ${renderCustomerContextStrip(state, `${matchedProducts} of ${totalProducts} Matched`)}

      ${isApproved ? `
        <div class="alert alert-success" style="margin-bottom:18px; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${icon('checkCircle', 18)}
            <span><strong>Tender Approved for Export:</strong> Commercial sign-off completed. Click <strong>Export (.XLSX)</strong> to preview and download the approved file.</span>
          </div>
          <span class="badge badge-success">Approved</span>
        </div>
      ` : `
        <div class="alert alert-info" style="margin-bottom:18px; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${icon('clock', 18)}
            <span><strong>Pending Approval:</strong> ${canApprove ? 'Review the tender below and click <strong>Approve Tender</strong> to enable Step 6 Export.' : 'Step 5 is view-only for your role. Step 6 <strong>Export (.XLSX)</strong> will be enabled once this tender is approved.'}</span>
          </div>
          <span class="badge badge-warning">Awaiting Approval</span>
        </div>
      `}

      <!-- 6 Summary KPIs -->
      <div class="kpi-grid kpi-grid-6">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Products</span></div>
          <div class="kpi-value">${totalProducts}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Matched Products</span></div>
          <div class="kpi-value" style="color:var(--color-success-700);">${matchedProducts}</div>
        </div>
        <div class="kpi-card ${unmatchedProducts ? 'highlight-warn' : ''}">
          <div class="kpi-top"><span class="kpi-label">Unmatched Products</span></div>
          <div class="kpi-value" style="color:${unmatchedProducts ? 'var(--color-error-700)' : 'inherit'};">${unmatchedProducts}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Missing Prices</span></div>
          <div class="kpi-value" style="color:${missingPrices ? 'var(--color-error-700)' : 'inherit'};">${missingPrices}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Manually Matched</span></div>
          <div class="kpi-value">${manuallyMatched}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Tender Value</span></div>
          <div class="kpi-value" style="font-size:20px; color:var(--color-navy-800);">${fmtCurrency(tenderValue)}</div>
        </div>
      </div>

      <div class="review-grid">
        <!-- Product Review Table -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Product Review Table</h3>
              <p class="card-subtitle">Line-item verification across customer codes, BNS Codes, and extended totals</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Customer Product Code</th>
                  <th>BNS Code</th>
                  <th>Qty</th>
                  <th>Pack Size</th>
                  <th>BNS Best Price</th>
                  <th>Final Price</th>
                  <th>Total Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(i => `
                  <tr class="${i.status === 'Unmatched' ? 'row-unmatched' : ''}">
                    <td class="tabular-nums">${i.sr}</td>
                    <td class="mono">${escapeHtml(i.custCode)}</td>
                    <td class="mono" style="font-weight:600;">${i.compCode ? escapeHtml(i.compCode) : '<span style="color:var(--color-error-700);">Missing</span>'}</td>
                    <td class="tabular-nums">${i.qty}</td>
                    <td>${escapeHtml(i.unit || '—')}</td>
                    <td class="tabular-nums" style="color:var(--color-text-muted);">${i.masterPrice ? fmtCurrency(i.masterPrice) : '—'}</td>
                    <td class="tabular-nums" style="font-weight:600;">${i.finalPrice ? fmtCurrency(i.finalPrice) : '—'}</td>
                    <td class="tabular-nums" style="font-weight:600;">${fmtCurrency(i.qty * i.finalPrice)}</td>
                    <td>${statusBadge(i.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Approval Section -->
        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Tender Team &amp; Sales Approval</h3>
                <p class="card-subtitle">Step 5: Review Approval Status • Step 6: Export Approved Pricing</p>
              </div>
              ${!canApprove ? `<span class="badge badge-neutral">View Only</span>` : ''}
            </div>
            <div class="card-body" style="display:flex; flex-direction:column; gap:14px;">
              <div class="form-group">
                <label class="form-label">Approver Notes</label>
                <textarea class="form-textarea" placeholder="Add commercial remarks or target price rework notes..." ${canApprove ? '' : 'disabled'}></textarea>
              </div>
              <div style="display:flex; flex-direction:column; gap:8px; font-size:13px;">
                <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" checked ${canApprove ? '' : 'disabled'} style="accent-color:var(--color-blue-600);"> Customer Excel column mapping verified</label>
                <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" checked ${canApprove ? '' : 'disabled'} style="accent-color:var(--color-blue-600);"> Master vs. Final Tender Price variance reviewed</label>
              </div>
              <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:4px;">
                <button class="btn btn-success" id="btn-approve-tender" style="flex:1;" ${canApprove ? '' : 'disabled title="View-only: requires Approve / Return Tenders permission"'}>${icon('checkCircle', 15)} Approve Tender</button>
                <button class="btn btn-warning-outline" id="btn-return-tender" style="flex:1;" ${canApprove ? '' : 'disabled title="View-only: requires Approve / Return Tenders permission"'}>${icon('alertTriangle', 15)} Return for Correction</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  bind(app) {
    const { openModal, closeModal, confirmDialog, showToast, fmtCurrency } = window.TMS.Components;

    const approveBtn = document.getElementById('btn-approve-tender');
    if (approveBtn) {
      approveBtn.addEventListener('click', () => {
        confirmDialog({
          title: 'Approve Tender for Export',
          message: `Approve ${app.state.activeTenderId} and mark it ready to export back into the customer's original Excel format?`,
          confirmLabel: 'Approve Tender',
          confirmClass: 'btn-success',
          onConfirm: () => {
            this.approved = true;
            const t = app.state.tenders.find(x => x.id === app.state.activeTenderId);
            if (t) t.status = 'Approved';
            showToast('Tender approved', `${app.state.activeTenderId} approved (UI Prototype).`, 'success');
            app.render();
          }
        });
      });
    }

    const returnBtn = document.getElementById('btn-return-tender');
    if (returnBtn) {
      returnBtn.addEventListener('click', () => {
        openModal({
          title: 'Return Tender for Correction',
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group">
                <label class="form-label">Return Reason</label>
                <select class="form-select">
                  <option>Resolve unmatched product lines</option>
                  <option>Adjust final tender pricing margin</option>
                  <option>Verify customer unit conversion</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Instructions for Analyst</label>
                <textarea class="form-textarea">Please map the remaining 2 unmatched SKUs before final submission.</textarea>
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-danger" id="confirm-return-btn">Return Tender</button>
          `
        });
        document.getElementById('confirm-return-btn').addEventListener('click', () => {
          this.approved = false;
          const t = app.state.tenders.find(x => x.id === app.state.activeTenderId);
          if (t) t.status = 'Returned';
          closeModal();
          showToast('Tender returned', 'Sent back to Tender Processing Table.', 'warning');
          app.navigate('tender-processing');
        });
      });
    }

    const expBtn = document.getElementById('btn-export-preview');
    if (expBtn) {
      expBtn.addEventListener('click', () => {
        const activeTender = app.state.tenders.find(x => x.id === app.state.activeTenderId);
        const isApproved = activeTender ? ['Approved', 'Exported'].includes(activeTender.status) : this.approved;
        const canExport = app.hasPermission ? app.hasPermission('export_approved') : true;
        if (!canExport || !isApproved) return;
        const { escapeHtml } = window.TMS.Components;
        const exportWb = app.state.activeTenderWorkbook || app.state.uploadedWorkbook;
        const exportSheetIdx = app.state.activeTenderWorkbook ? (app.state.activeTenderSheetIdx || 0) : app.state.activeSheetIdx;
        const workbookName = (exportWb && exportWb.fileName) || 'Tender_Workbook.xlsx';
        const plan = window.TMS.ExcelReader.buildExportPlan(exportWb, exportSheetIdx, app.state.lineItems);
        const colLetters = plan.headers.map((_, i) => i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(65 + (i - 26)));

        openModal({
          title: 'Step 6 — Native Customer Format Export Preview',
          size: 'lg',
          bodyHtml: `
            ${window.TMS.Components.renderCustomerContextStrip(app.state, 'Ready for Export')}
            <div class="alert alert-info" style="margin-bottom:14px;">
              <div>${window.TMS.Icons('spreadsheet', 18)}</div>
              <div>
                <strong>Export Preview (${escapeHtml(workbookName)}):</strong> Preserves the exact imported <code>${escapeHtml(plan.sheetName)}</code> customer template and columns, ${plan.appendedPriceCol ? `adding only <code>${escapeHtml(plan.priceColHeader)}</code>` : `updating <code>${escapeHtml(plan.priceColHeader)}</code> in place`}. Internal columns (<code>BNS Code</code>, <code>Final Tender Price</code>, <code>Status</code>) are excluded.
              </div>
            </div>
            <div class="excel-preview-frame">
              <table class="excel-grid">
                <thead>
                  <tr>
                    <th></th>
                    ${colLetters.map(l => `<th>${l}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${plan.metaRows.map((mRow, mIdx) => `
                    <tr class="excel-row-meta">
                      <td class="excel-row-num">${mIdx + 1}</td>
                      ${plan.headers.map((_, cIdx) => `<td>${escapeHtml(mRow[cIdx] || '')}</td>`).join('')}
                    </tr>
                  `).join('')}
                  <tr class="excel-row-header">
                    <td class="excel-row-num">${plan.headerRow}</td>
                    ${plan.headers.map((h, cIdx) => `<td style="${cIdx === plan.priceColIdx ? 'background:#EFF6FF; color:#142D4E;' : ''}">${escapeHtml(h)}</td>`).join('')}
                  </tr>
                  ${plan.rows.slice(0, 8).map((rowVals, idx) => `
                    <tr>
                      <td class="excel-row-num">${plan.rowNumbers[idx]}</td>
                      ${rowVals.map((val, cIdx) => {
            if (cIdx === plan.priceColIdx) {
              return `<td class="tabular-nums" style="background:#EFF6FF; color:#142D4E; font-weight:700;">${typeof val === 'number' ? fmtCurrency(val) : '—'}</td>`;
            }
            return `<td>${escapeHtml(val === undefined || val === null ? '' : String(val))}</td>`;
          }).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Close Preview</button>
            <button class="btn btn-primary" id="sim-download-xlsx">${window.TMS.Icons('download', 14)} Export Excel (.XLSX)</button>
          `
        });
        document.getElementById('sim-download-xlsx').addEventListener('click', async () => {
          const { blob, fileName } = await window.TMS.ExcelReader.exportWorkbook({
            workbook: exportWb,
            sheetIndex: exportSheetIdx,
            lineItems: app.state.lineItems,
            tenderId: app.state.activeTenderId || 'Tender'
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
          app.state.exportHistory.unshift({
            date: new Date().toISOString().slice(0, 16).replace('T', ' '),
            tenderId: app.state.activeTenderId || 'TND-NEW',
            customer: (app.state.customers.find(c => c.id === app.state.selectedCustomerId) || {}).name || 'Customer',
            fileName: a.download,
            formatPreserved: 'Yes',
            exportedBy: (app.state.currentUser && app.state.currentUser.name) || window.TMS.MockData.currentUser.name,
            value: app.state.lineItems.reduce((s, r) => s + r.qty * r.finalPrice, 0)
          });
          const activeTender = app.state.tenders.find(x => x.id === app.state.activeTenderId);
          if (activeTender) activeTender.status = 'Exported';
          if (app.saveState) app.saveState();
          closeModal();
          app.render();
          showToast('Excel tender exported', `Downloaded ${a.download} in original customer template format.`, 'success');
        });
      });
    }
  }
};
