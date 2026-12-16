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
    pageSize: 100
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, fmtCurrency, statusBadge } = window.TMS.Components;
    const ui = this.uiState;

    const bnsToPipsMap = window.TMS.App.getBnsToPipsMap ? window.TMS.App.getBnsToPipsMap() : new Map();

    const categories = ['All', ...Array.from(new Set(state.products.map(p => p.category).filter(Boolean))).sort()];
    const filtered = state.products.filter(p => {
      const q = ui.search.toLowerCase();
      const linkedPips = p.code ? (bnsToPipsMap.get(String(p.code).toUpperCase()) || []) : [];
      const matchQ = !q ||
        (p.pipCode && p.pipCode.toLowerCase().includes(q)) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        linkedPips.some(lp => lp.pipCode && lp.pipCode.toLowerCase().includes(q));
      const matchC = ui.category === 'All' || p.category === ui.category;
      const isAct = p.active !== false && p.status === 'Active';
      const matchS = ui.status === 'All' || (ui.status === 'Active' ? isAct : !isAct);
      return matchQ && matchC && matchS;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / ui.pageSize));
    if (ui.page > totalPages) ui.page = totalPages;
    const startIdx = (ui.page - 1) * ui.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + ui.pageSize);

    const sourceName = (state.productMasterSource && state.productMasterSource.fileName) || 'New Microsoft Excel Worksheet.xlsx';
    const updatedLabel = (state.productMasterSource && state.productMasterSource.updatedAt)
      ? ` • Updated ${new Date(state.productMasterSource.updatedAt).toLocaleString()}`
      : '';

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">BNS Product Master</h1>
          <p class="page-subtitle">Loaded from <code>${escapeHtml(sourceName)}</code> (${state.products.length.toLocaleString()} SKUs${escapeHtml(updatedLabel)}) — PIP Code, BNS Code, Product Name, Group A/B/C Prices, Stock &amp; Active Status.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="btn-upload-master">${icon('upload', 15)} Upload Product Master</button>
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
                const linkedPips = p.code ? (bnsToPipsMap.get(String(p.code).toUpperCase()) || []) : [];
                return `
                  <tr>
                    <td class="mono" style="font-weight:600;">
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span>${escapeHtml(p.pipCode || p.code)}</span>
                        ${linkedPips.length ? `<button type="button" class="badge badge-info" style="border:none; cursor:pointer;" title="View all ${linkedPips.length} linked PIP code(s)" data-view-pips="${escapeHtml(p.code)}">${linkedPips.length} PIP${linkedPips.length > 1 ? 's' : ''}</button>` : ''}
                      </div>
                    </td>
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
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <label style="display:flex; align-items:center; gap:6px; font-size:12px;">
              <span>Rows:</span>
              <select id="pm-page-size" class="filter-select" style="height:28px; padding:0 8px; font-size:12px;" aria-label="Rows per page">
                ${[25, 50, 100, 250, 500].map(sz => `<option value="${sz}" ${ui.pageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
              </select>
            </label>
            <div class="pagination-btns">
              <button class="page-btn" id="pm-first-page" ${ui.page <= 1 ? 'disabled' : ''}>First</button>
              <button class="page-btn" id="pm-prev-page" ${ui.page <= 1 ? 'disabled' : ''}>Prev</button>
              <button class="page-btn active">${ui.page}</button>
              <button class="page-btn" id="pm-next-page" ${ui.page >= totalPages ? 'disabled' : ''}>Next</button>
              <button class="page-btn" id="pm-last-page" ${ui.page >= totalPages ? 'disabled' : ''}>Last</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  detectMasterColumns(headers) {
    const used = new Set();
    const findCol = (exactCandidates, partialCandidates = []) => {
      for (let i = 0; i < headers.length; i++) {
        if (used.has(i)) continue;
        const h = String(headers[i] || '').toLowerCase().trim();
        if (exactCandidates.includes(h)) {
          used.add(i);
          return i;
        }
      }
      for (let i = 0; i < headers.length; i++) {
        if (used.has(i)) continue;
        const h = String(headers[i] || '').toLowerCase().trim();
        if (partialCandidates.some(p => h.includes(p))) {
          used.add(i);
          return i;
        }
      }
      return -1;
    };

    const code = findCol(['code', 'bns code', 'bns_code', 'bns', 'sku', 'item code'], ['bns code', 'bns_code']);
    const pipCode = findCol(['pip code', 'pip_code', 'pip'], ['pip']);
    const name = findCol(
      ['description', 'dmd_nm', 'dmd nm', 'product name', 'product description', 'product', 'name', 'item name'],
      ['description', 'dmd_nm', 'dmd nm', 'product', 'drug']
    );
    const category = findCol(['category', 'cat', 'product category'], ['category']);
    const priceA = findCol(['a', 'group a', 'group a price', 'price a', 'price_a', 'pricea'], ['group a', 'price a', 'price_a']);
    const priceB = findCol(['b', 'group b', 'group b price', 'price b', 'price_b', 'priceb'], ['group b', 'price b', 'price_b']);
    const priceC = findCol(['c', 'group c', 'group c price', 'price c', 'price_c', 'pricec'], ['group c', 'price c', 'price_c']);
    const stock = findCol(['stock', 'stock_qty', 'stock qty', 'qty', 'quantity', 'available stock'], ['stock']);
    const status = findCol(['statues', 'status', 'active', 'is_active', 'product status'], ['statues', 'status', 'active']);

    return { code, pipCode, name, category, priceA, priceB, priceC, stock, status };
  },

  parseMasterSheet(sheet) {
    if (!sheet || !Array.isArray(sheet.headers) || !sheet.headers.length) {
      return { error: 'No columns were detected in the selected worksheet.', colIdx: {}, products: [], skippedRows: 0, duplicateCount: 0 };
    }

    const colIdx = this.detectMasterColumns(sheet.headers);
    if (colIdx.code < 0 || colIdx.name < 0) {
      return {
        error: `Required columns not found. Expected "Code" (BNS Code) and "DESCRIPTION" (Product Name). Detected headers: ${sheet.headers.join(', ')}`,
        colIdx,
        products: [],
        skippedRows: 0,
        duplicateCount: 0
      };
    }

    const parsePrice = (raw) => {
      if (raw === undefined || raw === null || raw === '') return 0;
      const num = parseFloat(String(raw).replace(/[£$€,\s]/g, ''));
      return Number.isFinite(num) ? num : 0;
    };

    const parseStock = (raw) => {
      if (raw === undefined || raw === null || raw === '') return 0;
      const num = parseInt(String(raw).replace(/[,\s]/g, ''), 10);
      return Number.isFinite(num) ? num : 0;
    };

    const byCode = new Map();
    let skippedRows = 0;
    let duplicateCount = 0;

    for (const row of sheet.allRows) {
      const code = String(row[colIdx.code] || '').trim();
      const name = String(row[colIdx.name] || '').trim();
      if (!code || !name) {
        skippedRows += 1;
        continue;
      }

      const pipRaw = colIdx.pipCode >= 0 ? String(row[colIdx.pipCode] || '').trim() : '';
      const category = colIdx.category >= 0 ? String(row[colIdx.category] || '').trim() : '';
      const priceA = colIdx.priceA >= 0 ? parsePrice(row[colIdx.priceA]) : 0;
      const priceB = colIdx.priceB >= 0 ? parsePrice(row[colIdx.priceB]) : 0;
      const priceC = colIdx.priceC >= 0 ? parsePrice(row[colIdx.priceC]) : 0;
      const stock = colIdx.stock >= 0 ? parseStock(row[colIdx.stock]) : 0;

      let isActive = true;
      if (colIdx.status >= 0) {
        const rawStatus = String(row[colIdx.status] || '').trim().toUpperCase();
        if (rawStatus !== '') {
          isActive = ['Y', 'YES', 'ACTIVE', '1', 'TRUE'].includes(rawStatus);
        }
      }

      const key = code.toUpperCase();
      if (byCode.has(key)) duplicateCount += 1;
      byCode.set(key, {
        pipCode: pipRaw || code,
        code,
        name,
        category,
        priceA,
        priceB,
        priceC,
        stock,
        active: isActive,
        status: isActive ? 'Active' : 'Inactive'
      });
    }

    const products = Array.from(byCode.values());
    if (!products.length) {
      return {
        error: 'No valid product rows with both Code and Description were found in this worksheet.',
        colIdx,
        products: [],
        skippedRows,
        duplicateCount
      };
    }

    return { error: '', colIdx, products, skippedRows, duplicateCount };
  },

  openUploadMasterModal(app) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml } = window.TMS.Components;
    const self = this;

    const modalState = {
      fileName: '',
      fileSize: '',
      sheets: [],
      sheetIdx: 0,
      parsed: null,
      error: '',
      mode: 'replace', // 'replace' | 'merge'
      loading: false
    };

    const colLetter = (i) => {
      let n = i + 1;
      let out = '';
      while (n > 0) {
        const rem = (n - 1) % 26;
        out = String.fromCharCode(65 + rem) + out;
        n = Math.floor((n - 1) / 26);
      }
      return out;
    };

    const parseSelectedSheet = () => {
      const sheet = modalState.sheets[modalState.sheetIdx];
      if (!sheet) {
        modalState.parsed = null;
        modalState.error = 'No worksheet found in uploaded workbook.';
        return;
      }
      const res = self.parseMasterSheet(sheet);
      modalState.parsed = res;
      modalState.error = res.error || '';
    };

    const renderModal = () => {
      const sheet = modalState.sheets[modalState.sheetIdx] || null;
      const parsed = modalState.parsed;
      const canConfirm = Boolean(!modalState.loading && !modalState.error && parsed && parsed.products.length > 0);
      const previewRows = sheet ? sheet.allRows.slice(0, 5) : [];

      const mappingBadges = parsed && sheet ? [
        ['Code', parsed.colIdx.code],
        ['Product Name', parsed.colIdx.name],
        ['PIP Code', parsed.colIdx.pipCode],
        ['Category', parsed.colIdx.category],
        ['Group A', parsed.colIdx.priceA],
        ['Group B', parsed.colIdx.priceB],
        ['Group C', parsed.colIdx.priceC],
        ['Stock', parsed.colIdx.stock],
        ['Status', parsed.colIdx.status]
      ].map(([label, idx]) => {
        if (idx >= 0) {
          return `<span class="badge badge-success">${escapeHtml(label)}: <code style="margin-left:3px;">${escapeHtml(sheet.headers[idx])}</code></span>`;
        }
        return `<span class="badge badge-neutral">${escapeHtml(label)}: ${label === 'PIP Code' ? 'Same as Code' : 'Not found'}</span>`;
      }).join(' ') : '';

      const bodyHtml = `
        <div class="dropzone" id="pm-dropzone" style="padding:18px; margin-bottom:14px;">
          <div class="dropzone-icon" style="width:42px; height:42px;">${icon('upload', 20)}</div>
          <div style="font-weight:600; font-size:14px;">
            ${modalState.loading
              ? 'Reading Excel file...'
              : modalState.fileName
                ? `${escapeHtml(modalState.fileName)} (${escapeHtml(modalState.fileSize)})`
                : 'Drag & drop updated BNS Product Master (.XLSX or .CSV) here'}
          </div>
          <div style="font-size:12px; color:var(--color-text-muted);">
            Expected columns: <code>Code</code>, <code>DESCRIPTION</code>, <code>Category</code>, <code>A</code>, <code>B</code>, <code>C</code>, <code>Stock</code>, <code>Statues</code>
          </div>
          <input type="file" id="pm-file-input" accept=".xlsx,.csv,.xls" style="display:none;">
          <button type="button" class="btn btn-primary btn-sm" id="pm-browse-btn" style="margin-top:4px;">
            ${modalState.fileName ? 'Choose Different File' : 'Browse Files'}
          </button>
        </div>

        ${modalState.error ? `
          <div class="alert alert-error" style="margin-bottom:14px;">
            <div>${icon('alertCircle', 17)}</div>
            <div style="flex:1;"><strong>Unable to import file</strong><br>${escapeHtml(modalState.error)}</div>
          </div>
        ` : ''}

        ${sheet && parsed && !modalState.error ? `
          <div style="padding:12px 14px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-bg-subtle); margin-bottom:14px; display:flex; flex-direction:column; gap:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
              <div style="font-size:13px;">
                <strong>${parsed.products.length.toLocaleString()} SKUs</strong> ready to import from <code class="mono">${escapeHtml(sheet.name)}</code>
                ${parsed.skippedRows ? `<span style="color:var(--color-text-muted); font-size:12px;"> • ${parsed.skippedRows} empty/incomplete row(s) skipped</span>` : ''}
                ${parsed.duplicateCount ? `<span style="color:var(--color-text-muted); font-size:12px;"> • ${parsed.duplicateCount} duplicate code(s) merged</span>` : ''}
              </div>
              ${modalState.sheets.length > 1 ? `
                <div style="display:flex; align-items:center; gap:6px;">
                  <label for="pm-sheet-select" style="font-size:12px; color:var(--color-text-muted);">Sheet:</label>
                  <select id="pm-sheet-select" class="filter-select" style="height:30px; font-size:12px;">
                    ${modalState.sheets.map((s, idx) => `<option value="${idx}" ${idx === modalState.sheetIdx ? 'selected' : ''}>${escapeHtml(s.name)} (${s.rows} rows)</option>`).join('')}
                  </select>
                </div>
              ` : ''}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">${mappingBadges}</div>
            <div style="display:flex; gap:16px; flex-wrap:wrap; padding-top:6px; border-top:1px solid var(--color-border); font-size:12.5px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="pm-import-mode" value="replace" ${modalState.mode === 'replace' ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                <span><strong>Replace Master</strong> (replace all ${app.state.products.length.toLocaleString()} existing SKUs)</span>
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="pm-import-mode" value="merge" ${modalState.mode === 'merge' ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                <span><strong>Merge / Update</strong> (update matching BNS Codes &amp; add new)</span>
              </label>
            </div>
          </div>

          <div class="excel-preview-frame" style="max-height:240px; overflow:auto;">
            <table class="excel-grid">
              <thead>
                <tr><th></th>${sheet.headers.map((_, i) => `<th>${colLetter(i)}</th>`).join('')}</tr>
              </thead>
              <tbody>
                <tr class="excel-row-header">
                  <td class="excel-row-num">${sheet.headerRow}</td>
                  ${sheet.headers.map(h => `<td>${escapeHtml(h)}</td>`).join('')}
                </tr>
                ${previewRows.map((row, idx) => `
                  <tr>
                    <td class="excel-row-num">${sheet.headerRow + 1 + idx}</td>
                    ${sheet.headers.map((_, cIdx) => `<td>${escapeHtml(row[cIdx] || '')}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      `;

      const footerHtml = `
        <button class="btn btn-secondary" data-modal-close>Close</button>
        <button class="btn btn-primary" id="confirm-master-import" ${canConfirm ? '' : 'disabled'}>
          ${canConfirm ? `Confirm Master Refresh (${parsed.products.length.toLocaleString()} SKUs)` : 'Confirm Master Refresh'}
        </button>
      `;

      window.TMS.Components.openModal({
        title: 'Upload BNS Product Master (.XLSX / .CSV)',
        size: 'lg',
        bodyHtml,
        footerHtml
      });

      const dropzone = document.getElementById('pm-dropzone');
      const fileInput = document.getElementById('pm-file-input');
      const browseBtn = document.getElementById('pm-browse-btn');

      const handleFile = async (file) => {
        if (!file) return;
        modalState.loading = true;
        modalState.error = '';
        modalState.fileName = file.name;
        modalState.fileSize = Math.max(1, Math.round(file.size / 1024)) + ' KB';
        renderModal();

        try {
          const sheets = await window.TMS.ExcelReader.readFile(file);
          if (!sheets || !sheets.length) {
            throw new Error('No readable worksheets were found in this file.');
          }
          modalState.sheets = sheets;
          modalState.sheetIdx = 0;
          parseSelectedSheet();
        } catch (err) {
          modalState.sheets = [];
          modalState.parsed = null;
          modalState.error = (err && err.message) || 'Could not parse the selected Excel file.';
        } finally {
          modalState.loading = false;
          renderModal();
        }
      };

      if (browseBtn && fileInput) {
        browseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
      }
      if (dropzone && fileInput) {
        dropzone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
        dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.classList.remove('dragover');
          if (e.dataTransfer && e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        });
      }

      const sheetSelect = document.getElementById('pm-sheet-select');
      if (sheetSelect) {
        sheetSelect.addEventListener('change', () => {
          modalState.sheetIdx = parseInt(sheetSelect.value, 10) || 0;
          parseSelectedSheet();
          renderModal();
        });
      }

      document.querySelectorAll('input[name="pm-import-mode"]').forEach(radio => {
        radio.addEventListener('change', () => {
          modalState.mode = radio.value === 'merge' ? 'merge' : 'replace';
        });
      });

      const confirmBtn = document.getElementById('confirm-master-import');
      if (confirmBtn && canConfirm) {
        confirmBtn.addEventListener('click', () => {
          const incoming = modalState.parsed.products;
          if (modalState.mode === 'merge') {
            const byCode = new Map();
            app.state.products.forEach(p => byCode.set(String(p.code || '').toUpperCase(), p));
            incoming.forEach(p => byCode.set(String(p.code || '').toUpperCase(), p));
            app.state.products = Array.from(byCode.values());
          } else {
            app.state.products = incoming;
          }

          const activeSheet = modalState.sheets[modalState.sheetIdx];
          app.state.productMasterSource = {
            fileName: modalState.fileName,
            sheetName: activeSheet ? activeSheet.name : 'Sheet1',
            updatedAt: new Date().toISOString()
          };

          const persistRes = app.saveProductMaster ? app.saveProductMaster() : { ok: true };
          self.uiState.search = '';
          self.uiState.category = 'All';
          self.uiState.status = 'All';
          self.uiState.page = 1;

          window.TMS.Components.closeModal();
          app.render();

          const verb = modalState.mode === 'merge' ? 'merged' : 'refreshed';
          window.TMS.Components.showToast(
            `BNS Product Master ${verb}`,
            `${app.state.products.length.toLocaleString()} SKUs active from ${modalState.fileName}.`,
            'success'
          );
          if (!persistRes.ok) {
            window.TMS.Components.showToast(
              'Session-only storage',
              'File exceeded browser localStorage quota — active in this session until page reload.',
              'warning'
            );
          }
        });
      }
    };

    renderModal();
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

    const pageSizeEl = document.getElementById('pm-page-size');
    if (pageSizeEl) {
      pageSizeEl.addEventListener('change', () => {
        ui.pageSize = parseInt(pageSizeEl.value, 10) || 100;
        ui.page = 1;
        app.render();
      });
    }

    const first = document.getElementById('pm-first-page');
    const prev = document.getElementById('pm-prev-page');
    const next = document.getElementById('pm-next-page');
    const last = document.getElementById('pm-last-page');
    if (first) first.addEventListener('click', () => { ui.page = 1; app.render(); });
    if (prev) prev.addEventListener('click', () => { ui.page = Math.max(1, ui.page - 1); app.render(); });
    if (next) next.addEventListener('click', () => { ui.page += 1; app.render(); });
    if (last) last.addEventListener('click', () => { ui.page = 9999; app.render(); });

    // Upload Product Master Excel Modal (real .XLSX / .CSV parsing)
    const uploadBtn = document.getElementById('btn-upload-master');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', () => this.openUploadMasterModal(app));
    }

    // View all unique PIP codes linked to a BNS product (1 BNS -> N PIPs)
    document.querySelectorAll('[data-view-pips]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bnsCode = btn.dataset.viewPips || '';
        const prod = app.state.products.find(x => String(x.code || '').toUpperCase() === bnsCode.toUpperCase());
        const bnsToPipsMap = app.getBnsToPipsMap ? app.getBnsToPipsMap() : new Map();
        const pips = bnsToPipsMap.get(bnsCode.toUpperCase()) || [];
        const { escapeHtml } = window.TMS.Components;

        window.TMS.Components.openModal({
          title: `Linked PIP Codes — ${bnsCode}`,
          size: 'md',
          bodyHtml: `
            <div style="margin-bottom:12px; font-size:13px; color:var(--color-text-secondary);">
              <strong>${escapeHtml(prod ? prod.name : bnsCode)}</strong> has <strong>${pips.length.toLocaleString()}</strong> unique supplier PIP code(s) linked to BNS Code <code class="mono">${escapeHtml(bnsCode)}</code>.
            </div>
            <div class="table-wrap" style="max-height:320px; overflow-y:auto; border:1px solid var(--color-border); border-radius:8px;">
              <table class="data-table">
                <thead><tr><th>PIP Code</th><th>Category</th><th>PIP Description</th></tr></thead>
                <tbody>
                  ${pips.map(r => `
                    <tr>
                      <td class="mono" style="font-weight:600;">${escapeHtml(r.pipCode)}</td>
                      <td><span class="badge badge-neutral">${escapeHtml(r.category || (prod && prod.category) || '—')}</span></td>
                      <td style="color:var(--color-text-secondary);">${escapeHtml(r.description && r.description !== '0' && r.description !== '#N/A' ? r.description : '—')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Close</button>
            <button class="btn btn-primary" id="btn-open-in-pip-master">Open in PIP Code Master</button>
          `
        });

        const openPipBtn = document.getElementById('btn-open-in-pip-master');
        if (openPipBtn && window.TMS.Screens['pip-master']) {
          openPipBtn.addEventListener('click', () => {
            window.TMS.Components.closeModal();
            window.TMS.Screens['pip-master'].uiState.search = bnsCode;
            window.TMS.Screens['pip-master'].uiState.page = 1;
            app.navigate('pip-master');
          });
        }
      });
    });

    document.querySelectorAll('[data-del-sku]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.delSku;
        window.TMS.Components.confirmDialog({
          title: 'Remove Product SKU',
          message: `Remove ${code} from BNS Product Master?`,
          confirmLabel: 'Remove',
          onConfirm: () => {
            app.state.products = app.state.products.filter(p => p.code !== code);
            if (app.saveProductMaster) app.saveProductMaster();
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
          if (app.saveProductMaster) app.saveProductMaster();
          window.TMS.Components.closeModal();
          app.render();
        });
      });
    });
  }
};
