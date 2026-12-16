/* ==========================================================================
   SCREEN 5: Dynamic Excel Column Mapping (Real Uploaded Sheet + BNS Matching)
   ========================================================================== */

window.TMS = window.TMS || {};
window.TMS.Screens = window.TMS.Screens || {};

window.TMS.Screens['product-mapping'] = {
  detectDataType(colHeader, samples) {
    const low = colHeader.toLowerCase();
    if (low.includes('price') || low.includes('£')) return 'Currency (£)';
    if (low.includes('qty') || low.includes('quantity')) return 'Number';
    if (low.includes('substitute') || low.includes('code') || low.includes('pip') || low.includes('dm+d')) return 'Code / ID';
    const first = samples.find(v => v !== undefined && v !== '');
    if (first && /^\d+(\.\d+)?$/.test(String(first).trim())) return 'Number';
    return 'Text';
  },

  normalizeName(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9./%\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  },

  runMatchingAgainstMaster(app, sheet, colMap) {
    const headers = sheet.headers;
    const cat = app.state.selectedCustomerCategory || 'A';
    const priceKey = cat === 'B' ? 'priceB' : cat === 'C' ? 'priceC' : 'priceA';

    // Index BNS Product Master & PIP Code Master (1 BNS Code -> N unique PIP Codes)
    const byPip = new Map();
    const byCode = new Map();
    const byNorm = new Map();
    app.state.products.forEach(p => {
      if (p.pipCode) byPip.set(String(p.pipCode).toUpperCase(), p);
      if (p.code) byCode.set(String(p.code).toUpperCase(), p);
      byNorm.set(this.normalizeName(p.name), p);
    });
    const pipToBnsMap = app.getPipToBnsMap ? app.getPipToBnsMap() : new Map();

    const getColIndex = (targetKey) => {
      const h = headers.find(col => colMap[col] && colMap[col].imported !== false && colMap[col].targetKey === targetKey);
      return h ? headers.indexOf(h) : -1;
    };

    const idxCode = getColIndex('customerProductCode');
    const idxPipField = getColIndex('pipCode');
    const idxName = getColIndex('productName');
    const idxStrength = getColIndex('productStrength');
    const idxQty = getColIndex('quantity');
    const idxPack = getColIndex('packSize');
    const idxTarget = getColIndex('targetPrice');

    const lineItems = [];
    let sr = 0;

    for (let rIdx = 0; rIdx < sheet.allRows.length; rIdx++) {
      const row = sheet.allRows[rIdx];
      const prodName = idxName >= 0 ? (row[idxName] || '').trim() : '';
      const rawStrength = idxStrength >= 0 ? (row[idxStrength] || '').trim() : '';
      const rawCode = idxCode >= 0 ? (row[idxCode] || '').trim() : '';
      const rawPipField = idxPipField >= 0 ? (row[idxPipField] || '').trim() : '';
      const rawPip = rawPipField || rawCode;
      if (!prodName && !rawCode && !rawPipField) continue;

      const fullProdName = (prodName && rawStrength && !prodName.toLowerCase().includes(rawStrength.toLowerCase()))
        ? `${prodName} ${rawStrength}`
        : prodName;

      sr += 1;
      const qty = idxQty >= 0 ? (parseFloat(String(row[idxQty] || '0').replace(/,/g, '')) || 0) : 1;
      const pack = idxPack >= 0 ? (row[idxPack] || '').trim() : 'Pack';
      const targetRaw = idxTarget >= 0 ? String(row[idxTarget] || '').replace(/[£,]/g, '').trim() : '';
      const targetPrice = targetRaw !== '' && !isNaN(parseFloat(targetRaw)) ? parseFloat(targetRaw) : null;

      // Tiered Match against BNS Product Master & PIP Code Master
      let matched = null;
      let matchSource = rawPip ? 'No match in Master' : 'No PIP / BNS Code';
      let confidence = 0;
      let status = 'Unmatched';

      const resolveCode = (rawVal, preferPipFirst) => {
        const key = rawVal.toUpperCase();
        if (!key) return null;
        if (!preferPipFirst && byCode.has(key)) {
          return { prod: byCode.get(key), source: 'BNS Code Exact' };
        }
        const pipEntry = pipToBnsMap.get(key);
        if (pipEntry && pipEntry.bnsCode) {
          const linkedProd = byCode.get(String(pipEntry.bnsCode).toUpperCase());
          if (linkedProd) return { prod: linkedProd, source: 'PIP Master → BNS Code' };
        }
        if (byPip.has(key)) {
          return { prod: byPip.get(key), source: preferPipFirst ? 'PIP Code Exact' : 'PIP / BNS Code Exact' };
        }
        if (preferPipFirst && byCode.has(key)) {
          return { prod: byCode.get(key), source: 'BNS Code Exact' };
        }
        return null;
      };

      const codeHit = (rawCode ? resolveCode(rawCode, false) : null) || (rawPipField ? resolveCode(rawPipField, true) : null);
      const pipKey = rawPip.toUpperCase();
      const pipMasterEntry = (rawPipField ? pipToBnsMap.get(rawPipField.toUpperCase()) : null) || (pipKey ? pipToBnsMap.get(pipKey) : null);

      if (codeHit) {
        matched = codeHit.prod;
        matchSource = codeHit.source;
        confidence = 99;
        status = 'Matched';
      } else if (fullProdName) {
        const normCust = this.normalizeName(fullProdName);
        if (byNorm.has(normCust)) {
          matched = byNorm.get(normCust);
          matchSource = rawPip ? 'Product Name Exact' : 'Name Match (No PIP)';
          confidence = 95;
          status = 'Matched';
        } else {
          // Token overlap fallback on significant tokens (including strength when provided)
          const stopWords = new Set(['of', 'in', 'to', 'or', 'by', 'on', 'at', 'for', 'and', 'the']);
          const tokens = normCust.split(' ').filter(t => t.length >= 2 && !stopWords.has(t)).slice(0, 4);
          if (tokens.length >= 2) {
            let bestScore = 0;
            let bestProd = null;
            for (const p of app.state.products) {
              const pNorm = this.normalizeName(p.name);
              let hits = 0;
              for (const t of tokens) if (pNorm.includes(t)) hits++;
              const score = Math.round((hits / tokens.length) * 85);
              if (score > bestScore) { bestScore = score; bestProd = p; }
              if (bestScore >= 85) break;
            }
            if (bestProd && bestScore >= 60) {
              matched = bestProd;
              matchSource = rawPip ? 'Name Similarity' : 'Name Similarity (No PIP)';
              confidence = bestScore;
              status = bestScore >= 80 ? 'Manual Review' : 'Multiple Matches';
            }
          }
        }
      }
      if (!matched && pipMasterEntry && pipMasterEntry.bnsCode) {
        matchSource = `PIP → BNS ${pipMasterEntry.bnsCode} (Not in Product Master)`;
      }

      const tierPrice = matched ? (matched[priceKey] || 0) : 0;

      lineItems.push({
        sr,
        sourceRowIndex: rIdx,
        custCode: rawCode || rawPipField || '— (No Code)',
        pipCode: rawPipField,
        strength: rawStrength,
        custName: fullProdName || rawCode || rawPipField,
        custDesc: `Qty: ${qty}`,
        qty,
        unit: pack || 'Pack',
        compCode: matched ? matched.code : '',
        compName: matched ? matched.name : '',
        matchSource,
        confidence,
        status,
        priceA: matched ? matched.priceA : 0,
        priceB: matched ? matched.priceB : 0,
        priceC: matched ? matched.priceC : 0,
        stock: matched ? matched.stock : 0,
        active: matched ? matched.active : true,
        masterPrice: tierPrice,
        targetPrice,
        finalPrice: tierPrice,
        manualOverride: false
      });
    }

    return lineItems;
  },

  render(state) {
    const icon = (n, s) => window.TMS.Icons(n, s);
    const { escapeHtml, renderWorkflowStepper } = window.TMS.Components;
    const wb = state.uploadedWorkbook;
    const sheet = wb && wb.sheets ? (wb.sheets[state.activeSheetIdx] || wb.sheets[0]) : null;

    if (!wb || !sheet) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">Dynamic Excel Column Mapping</h1>
            <p class="page-subtitle">Upload a customer Excel tender file first to detect all columns dynamically.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Go to Upload Tender</button>
          </div>
        </div>
        ${renderWorkflowStepper(3)}
        <div class="card">
          <div class="empty-state" style="padding:56px 24px;">
            <div class="empty-state-icon">${icon('gitCompare', 26)}</div>
            <h4>No Tender Excel Uploaded Yet</h4>
            <p>Select a customer and upload an <code>.xlsx</code> or <code>.csv</code> file in Upload Tender first. All columns from your file will appear here automatically.</p>
            <button class="btn btn-primary" data-nav="upload-tender">${icon('upload', 15)} Upload Tender Excel</button>
          </div>
        </div>
      `;
    }

    const tmsFields = window.TMS.MockData.tmsTargetFields;
    const validKeys = new Set(tmsFields.map(f => f.key));
    const colMap = state.columnMappings || {};
    const selectedCust = state.customers.find(c => c.id === state.selectedCustomerId) || null;
    const customerLabel = selectedCust
      ? `${selectedCust.name} (Category ${selectedCust.category || state.selectedCustomerCategory || 'A'})`
      : `Category ${state.selectedCustomerCategory || 'A'}`;

    const totalExcelCols = sheet.headers.length;
    const importedCount = sheet.headers.filter(h => {
      const e = colMap[h];
      return e && e.targetKey && validKeys.has(e.targetKey) && e.imported !== false;
    }).length;

    const coveredTargets = new Set(
      sheet.headers.map(h => {
        const e = colMap[h];
        return e && e.imported !== false && validKeys.has(e.targetKey) ? e.targetKey : '';
      }).filter(Boolean)
    );
    const missingRequired = tmsFields.filter(f => f.required && !coveredTargets.has(f.key));

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Let's make sure your tender data transfers correctly.</h1>
          <p class="page-subtitle">Each column from your Excel file needs to be matched to a field in BNS TMS. Select the columns you want to import and update any that are not mapped.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="btn-save-template">${icon('database', 15)} Save Template</button>
          <button class="btn btn-secondary" id="btn-preview-mapping">${icon('eye', 15)} Preview</button>
        </div>
      </div>

      ${renderWorkflowStepper(3)}

      <!-- Context Strip -->
      <div class="context-strip">
        <div class="context-strip-items">
          <div>
            <div class="context-kv-label">Selected Customer</div>
            <div class="context-kv-value">${escapeHtml(customerLabel)}</div>
          </div>
          <div>
            <div class="context-kv-label">Excel File Name</div>
            <div class="context-kv-value mono">${escapeHtml(wb.fileName)}</div>
          </div>
          <div>
            <div class="context-kv-label">Worksheet Name</div>
            <div class="context-kv-value mono">${escapeHtml(sheet.name)}</div>
          </div>
          <div>
            <div class="context-kv-label">Detected Columns</div>
            <div class="context-kv-value">${totalExcelCols} Columns (${sheet.rows} rows)</div>
          </div>
        </div>
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.22);">
            ${importedCount} of ${totalExcelCols} Columns Selected
          </span>
        </div>
      </div>

      ${missingRequired.length > 0 ? `
        <div class="alert alert-warning" style="margin-bottom:16px;">
          <div>${icon('alertTriangle', 18)}</div>
          <div>
            <strong>Required BNS TMS Field(s) Unmapped:</strong>
            Please map at least one column to: ${missingRequired.map(f => `<strong>${escapeHtml(f.label)}</strong>`).join(', ')}.
          </div>
        </div>
      ` : ''}

      <!-- Reference-Style Match Table -->
      <div class="match-card-shell">
        <div class="match-table-scroll">
          <table class="match-table">
            <thead>
              <tr>
                <th style="width:74px;">Import</th>
                <th>File column name</th>
                <th style="text-align:center;">Match to</th>
                <th>BNS TMS field names</th>
                <th>Preview data</th>
                <th>Data Type</th>
              </tr>
            </thead>
            <tbody>
              ${sheet.headers.map((colHeader, idx) => {
      const sample1 = sheet.sampleRows[0] && sheet.sampleRows[0][idx] !== undefined ? sheet.sampleRows[0][idx] : '';
      const sample2 = sheet.sampleRows[1] && sheet.sampleRows[1][idx] !== undefined ? sheet.sampleRows[1][idx] : '';
      const rawEntry = colMap[colHeader] || { targetKey: '', mode: 'manual', imported: false };
      const hasValidKey = Boolean(rawEntry.targetKey) && validKeys.has(rawEntry.targetKey);
      const entry = hasValidKey ? rawEntry : { targetKey: '', mode: 'manual', imported: false };
      const isImported = entry.imported !== false && Boolean(entry.targetKey);
      const dataType = isImported ? this.detectDataType(colHeader, [sample1, sample2]) : '';

      return `
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        class="match-checkbox"
                        data-toggle-import="${escapeHtml(colHeader)}"
                        ${isImported ? 'checked' : ''}
                        aria-label="Import ${escapeHtml(colHeader)}"
                      >
                    </td>
                    <td>
                      <div class="match-file-pill ${!entry.targetKey ? 'unrecognized' : ''}" title="${escapeHtml(colHeader)}">
                        ${escapeHtml(colHeader)}
                      </div>
                    </td>
                    <td class="match-arrow-cell">
                      ${isImported
          ? `<span class="match-arrow-ok" title="Matched to BNS TMS field">
                             <svg width="36" height="14" viewBox="0 0 36 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="7" x2="33" y2="7"/><polyline points="28 2 34 7 28 12"/></svg>
                           </span>`
          : `<span class="match-arrow-warn" title="Not mapped / skipped">!</span>`
        }
                    </td>
                    <td style="min-width:230px;">
                      <select class="form-select" style="width:100%;" data-map-col="${escapeHtml(colHeader)}" aria-label="BNS TMS field for ${escapeHtml(colHeader)}">
                        <option value="">Select BNS TMS field...</option>
                        ${tmsFields.map(f => `
                          <option value="${f.key}" ${entry.targetKey === f.key ? 'selected' : ''}>
                            ${escapeHtml(f.label)}${f.required ? ' *' : ''}
                          </option>
                        `).join('')}
                      </select>
                      <div style="font-size:11px; color:var(--color-text-muted); margin-top:4px;">
                        ${entry.targetKey
          ? (entry.mode === 'auto' ? '<span style="color:var(--color-blue-700); font-weight:600;">Automatically Suggested</span>' : '<span style="color:var(--color-warning-700); font-weight:600;">Manual Mapping</span>')
          : 'Not mapped'}
                      </div>
                    </td>
                    <td>
                      <div class="match-preview-lines">
                        <div title="${escapeHtml(sample1)}">${escapeHtml(sample1 || '—')}</div>
                        <div title="${escapeHtml(sample2)}" style="color:var(--color-text-muted);">${escapeHtml(sample2 || '—')}</div>
                      </div>
                    </td>
                    <td style="color:var(--color-text-secondary); font-size:12.5px; white-space:nowrap;">
                      ${escapeHtml(dataType)}
                    </td>
                  </tr>
                `;
    }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:18px; flex-wrap:wrap; gap:12px;">
        <button class="btn btn-secondary" data-nav="upload-tender">${icon('arrowLeft', 14)} Back to Upload</button>
        <div style="display:flex; gap:10px; align-items:center;">
          <span style="font-size:12.5px; color:var(--color-text-muted);">${importedCount} columns selected • ${sheet.rows} rows will be matched against BNS Product Master</span>
          <button class="btn btn-primary" id="btn-confirm-mapping" style="min-width:140px;">
            <span>Continue</span>
            ${icon('arrowRight', 15)}
          </button>
        </div>
      </div>
    `;
  },

  bind(app) {
    const wb = app.state.uploadedWorkbook;
    const sheet = wb && wb.sheets ? (wb.sheets[app.state.activeSheetIdx] || wb.sheets[0]) : null;
    if (!wb || !sheet) return;
    const tmsFields = window.TMS.MockData.tmsTargetFields;

    document.querySelectorAll('[data-toggle-import]').forEach(chk => {
      chk.addEventListener('change', () => {
        const colHeader = chk.dataset.toggleImport;
        const prev = app.state.columnMappings[colHeader] || { targetKey: '', mode: 'manual' };
        app.state.columnMappings[colHeader] = {
          ...prev,
          imported: chk.checked,
          status: chk.checked && prev.targetKey ? 'Mapped' : 'Unmapped'
        };
        app.render();
      });
    });

    document.querySelectorAll('[data-map-col]').forEach(sel => {
      sel.addEventListener('change', () => {
        const colHeader = sel.dataset.mapCol;
        const targetKey = sel.value;
        app.state.columnMappings[colHeader] = {
          targetKey,
          mode: 'manual',
          imported: Boolean(targetKey),
          status: targetKey ? 'Mapped' : 'Unmapped'
        };
        app.render();
      });
    });

    const saveBtn = document.getElementById('btn-save-template');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const cust = app.state.customers.find(c => c.id === app.state.selectedCustomerId);
        window.TMS.Components.openModal({
          title: 'Save Excel Mapping Template',
          size: 'sm',
          bodyHtml: `
            <div style="display:grid; gap:14px;">
              <div class="form-group">
                <label class="form-label">Template Name <span class="req">*</span></label>
                <input id="tpl-name-input" class="form-control" value="${cust ? cust.name + ' Template' : 'Standard BOQ Template'}">
              </div>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="confirm-save-tpl">Save Template</button>
          `
        });
        document.getElementById('confirm-save-tpl').addEventListener('click', () => {
          const name = document.getElementById('tpl-name-input').value.trim();
          if (cust && name) {
            const mappedList = Object.entries(app.state.columnMappings)
              .filter(([, v]) => v.targetKey && v.imported !== false)
              .map(([col, v]) => `${col} → ${v.targetKey}`);
            cust.templates.unshift({
              name,
              sheet: sheet.name,
              headerRow: sheet.headerRow,
              isDefault: true,
              mappings: mappedList
            });
          }
          window.TMS.Components.closeModal();
          window.TMS.Components.showToast('Template saved', `"${name}" saved to Customer Management.`, 'success');
        });
      });
    }

    const previewBtn = document.getElementById('btn-preview-mapping');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        const colMap = app.state.columnMappings || {};
        const mappedCols = sheet.headers
          .map((h, idx) => ({ colHeader: h, idx, entry: colMap[h] }))
          .filter(x => x.entry && x.entry.targetKey && x.entry.imported !== false);

        window.TMS.Components.openModal({
          title: 'Normalized Mapping Preview',
          size: 'lg',
          bodyHtml: `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    ${mappedCols.map(c => {
            const f = tmsFields.find(tf => tf.key === c.entry.targetKey);
            return `<th>${f ? window.TMS.Components.escapeHtml(f.label) : c.entry.targetKey}</th>`;
          }).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${sheet.sampleRows.map(r => `
                    <tr>
                      ${mappedCols.map(c => `<td>${window.TMS.Components.escapeHtml(r[c.idx] || '—')}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `
        });
      });
    }

    const confirmBtn = document.getElementById('btn-confirm-mapping');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        const lineItems = this.runMatchingAgainstMaster(app, sheet, app.state.columnMappings);
        app.state.lineItems = lineItems;

        const cust = app.state.customers.find(c => c.id === app.state.selectedCustomerId);
        const tenderId = 'TND-' + new Date().getFullYear() + '-' + String(app.state.tenders.length + 1).padStart(4, '0');
        const unmatchedCount = lineItems.filter(l => l.status === 'Unmatched').length;
        const totalVal = lineItems.reduce((s, l) => s + l.qty * l.finalPrice, 0);

        const tenderRecord = {
          id: tenderId,
          reference: wb.tenderRef || wb.fileName,
          customerId: cust ? cust.id : 'CUST-001',
          customerName: cust ? cust.name : 'Customer',
          customerCategory: app.state.selectedCustomerCategory || 'A',
          tenderDate: new Date().toISOString().slice(0, 10),
          deadline: '—',
          assignedTo: (app.state.currentUser && app.state.currentUser.name) || window.TMS.MockData.currentUser.name,
          assigneeInitials: (app.state.currentUser && app.state.currentUser.initials) || window.TMS.MockData.currentUser.initials,
          teamStage: 'Tender Team',
          hasTargetPrice: lineItems.some(l => l.targetPrice !== null),
          awardOutcome: 'In Progress',
          status: 'Matching in Progress',
          lineCount: lineItems.length,
          unmatchedCount,
          value: totalVal,
          fileName: wb.fileName,
          sheetName: sheet.name
        };

        app.state.tenders.unshift(tenderRecord);
        app.state.activeTenderId = tenderId;
        if (app.state.uploadedWorkbook) {
          app.state.uploadedWorkbook.submitted = true;
          app.state.activeTenderWorkbook = app.state.uploadedWorkbook;
          app.state.activeTenderSheetIdx = app.state.activeSheetIdx || 0;
        }
        if (cust) cust.totalTenders += 1;

        app.state.activities.unshift({
          id: Date.now(),
          title: `Uploaded & mapped ${wb.fileName} (${lineItems.length} rows)`,
          meta: `${tenderRecord.customerName} (Cat ${tenderRecord.customerCategory}) • ${tenderId}`,
          time: 'Just now',
          tone: 'blue',
          icon: 'upload'
        });

        window.TMS.Components.showToast('Matching complete', `Processed ${lineItems.length} lines against BNS Product Master.`, 'success');
        app.navigate('product-matching');
      });
    }
  }
};
