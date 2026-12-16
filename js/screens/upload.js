/* ==========================================================================
   SCREEN 4: Upload Tender (Customer Selection First + Mandatory Real Excel Upload)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['upload-tender'] = {
  showErrorDemo: false,
  errorMessage: '',

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, renderWorkflowStepper } = window.TMS.Components;
    const wb = (state.uploadedWorkbook && !state.uploadedWorkbook.submitted) ? state.uploadedWorkbook : null;
    const sheet = wb && wb.sheets ? (wb.sheets[state.activeSheetIdx] || wb.sheets[0]) : null;
    const selectedCustomer = state.customers.find(c => c.id === state.selectedCustomerId) || null;
    const activeCategory = selectedCustomer ? (selectedCustomer.category || 'A') : (state.selectedCustomerCategory || 'A');
    const uploaded = Boolean(state.hasUploadedExcel && wb && sheet);

    const colLetters = sheet ? sheet.headers.map((_, i) => i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(65 + (i - 26))) : [];

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Upload Customer Tender Excel</h1>
          <p class="page-subtitle">First select or create a customer and Category (A/B/C), then upload their <code>.xlsx</code> or <code>.csv</code> tender sheet (mandatory).</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="btn-header-submit-upload" ${uploaded ? '' : 'disabled title="Upload a tender file first"'}>
            <span>Submit &amp; Next Step</span>
            ${icon('arrowRight', 15)}
          </button>
        </div>
      </div>

      ${renderWorkflowStepper(uploaded ? 2 : 1)}

      ${this.showErrorDemo && this.errorMessage ? `
        <div class="alert alert-error" style="margin-bottom:18px;">
          <div>${icon('alertCircle', 18)}</div>
          <div style="flex:1;">
            <strong>Upload Validation Error</strong><br>
            ${escapeHtml(this.errorMessage)}
          </div>
        </div>
      ` : ''}

      <div class="upload-layout-grid">
        <!-- Step 1 (First): Customer Selection & Category A / B / C -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">1. Select Customer &amp; Category</h3>
              <p class="card-subtitle">Choose customer and pricing tier first</p>
            </div>
            <span class="badge badge-navy">Step 1</span>
          </div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:15px;">
            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <label class="form-label" for="upload-customer-search">Customer Selection <span class="req">*</span></label>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-quick-add-customer" style="height:24px; padding:0 8px; font-size:12px; color:var(--color-blue-600);">
                  ${icon('plus', 13)} New Customer
                </button>
              </div>
              <div class="customer-suggest-wrap">
                <span class="customer-suggest-icon">${icon('search', 15)}</span>
                <input
                  id="upload-customer-search"
                  type="text"
                  class="form-control customer-suggest-input"
                  placeholder="${state.customers.length ? 'Type customer name or code to search...' : 'No customers yet — click + New Customer'}"
                  value="${selectedCustomer ? escapeHtml(selectedCustomer.name) : ''}"
                  autocomplete="off"
                >
                <button type="button" class="customer-suggest-clear" id="upload-customer-clear" title="Clear &amp; show customers" aria-label="Clear customer search">
                  ${icon('x', 14)}
                </button>
                <div class="customer-suggest-menu" id="customer-suggest-menu" role="listbox"></div>
              </div>
              <span class="form-hint">
                ${selectedCustomer
                  ? `Selected: <strong class="mono">${escapeHtml(selectedCustomer.code)}</strong> • Contact: <strong>${escapeHtml(selectedCustomer.contact)}</strong>`
                  : 'Create a customer first using <strong>+ New Customer</strong> above.'}
              </span>
            </div>

            <!-- Customer Category Type: Three Radio Buttons (A / B / C) -->
            <div class="form-group">
              <label class="form-label">Customer Category Type (Group Pricing) <span class="req">*</span></label>
              <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
                ${['A', 'B', 'C'].map(cat => `
                  <label style="display:flex; align-items:center; justify-content:center; gap:7px; padding:9px 10px; border:1px solid ${activeCategory === cat ? 'var(--color-blue-600)' : 'var(--color-border-strong)'}; border-radius:7px; cursor:pointer; background:${activeCategory === cat ? 'var(--color-blue-50)' : '#fff'}; font-weight:600; font-size:13px;">
                    <input type="radio" name="upload-customer-category" value="${cat}" ${activeCategory === cat ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                    <span>Category ${cat}</span>
                  </label>
                `).join('')}
              </div>
              <span class="form-hint">Matches will pull <strong>Group ${activeCategory}</strong> prices from BNS Product Master.</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="upload-tender-ref">Tender Reference <span class="req">*</span></label>
              <input id="upload-tender-ref" type="text" class="form-control" placeholder="e.g., RFQ-2026-001" value="${wb && wb.tenderRef ? escapeHtml(wb.tenderRef) : ''}">
            </div>

            <div style="padding:12px 14px; border-radius:8px; background:var(--color-bg-subtle); border:1px solid var(--color-border); font-size:12.5px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <strong style="color:var(--color-text-primary);">Saved Customer Templates</strong>
                <span class="badge badge-info">${selectedCustomer ? selectedCustomer.templates.length : 0} Saved</span>
              </div>
              <div style="color:var(--color-text-muted); font-size:12px;">
                ${selectedCustomer && selectedCustomer.templates.length
                  ? `Default: <strong>${escapeHtml(selectedCustomer.templates[0].name)}</strong>`
                  : 'No saved templates yet. Upload an Excel sheet to configure column mapping.'}
              </div>
            </div>
          </div>
        </div>

        <!-- Step 2 (After Customer Selection): Mandatory Real Excel Upload -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">2. Upload Excel Workbook <span style="color:var(--color-error-600);">*</span></h3>
              <p class="card-subtitle">Mandatory: Upload <code>.xlsx</code> or <code>.csv</code> file${selectedCustomer ? ' for ' + escapeHtml(selectedCustomer.name) : ''}</p>
            </div>
            <span class="badge ${uploaded ? 'badge-success' : 'badge-warning'}">${uploaded ? 'File Uploaded' : 'Required'}</span>
          </div>
          <div class="card-body">
            <div class="dropzone" id="excel-dropzone">
              <div class="dropzone-icon">${icon('upload', 24)}</div>
              <div style="font-size:14.5px; font-weight:600; color:var(--color-text-primary);">
                Drag &amp; drop customer tender Excel file here
              </div>
              <div style="font-size:12.5px; color:var(--color-text-muted);">
                Supported formats: <strong>.XLSX</strong> and <strong>.CSV</strong> in browser (<code>.XLS</code> via Phase 2 backend)
              </div>
              <input type="file" id="excel-file-input" accept=".xlsx,.csv,.xls" style="display:none;">
              <button type="button" class="btn btn-primary btn-sm" id="browse-files-btn" style="margin-top:4px;">
                Browse Files
              </button>
            </div>

            ${uploaded ? `
              <!-- Selected File Information -->
              <div class="file-info-card">
                <div style="display:flex; align-items:center; gap:12px;">
                  <div style="width:38px; height:38px; border-radius:8px; background:#fff; border:1px solid var(--color-success-border); color:var(--color-success-700); display:flex; align-items:center; justify-content:center;">
                    ${icon('spreadsheet', 20)}
                  </div>
                  <div>
                    <div style="font-weight:600; font-size:13.5px; color:var(--color-text-primary);" class="mono">
                      ${escapeHtml(wb.fileName)}
                    </div>
                    <div style="font-size:12px; color:var(--color-text-secondary);">
                      Size: <strong>${escapeHtml(wb.fileSize)}</strong> • ${wb.sheets.length} Worksheet(s) • Header Row: <strong>#${sheet.headerRow}</strong> • <strong>${sheet.rows}</strong> data rows
                    </div>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="badge badge-success">Ready for Mapping</span>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-remove-excel" title="Remove uploaded file">${icon('trash', 14)} Remove</button>
                </div>
              </div>

              <!-- Worksheet Selection -->
              <div class="form-group" style="margin-top:16px;">
                <label class="form-label">Worksheet Selection (${wb.sheets.length} detected)</label>
                <div class="sheet-selector-grid">
                  ${wb.sheets.map((s, idx) => `
                    <div class="sheet-option ${idx === state.activeSheetIdx ? 'active' : ''}" data-select-sheet="${idx}">
                      <div style="display:flex; align-items:center; gap:9px;">
                        <input type="radio" name="ws" ${idx === state.activeSheetIdx ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                        <div>
                          <div style="font-weight:600; font-size:13px;" class="mono">${escapeHtml(s.name)}</div>
                          <div style="font-size:11.5px; color:var(--color-text-muted);">${s.rows} data rows • ${s.cols} columns</div>
                        </div>
                      </div>
                      ${idx === 0 ? `<span class="badge badge-info">Default</span>` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : `
              <div class="alert alert-warning" style="margin-top:16px;">
                <div>${icon('alertTriangle', 17)}</div>
                <div>
                  <strong>No Excel file uploaded yet.</strong><br>
                  Uploading a tender Excel file is mandatory before proceeding to Column Mapping.
                </div>
              </div>
            `}
          </div>
          <div class="card-footer" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
            <span style="font-size:12.5px; color:${uploaded ? 'var(--color-success-700)' : 'var(--color-text-muted)'}; font-weight:${uploaded ? '600' : '400'};">
              ${uploaded ? 'File parsed successfully — ready to submit to Column Mapping.' : 'Upload a .XLSX or .CSV file to enable submission.'}
            </span>
            <button type="button" class="btn btn-primary" id="btn-submit-upload" ${uploaded ? '' : 'disabled title="Upload an Excel file first"'}>
              <span>Submit &amp; Continue to Column Mapping</span>
              ${icon('arrowRight', 15)}
            </button>
          </div>
        </div>
      </div>

      <!-- Real Uploaded Excel Preview Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Excel Preview ${uploaded ? `— <span class="mono">${escapeHtml(sheet.name)}</span>` : ''}</h3>
            <p class="card-subtitle">${uploaded ? `Showing first ${sheet.sampleRows.length} rows of ${sheet.rows} detected rows (Header Row #${sheet.headerRow})` : 'Upload your Excel file above to inspect detected columns and rows'}</p>
          </div>
          ${uploaded ? `
            <div style="display:flex; align-items:center; gap:10px;">
              <span class="badge badge-navy">${sheet.cols} Columns Detected</span>
              <button class="btn btn-primary btn-sm" id="btn-preview-submit-upload">
                <span>Submit &amp; Map Columns</span>
                ${icon('arrowRight', 14)}
              </button>
            </div>
          ` : ''}
        </div>
        <div class="card-body" style="padding:0;">
          ${uploaded ? `
            <div class="excel-preview-frame" style="border:none; border-radius:0;">
              <table class="excel-grid">
                <thead>
                  <tr>
                    <th></th>
                    ${colLetters.map(l => `<th>${l}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${sheet.metaRows.map((row, rIdx) => `
                    <tr class="excel-row-meta">
                      <td class="excel-row-num">${rIdx + 1}</td>
                      ${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}
                    </tr>
                  `).join('')}
                  <tr class="excel-row-header">
                    <td class="excel-row-num">${sheet.headerRow}</td>
                    ${sheet.headers.map(h => `<td>${escapeHtml(h)}</td>`).join('')}
                  </tr>
                  ${sheet.sampleRows.map((row, rIdx) => `
                    <tr>
                      <td class="excel-row-num">${sheet.headerRow + 1 + rIdx}</td>
                      ${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="empty-state" style="padding:36px 24px;">
              <div class="empty-state-icon">${icon('spreadsheet', 24)}</div>
              <h4>Awaiting Excel Workbook Upload</h4>
              <p>Create or select a customer in Step 1, then upload your tender Excel file in Step 2 to inspect columns and proceed.</p>
            </div>
          `}
        </div>
      </div>
    `;
  },

  bind(app) {
    // Block workflow stepper steps 3..6 if Excel has not been uploaded yet
    document.querySelectorAll('.workflow-stepper .step-item').forEach(stepEl => {
      const stepNum = Number(stepEl.dataset.step);
      if (stepNum >= 3 && !app.state.hasUploadedExcel) {
        stepEl.addEventListener('click', (e) => {
          e.stopImmediatePropagation();
          e.preventDefault();
          this.showErrorDemo = true;
          this.errorMessage = 'Cannot proceed to Step ' + stepNum + ': Please upload a tender Excel file first.';
          window.TMS.Components.showToast('Excel upload required', 'Upload a .xlsx or .csv file before moving to the next step.', 'error');
          app.render();
        }, true);
      }
    });

    const refInput = document.getElementById('upload-tender-ref');
    if (refInput) {
      refInput.addEventListener('input', () => {
        if (app.state.uploadedWorkbook) app.state.uploadedWorkbook.tenderRef = refInput.value;
      });
    }

    const submitToNextStep = () => {
      if (!app.state.hasUploadedExcel || !app.state.uploadedWorkbook) {
        this.showErrorDemo = true;
        this.errorMessage = 'Uploading an Excel file is mandatory before proceeding to Column Mapping.';
        window.TMS.Components.showToast('Excel file required', 'Please upload an Excel sheet first.', 'error');
        app.render();
        return;
      }
      if (!app.state.selectedCustomerId && app.state.customers.length > 0) {
        app.state.selectedCustomerId = app.state.customers[0].id;
      }
      if (!app.state.selectedCustomerId) {
        window.TMS.Components.showToast('Customer required', 'Please create/select a customer first using + New Customer.', 'error');
        return;
      }
      const refVal = (document.getElementById('upload-tender-ref') && document.getElementById('upload-tender-ref').value.trim()) || 'RFQ-' + Date.now().toString().slice(-5);
      app.state.uploadedWorkbook.tenderRef = refVal;
      window.TMS.Components.showToast('Excel submitted', 'Proceeding to Dynamic Excel Column Mapping.', 'success');
      app.navigate('product-mapping');
    };

    ['btn-submit-upload', 'btn-header-submit-upload', 'btn-preview-submit-upload'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', submitToNextStep);
    });

    const removeBtn = document.getElementById('btn-remove-excel');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        app.state.hasUploadedExcel = false;
        app.state.uploadedWorkbook = null;
        app.state.columnMappings = {};
        app.render();
        window.TMS.Components.showToast('File removed', 'Upload an Excel file to continue.', 'warning');
      });
    }

    // Quick New Customer button
    const quickCustBtn = document.getElementById('btn-quick-add-customer');
    if (quickCustBtn) {
      quickCustBtn.addEventListener('click', () => {
        window.TMS.Screens.customers.openAddCustomerModal(app, (newCust) => {
          app.state.selectedCustomerId = newCust.id;
          app.state.selectedCustomerCategory = newCust.category;
          app.render();
        });
      });
    }

    // Customer Category A / B / C radio buttons
    document.querySelectorAll('input[name="upload-customer-category"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const nextCat = radio.value;
        const cust = app.state.customers.find(c => c.id === app.state.selectedCustomerId);
        const prevCat = app.state.selectedCustomerCategory || (cust ? cust.category : 'A') || 'A';
        if (nextCat === prevCat) return;

        window.TMS.Components.confirmDialog({
          title: 'Confirm Category Change',
          message: cust
            ? `Change ${cust.name}'s Customer Category from Group ${prevCat} to Group ${nextCat}? Group ${nextCat} pricing will be pulled from BNS Product Master.`
            : `Change active Customer Category from Group ${prevCat} to Group ${nextCat}?`,
          confirmLabel: `Confirm Group ${nextCat}`,
          confirmClass: 'btn-primary',
          onConfirm: () => {
            app.state.selectedCustomerCategory = nextCat;
            if (cust) cust.category = nextCat;
            window.TMS.Components.showToast(`Category ${nextCat} selected`, `Group ${nextCat} pricing will be used.`, 'info');
            app.render();
          },
          onCancel: () => {
            app.render();
          }
        });
      });
    });

    // Searchable Customer Selection with live suggestions
    const custInput = document.getElementById('upload-customer-search');
    const custMenu = document.getElementById('customer-suggest-menu');
    const custClear = document.getElementById('upload-customer-clear');

    const renderSuggestions = (query = '') => {
      if (!custMenu) return;
      const q = query.trim().toLowerCase();
      const matches = app.state.customers.filter(c =>
        !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.contact.toLowerCase().includes(q)
      );
      if (!matches.length) {
        custMenu.innerHTML = `<div style="padding:12px 14px; font-size:12.5px; color:var(--color-text-muted); text-align:center;">No customers found. Click <strong>+ New Customer</strong> above to create one.</div>`;
      } else {
        custMenu.innerHTML = matches.map(c => {
          const isSelected = c.id === app.state.selectedCustomerId;
          return `
            <button type="button" class="customer-suggest-item ${isSelected ? 'selected' : ''}" data-pick-customer="${c.id}">
              <div style="min-width:0;">
                <div style="font-weight:600; font-size:13px; color:var(--color-text-primary);">${window.TMS.Components.escapeHtml(c.name)}</div>
                <div style="font-size:11.5px; color:var(--color-text-muted);">${window.TMS.Components.escapeHtml(c.contact)} • Group ${c.category || 'A'}</div>
              </div>
              <span class="badge badge-navy mono">${window.TMS.Components.escapeHtml(c.code)}</span>
            </button>
          `;
        }).join('');
      }
      custMenu.classList.add('open');

      custMenu.querySelectorAll('[data-pick-customer]').forEach(item => {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const custId = item.dataset.pickCustomer;
          const customerChanged = custId !== app.state.selectedCustomerId;
          app.state.selectedCustomerId = custId;
          const chosen = app.state.customers.find(c => c.id === custId);
          if (chosen) app.state.selectedCustomerCategory = chosen.category || 'A';
          if (customerChanged || (app.state.uploadedWorkbook && app.state.uploadedWorkbook.submitted)) {
            app.state.hasUploadedExcel = false;
            app.state.uploadedWorkbook = null;
            app.state.activeSheetIdx = 0;
            app.state.columnMappings = {};
            this.showErrorDemo = false;
            this.errorMessage = '';
          }
          custMenu.classList.remove('open');
          app.render();
        });
      });
    };

    if (custInput && custMenu) {
      custInput.addEventListener('click', (e) => {
        e.stopPropagation();
        custInput.select();
        renderSuggestions('');
      });
      custInput.addEventListener('focus', () => renderSuggestions(''));
      custInput.addEventListener('input', () => renderSuggestions(custInput.value));
    }

    if (custClear && custInput) {
      custClear.addEventListener('click', (e) => {
        e.stopPropagation();
        app.state.selectedCustomerId = null;
        app.state.hasUploadedExcel = false;
        app.state.uploadedWorkbook = null;
        app.state.activeSheetIdx = 0;
        app.state.columnMappings = {};
        this.showErrorDemo = false;
        this.errorMessage = '';
        app.render();
        const freshInput = document.getElementById('upload-customer-search');
        if (freshInput) freshInput.focus();
      });
    }

    document.querySelectorAll('[data-select-sheet]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.selectSheet);
        app.state.activeSheetIdx = idx;
        if (app.state.uploadedWorkbook && app.state.uploadedWorkbook.sheets[idx]) {
          app.state.columnMappings = window.TMS.ExcelReader.suggestMappings(app.state.uploadedWorkbook.sheets[idx].headers);
        }
        app.render();
      });
    });

    const browseBtn = document.getElementById('browse-files-btn');
    const fileInput = document.getElementById('excel-file-input');
    const dropzone = document.getElementById('excel-dropzone');

    const handleFile = async (file) => {
      if (!file) return;
      try {
        const sheets = await window.TMS.ExcelReader.readFile(file);
        if (!sheets.length || !sheets[0].headers.length) {
          throw new Error('Could not detect any columns in the uploaded file.');
        }
        this.showErrorDemo = false;
        this.errorMessage = '';
        const existingRef = (document.getElementById('upload-tender-ref') && document.getElementById('upload-tender-ref').value.trim()) || '';
        app.state.uploadedWorkbook = {
          fileName: file.name,
          fileSize: Math.max(1, Math.round(file.size / 1024)) + ' KB',
          tenderRef: existingRef || file.name.replace(/\.[^.]+$/, ''),
          rawArrayBuffer: sheets._rawArrayBuffer || null,
          sheets
        };
        app.state.activeSheetIdx = 0;
        app.state.hasUploadedExcel = true;
        app.state.columnMappings = window.TMS.ExcelReader.suggestMappings(sheets[0].headers);
        app.render();
        window.TMS.Components.showToast('Excel parsed', `Loaded "${file.name}" (${sheets[0].rows} rows, ${sheets[0].cols} columns).`, 'success');
      } catch (err) {
        this.showErrorDemo = true;
        this.errorMessage = err.message || 'Invalid file format. Upload a .xlsx or .csv file.';
        app.state.hasUploadedExcel = false;
        app.state.uploadedWorkbook = null;
        app.render();
        window.TMS.Components.showToast('Upload error', this.errorMessage, 'error');
      }
    };

    if (browseBtn && fileInput) {
      browseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
      });
    }
  }
};
