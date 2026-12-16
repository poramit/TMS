/* ==========================================================================
   SCREEN 8B: PIP Code Master (1 BNS Product -> Multiple Unique PIP Codes)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['pip-master'] = {
  uiState: {
    search: '',
    category: 'All',
    linkFilter: 'All',
    page: 1,
    pageSize: 100
  },

  detectPipColumns(headers) {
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

    const pipCode = findCol(
      ['pip_code', 'pip code', 'pip', 'supplier code', 'supplier_code', 'supplier product code'],
      ['pip']
    );
    const bnsCode = findCol(
      ['catalogue number', 'catalog number', 'catalog_no', 'catalogue_no', 'bns code', 'bns_code', 'bns', 'part code', 'code'],
      ['catalogue', 'catalog', 'bns', 'part code']
    );
    const category = findCol(['category', 'cat', 'product category'], ['category']);
    const description = findCol(
      ['description', 'catalog_desc', 'product name', 'product description', 'product', 'name', 'dmd_nm'],
      ['description', 'desc', 'product', 'drug']
    );

    return { pipCode, bnsCode, category, description };
  },

  parsePipSheet(sheet, bnsProductMap) {
    if (!sheet || !Array.isArray(sheet.headers) || !sheet.headers.length) {
      return { error: 'No columns were detected in the selected worksheet.', colIdx: {}, records: [], uniqueBnsCount: 0, matchedBnsCount: 0, skippedRows: 0, duplicatePipCount: 0 };
    }

    const colIdx = this.detectPipColumns(sheet.headers);
    if (colIdx.pipCode < 0 || colIdx.bnsCode < 0) {
      return {
        error: `Required columns not found. Expected "Pip_code" (PIP Code) and "Catalogue Number" / "BNS Code". Detected headers: ${sheet.headers.join(', ')}`,
        colIdx,
        records: [],
        uniqueBnsCount: 0,
        matchedBnsCount: 0,
        skippedRows: 0,
        duplicatePipCount: 0
      };
    }

    const byPip = new Map();
    const uniqueBns = new Set();
    let skippedRows = 0;
    let duplicatePipCount = 0;

    for (let i = 0; i < sheet.allRows.length; i++) {
      const row = sheet.allRows[i];
      const pipCode = String(row[colIdx.pipCode] || '').trim();
      const bnsCode = String(row[colIdx.bnsCode] || '').trim();
      if (!pipCode || !bnsCode) {
        skippedRows += 1;
        continue;
      }

      const category = colIdx.category >= 0 ? String(row[colIdx.category] || '').trim() : '';
      const description = colIdx.description >= 0 ? String(row[colIdx.description] || '').trim() : '';

      const pipKey = pipCode.toUpperCase();
      if (byPip.has(pipKey)) duplicatePipCount += 1;
      byPip.set(pipKey, { pipCode, bnsCode, category, description });
      uniqueBns.add(bnsCode.toUpperCase());
    }

    const records = Array.from(byPip.values());
    if (!records.length) {
      return {
        error: 'No valid rows with both PIP Code and BNS Code were found in this worksheet.',
        colIdx,
        records: [],
        uniqueBnsCount: 0,
        matchedBnsCount: 0,
        skippedRows,
        duplicatePipCount
      };
    }

    let matchedBnsCount = 0;
    if (bnsProductMap) {
      uniqueBns.forEach(bKey => {
        if (bnsProductMap.has(bKey)) matchedBnsCount += 1;
      });
    }

    return {
      error: '',
      colIdx,
      records,
      uniqueBnsCount: uniqueBns.size,
      matchedBnsCount,
      skippedRows,
      duplicatePipCount
    };
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml } = window.TMS.Components;
    const ui = this.uiState;
    const records = state.pipMaster || [];

    const bnsProductMap = new Map();
    for (let i = 0; i < state.products.length; i++) {
      const p = state.products[i];
      if (p.code) bnsProductMap.set(String(p.code).toUpperCase(), p);
    }

    const bnsToPipsMap = window.TMS.App.getBnsToPipsMap ? window.TMS.App.getBnsToPipsMap() : new Map();

    const catSet = new Set();
    let linkedCount = 0;
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      if (r.category) catSet.add(r.category);
      if (bnsProductMap.has(String(r.bnsCode || '').toUpperCase())) linkedCount += 1;
    }
    let multiPipBnsCount = 0;
    bnsToPipsMap.forEach(arr => {
      if (arr.length > 1) multiPipBnsCount += 1;
    });

    const categories = ['All', ...Array.from(catSet).sort()];
    const q = ui.search.trim().toLowerCase();

    const filtered = [];
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const bKey = String(r.bnsCode || '').toUpperCase();
      const prod = bnsProductMap.get(bKey) || null;

      if (ui.category !== 'All' && r.category !== ui.category) continue;
      if (ui.linkFilter === 'Linked' && !prod) continue;
      if (ui.linkFilter === 'Unlinked' && prod) continue;

      if (q) {
        const hit =
          (r.pipCode && r.pipCode.toLowerCase().includes(q)) ||
          (r.bnsCode && r.bnsCode.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.description && r.description.toLowerCase().includes(q)) ||
          (prod && prod.name && prod.name.toLowerCase().includes(q));
        if (!hit) continue;
      }
      filtered.push(r);
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / ui.pageSize));
    if (ui.page > totalPages) ui.page = totalPages;
    const startIdx = (ui.page - 1) * ui.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + ui.pageSize);

    const sourceName = (state.pipMasterSource && state.pipMasterSource.fileName) || 'Pip Code Master file.xlsx';
    const updatedLabel = (state.pipMasterSource && state.pipMasterSource.updatedAt)
      ? ` • Updated ${new Date(state.pipMasterSource.updatedAt).toLocaleString()}`
      : '';

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">PIP Code Master</h1>
          <p class="page-subtitle">Loaded from <code>${escapeHtml(sourceName)}</code> (${records.length.toLocaleString()} PIP mappings across ${bnsToPipsMap.size.toLocaleString()} BNS Codes${escapeHtml(updatedLabel)}) — Multiple unique supplier PIP Codes can link to 1 BNS Product.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="btn-upload-pip-master">${icon('upload', 15)} Upload PIP Code Master</button>
        </div>
      </div>

      <div class="kpi-grid kpi-grid-4" style="margin-bottom:16px;">
        <div class="kpi-card">
          <span class="kpi-label">Total PIP Codes</span>
          <div class="kpi-value">${records.length.toLocaleString()}</div>
          <div class="kpi-meta">Unique supplier product codes</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Unique BNS Codes</span>
          <div class="kpi-value">${bnsToPipsMap.size.toLocaleString()}</div>
          <div class="kpi-meta">${multiPipBnsCount.toLocaleString()} BNS products have 2+ PIPs</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Resolved in Product Master</span>
          <div class="kpi-value" style="color:var(--color-success-700);">${linkedCount.toLocaleString()}</div>
          <div class="kpi-meta">Ready for customer PIP matching</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Unlinked BNS Codes</span>
          <div class="kpi-value" style="color:var(--color-text-secondary);">${(records.length - linkedCount).toLocaleString()}</div>
          <div class="kpi-meta">BNS code absent from Product Master</div>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="filter-group">
            <div class="search-field">
              <span class="search-field-icon">${icon('search', 14)}</span>
              <input type="text" id="pip-search" placeholder="Search PIP Code, BNS Code, Product Name..." value="${escapeHtml(ui.search)}">
            </div>
            <select id="pip-cat-filter" class="filter-select">
              ${categories.map(c => `<option value="${escapeHtml(c)}" ${ui.category === c ? 'selected' : ''}>Category: ${escapeHtml(c)}</option>`).join('')}
            </select>
            <select id="pip-link-filter" class="filter-select">
              <option value="All" ${ui.linkFilter === 'All' ? 'selected' : ''}>BNS Link: All</option>
              <option value="Linked" ${ui.linkFilter === 'Linked' ? 'selected' : ''}>In BNS Product Master</option>
              <option value="Unlinked" ${ui.linkFilter === 'Unlinked' ? 'selected' : ''}>Not in Product Master</option>
            </select>
          </div>
          <span style="font-size:12.5px; color:var(--color-text-muted);">
            Showing <strong>${filtered.length ? startIdx + 1 : 0}–${Math.min(startIdx + ui.pageSize, filtered.length)}</strong> of <strong>${filtered.length.toLocaleString()}</strong> PIP codes
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>PIP Code (Supplier)</th>
                <th>Linked BNS Code</th>
                <th>BNS Product Name</th>
                <th>Category</th>
                <th>PIP Description</th>
                <th>Product Link</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.length ? pageRows.map(r => {
                const bKey = String(r.bnsCode || '').toUpperCase();
                const prod = bnsProductMap.get(bKey);
                const siblingPips = bnsToPipsMap.get(bKey) || [];
                const descDisplay = r.description && r.description !== '0' && r.description !== '#N/A' ? r.description : '—';
                const catDisplay = r.category || (prod && prod.category) || '—';
                return `
                  <tr>
                    <td class="mono" style="font-weight:600;">${escapeHtml(r.pipCode)}</td>
                    <td>
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="badge badge-navy mono" style="border:none; cursor:pointer;" title="Filter all PIP codes for ${escapeHtml(r.bnsCode)}" data-filter-bns="${escapeHtml(r.bnsCode)}">${escapeHtml(r.bnsCode)}</button>
                        ${siblingPips.length > 1 ? `<span style="font-size:11px; color:var(--color-text-muted);">${siblingPips.length} PIPs</span>` : ''}
                      </div>
                    </td>
                    <td style="font-weight:500; min-width:210px;">${prod ? escapeHtml(prod.name) : `<span style="color:var(--color-text-muted);">—</span>`}</td>
                    <td><span class="badge badge-neutral">${escapeHtml(catDisplay)}</span></td>
                    <td style="color:var(--color-text-secondary); max-width:260px;">${escapeHtml(descDisplay)}</td>
                    <td>${prod
                      ? `<span class="badge badge-success"><span class="badge-dot"></span>Linked</span>`
                      : `<span class="badge badge-neutral">Not in Master</span>`}</td>
                    <td>
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="icon-btn" title="Edit PIP Mapping" data-edit-pip="${escapeHtml(r.pipCode)}">${icon('edit', 14)}</button>
                        <button class="icon-btn danger" title="Remove PIP Mapping" data-del-pip="${escapeHtml(r.pipCode)}">${icon('trash', 14)}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="7" style="text-align:center; padding:32px; color:var(--color-text-muted);">
                    No PIP Code mappings match the current filters. Click <strong>Upload PIP Code Master</strong> to import an Excel file.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-pagination">
          <span>Page <strong>${ui.page}</strong> of <strong>${totalPages}</strong> (${filtered.length.toLocaleString()} total records)</span>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <label style="display:flex; align-items:center; gap:6px; font-size:12px;">
              <span>Rows:</span>
              <select id="pip-page-size" class="filter-select" style="height:28px; padding:0 8px; font-size:12px;" aria-label="Rows per page">
                ${[25, 50, 100, 250, 500].map(sz => `<option value="${sz}" ${ui.pageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
              </select>
            </label>
            <div class="pagination-btns">
              <button class="page-btn" id="pip-first-page" ${ui.page <= 1 ? 'disabled' : ''}>First</button>
              <button class="page-btn" id="pip-prev-page" ${ui.page <= 1 ? 'disabled' : ''}>Prev</button>
              <button class="page-btn active">${ui.page}</button>
              <button class="page-btn" id="pip-next-page" ${ui.page >= totalPages ? 'disabled' : ''}>Next</button>
              <button class="page-btn" id="pip-last-page" ${ui.page >= totalPages ? 'disabled' : ''}>Last</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  openUploadPipMasterModal(app) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml } = window.TMS.Components;
    const self = this;

    const bnsProductMap = new Map();
    for (let i = 0; i < app.state.products.length; i++) {
      const p = app.state.products[i];
      if (p.code) bnsProductMap.set(String(p.code).toUpperCase(), p);
    }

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
      const res = self.parsePipSheet(sheet, bnsProductMap);
      modalState.parsed = res;
      modalState.error = res.error || '';
    };

    const renderModal = () => {
      const sheet = modalState.sheets[modalState.sheetIdx] || null;
      const parsed = modalState.parsed;
      const canConfirm = Boolean(!modalState.loading && !modalState.error && parsed && parsed.records.length > 0);
      const previewRows = sheet ? sheet.allRows.slice(0, 5) : [];

      const mappingBadges = parsed && sheet ? [
        ['PIP Code', parsed.colIdx.pipCode],
        ['BNS Code', parsed.colIdx.bnsCode],
        ['Category', parsed.colIdx.category],
        ['Description', parsed.colIdx.description]
      ].map(([label, idx]) => {
        if (idx >= 0) {
          return `<span class="badge badge-success">${escapeHtml(label)}: <code style="margin-left:3px;">${escapeHtml(sheet.headers[idx])}</code></span>`;
        }
        return `<span class="badge badge-neutral">${escapeHtml(label)}: Optional / Not found</span>`;
      }).join(' ') : '';

      const bodyHtml = `
        <div class="dropzone" id="pip-dropzone" style="padding:18px; margin-bottom:14px;">
          <div class="dropzone-icon" style="width:42px; height:42px;">${icon('upload', 20)}</div>
          <div style="font-weight:600; font-size:14px;">
            ${modalState.loading
              ? 'Reading PIP Code Master Excel file...'
              : modalState.fileName
                ? `${escapeHtml(modalState.fileName)} (${escapeHtml(modalState.fileSize)})`
                : 'Drag & drop PIP Code Master (.XLSX or .CSV) here'}
          </div>
          <div style="font-size:12px; color:var(--color-text-muted);">
            Template columns (<code>Pip Code Master file.xlsx</code>): <code>Pip_code</code>, <code>Catalogue Number</code> (BNS Code), <code>Category</code>, <code>Description</code>
          </div>
          <input type="file" id="pip-file-input" accept=".xlsx,.csv,.xls" style="display:none;">
          <button type="button" class="btn btn-primary btn-sm" id="pip-browse-btn" style="margin-top:4px;">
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
                <strong>${parsed.records.length.toLocaleString()} unique PIP codes</strong> linked to <strong>${parsed.uniqueBnsCount.toLocaleString()} BNS codes</strong>
                (${parsed.matchedBnsCount.toLocaleString()} found in Product Master)
                ${parsed.skippedRows ? `<span style="color:var(--color-text-muted); font-size:12px;"> • ${parsed.skippedRows.toLocaleString()} blank row(s) skipped</span>` : ''}
                ${parsed.duplicatePipCount ? `<span style="color:var(--color-text-muted); font-size:12px;"> • ${parsed.duplicatePipCount.toLocaleString()} duplicate PIP(s) updated</span>` : ''}
              </div>
              ${modalState.sheets.length > 1 ? `
                <div style="display:flex; align-items:center; gap:6px;">
                  <label for="pip-sheet-select" style="font-size:12px; color:var(--color-text-muted);">Sheet:</label>
                  <select id="pip-sheet-select" class="filter-select" style="height:30px; font-size:12px;">
                    ${modalState.sheets.map((s, idx) => `<option value="${idx}" ${idx === modalState.sheetIdx ? 'selected' : ''}>${escapeHtml(s.name)} (${s.rows.toLocaleString()} rows)</option>`).join('')}
                  </select>
                </div>
              ` : ''}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">${mappingBadges}</div>
            <div style="display:flex; gap:16px; flex-wrap:wrap; padding-top:6px; border-top:1px solid var(--color-border); font-size:12.5px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="pip-import-mode" value="replace" ${modalState.mode === 'replace' ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                <span><strong>Replace PIP Master</strong> (replace all ${(app.state.pipMaster || []).length.toLocaleString()} existing mappings)</span>
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="pip-import-mode" value="merge" ${modalState.mode === 'merge' ? 'checked' : ''} style="accent-color:var(--color-blue-600);">
                <span><strong>Merge / Update</strong> (update matching PIP codes &amp; add new)</span>
              </label>
            </div>
          </div>

          <div class="excel-preview-frame" style="max-height:220px; overflow:auto;">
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
        <button class="btn btn-primary" id="confirm-pip-import" ${canConfirm ? '' : 'disabled'}>
          ${canConfirm ? `Confirm PIP Master Save (${parsed.records.length.toLocaleString()} PIPs)` : 'Confirm PIP Master Save'}
        </button>
      `;

      window.TMS.Components.openModal({
        title: 'Upload PIP Code Master (.XLSX / .CSV)',
        size: 'lg',
        bodyHtml,
        footerHtml
      });

      const dropzone = document.getElementById('pip-dropzone');
      const fileInput = document.getElementById('pip-file-input');
      const browseBtn = document.getElementById('pip-browse-btn');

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

      const sheetSelect = document.getElementById('pip-sheet-select');
      if (sheetSelect) {
        sheetSelect.addEventListener('change', () => {
          modalState.sheetIdx = parseInt(sheetSelect.value, 10) || 0;
          parseSelectedSheet();
          renderModal();
        });
      }

      document.querySelectorAll('input[name="pip-import-mode"]').forEach(radio => {
        radio.addEventListener('change', () => {
          modalState.mode = radio.value === 'merge' ? 'merge' : 'replace';
        });
      });

      const confirmBtn = document.getElementById('confirm-pip-import');
      if (confirmBtn && canConfirm) {
        confirmBtn.addEventListener('click', async () => {
          confirmBtn.disabled = true;
          confirmBtn.textContent = 'Saving PIP Code Master...';

          const incoming = modalState.parsed.records;
          if (modalState.mode === 'merge') {
            const byPip = new Map();
            (app.state.pipMaster || []).forEach(r => byPip.set(String(r.pipCode || '').toUpperCase(), r));
            incoming.forEach(r => byPip.set(String(r.pipCode || '').toUpperCase(), r));
            app.state.pipMaster = Array.from(byPip.values());
          } else {
            app.state.pipMaster = incoming;
          }

          const activeSheet = modalState.sheets[modalState.sheetIdx];
          app.state.pipMasterSource = {
            fileName: modalState.fileName,
            sheetName: activeSheet ? activeSheet.name : 'Sheet1',
            updatedAt: new Date().toISOString()
          };

          const persistRes = app.savePipMaster ? await app.savePipMaster() : { ok: true };
          self.uiState.search = '';
          self.uiState.category = 'All';
          self.uiState.linkFilter = 'All';
          self.uiState.page = 1;

          window.TMS.Components.closeModal();
          app.render();

          const verb = modalState.mode === 'merge' ? 'merged' : 'saved';
          const bnsCount = app.getBnsToPipsMap ? app.getBnsToPipsMap().size : modalState.parsed.uniqueBnsCount;
          window.TMS.Components.showToast(
            `PIP Code Master ${verb}`,
            `${app.state.pipMaster.length.toLocaleString()} PIP codes linked to ${bnsCount.toLocaleString()} BNS codes.`,
            'success'
          );
          if (!persistRes.ok) {
            window.TMS.Components.showToast(
              'Session-only storage',
              'IndexedDB was unavailable — PIP Code Master is active for this session.',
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
    const search = document.getElementById('pip-search');
    if (search) {
      search.addEventListener('input', () => {
        ui.search = search.value;
        ui.page = 1;
        app.render();
        const el = document.getElementById('pip-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
    }

    const cat = document.getElementById('pip-cat-filter');
    if (cat) cat.addEventListener('change', () => { ui.category = cat.value; ui.page = 1; app.render(); });

    const linkFilter = document.getElementById('pip-link-filter');
    if (linkFilter) linkFilter.addEventListener('change', () => { ui.linkFilter = linkFilter.value; ui.page = 1; app.render(); });

    const pageSizeEl = document.getElementById('pip-page-size');
    if (pageSizeEl) {
      pageSizeEl.addEventListener('change', () => {
        ui.pageSize = parseInt(pageSizeEl.value, 10) || 100;
        ui.page = 1;
        app.render();
      });
    }

    const first = document.getElementById('pip-first-page');
    const prev = document.getElementById('pip-prev-page');
    const next = document.getElementById('pip-next-page');
    const last = document.getElementById('pip-last-page');
    if (first) first.addEventListener('click', () => { ui.page = 1; app.render(); });
    if (prev) prev.addEventListener('click', () => { ui.page = Math.max(1, ui.page - 1); app.render(); });
    if (next) next.addEventListener('click', () => { ui.page += 1; app.render(); });
    if (last) last.addEventListener('click', () => { ui.page = 9999; app.render(); });

    document.querySelectorAll('[data-filter-bns]').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.search = btn.dataset.filterBns || '';
        ui.page = 1;
        app.render();
      });
    });

    const uploadBtn = document.getElementById('btn-upload-pip-master');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', () => this.openUploadPipMasterModal(app));
    }

    document.querySelectorAll('[data-edit-pip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = String(btn.dataset.editPip || '').toUpperCase();
        const rec = (app.state.pipMaster || []).find(r => String(r.pipCode || '').toUpperCase() === key);
        if (!rec) return;
        const { escapeHtml } = window.TMS.Components;
        window.TMS.Components.openModal({
          title: `Edit PIP Mapping — ${rec.pipCode}`,
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:12px;">
              <div class="form-group">
                <label class="form-label">PIP Code</label>
                <input class="form-control mono" value="${escapeHtml(rec.pipCode)}" disabled>
              </div>
              <div class="form-group">
                <label class="form-label">Linked BNS Code <span class="req">*</span></label>
                <input id="epip-bns" class="form-control mono" value="${escapeHtml(rec.bnsCode)}">
              </div>
              <div class="form-group">
                <label class="form-label">Category</label>
                <input id="epip-cat" class="form-control" value="${escapeHtml(rec.category || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">Description</label>
                <input id="epip-desc" class="form-control" value="${escapeHtml(rec.description || '')}">
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="save-edit-pip">Update Mapping</button>
          `
        });

        document.getElementById('save-edit-pip').addEventListener('click', async () => {
          const bnsCode = document.getElementById('epip-bns').value.trim();
          if (!bnsCode) {
            window.TMS.Components.showToast('BNS Code required', 'Please specify a BNS Code.', 'error');
            return;
          }
          rec.bnsCode = bnsCode;
          rec.category = document.getElementById('epip-cat').value.trim();
          rec.description = document.getElementById('epip-desc').value.trim();
          if (app.savePipMaster) await app.savePipMaster();
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('PIP mapping updated', `${rec.pipCode} → ${rec.bnsCode}`, 'success');
          app.render();
        });
      });
    });

    document.querySelectorAll('[data-del-pip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pipCode = btn.dataset.delPip;
        window.TMS.Components.confirmDialog({
          title: 'Remove PIP Code Mapping',
          message: `Remove PIP Code ${pipCode} from PIP Code Master?`,
          confirmLabel: 'Remove',
          onConfirm: async () => {
            const key = String(pipCode || '').toUpperCase();
            app.state.pipMaster = (app.state.pipMaster || []).filter(r => String(r.pipCode || '').toUpperCase() !== key);
            if (app.savePipMaster) await app.savePipMaster();
            app.render();
          }
        });
      });
    });
  }
};
