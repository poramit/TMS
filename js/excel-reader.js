/* ==========================================================================
   Zero-Dependency In-Browser Excel (.xlsx & .csv) Reader
   Uses browser-native DecompressionStream('deflate-raw') + DOMParser.
   Works offline and over file:// without external CDN libraries.
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.ExcelReader = (function () {
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQuotes = false; }
        else { cur += ch; }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { row.push(cur.trim()); cur = ''; }
        else if (ch === '\r' && next === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; i++; }
        else if (ch === '\n' || ch === '\r') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
        else { cur += ch; }
      }
    }
    if (cur.length > 0 || row.length > 0) {
      row.push(cur.trim());
      rows.push(row);
    }
    return rows.filter(r => r.some(c => c !== ''));
  }

  async function inflateRaw(uint8) {
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([uint8]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  }

  async function unzipEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    // Find End of Central Directory (PK\x05\x06)
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) throw new Error('Invalid .xlsx archive (missing ZIP EOCD).');

    const cdCount = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder('utf-8');
    const entries = {};
    const rawEntries = [];

    let ptr = cdOffset;
    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const flags = view.getUint16(ptr + 8, true);
      const method = view.getUint16(ptr + 10, true);
      const dosTime = view.getUint16(ptr + 12, true);
      const dosDate = view.getUint16(ptr + 14, true);
      const crc32 = view.getUint32(ptr + 16, true);
      const compSize = view.getUint32(ptr + 20, true);
      const uncompSize = view.getUint32(ptr + 24, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const nameBytes = bytes.subarray(ptr + 46, ptr + 46 + nameLen);
      const name = decoder.decode(nameBytes);
      ptr += 46 + nameLen + extraLen + commentLen;

      if (name.endsWith('/')) continue;
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);

      rawEntries.push({
        name,
        flags: flags & ~0x0008, // clear data-descriptor bit when re-emitting with explicit sizes
        method,
        dosTime,
        dosDate,
        crc32,
        compSize,
        uncompSize,
        data: slice
      });

      entries[name] = async () => {
        if (method === 0) return decoder.decode(slice);
        if (method === 8) return await inflateRaw(slice);
        throw new Error(`Unsupported ZIP compression method ${method}`);
      };
    }
    return { entries, rawEntries };
  }

  function colIndexToLetters(idx) {
    let n = idx + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function colRefToIndex(ref) {
    const letters = (ref || '').replace(/[0-9]/g, '').toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  }

  function detectHeaderRow(rows) {
    const keywords = ['substitute', 'code', 'pip', 'dmd', 'nm', 'product', 'description', 'drug', 'qty', 'quantity', 'order', 'unit', 'pack', 'price', 'target', 'line', 'item', 'category', 'stock', 'status', 'statues'];
    let bestIdx = 1;
    let bestScore = -1;
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const nonEmpty = rows[i].filter(c => c !== '');
      if (nonEmpty.length < 2) continue;
      let score = nonEmpty.length;
      const joined = nonEmpty.join(' ').toLowerCase();
      keywords.forEach(k => { if (joined.includes(k)) score += 2; });
      if (score > bestScore) { bestScore = score; bestIdx = i + 1; }
    }
    return bestIdx;
  }

  function buildSheetObject(name, rows, xmlPath = '') {
    if (!rows.length) {
      return { name, xmlPath, rows: 0, cols: 0, headerRow: 1, metaRows: [], headers: [], allRows: [], rowNumbers: [], sampleRows: [] };
    }
    const headerRow = detectHeaderRow(rows);
    const rawHeader = rows[headerRow - 1] || [];
    let lastCol = 0;
    rawHeader.forEach((h, idx) => { if (h !== '') lastCol = idx + 1; });
    if (lastCol === 0) lastCol = Math.max(...rows.slice(0, 10).map(r => r.length), 1);

    const headers = [];
    for (let c = 0; c < lastCol; c++) {
      headers.push(rawHeader[c] || `Column_${c + 1}`);
    }
    const metaRows = rows.slice(0, headerRow - 1).map(r => {
      const padded = [];
      for (let c = 0; c < lastCol; c++) padded.push(r[c] || '');
      return padded;
    });
    const allRows = [];
    const rowNumbers = [];
    for (let i = headerRow; i < rows.length; i++) {
      const r = rows[i] || [];
      const padded = new Array(lastCol);
      let hasVal = false;
      for (let c = 0; c < lastCol; c++) {
        const v = r[c] || '';
        padded[c] = v;
        if (v !== '') hasVal = true;
      }
      if (hasVal) {
        allRows.push(padded);
        rowNumbers.push(i + 1);
      }
    }

    return {
      name,
      xmlPath,
      rows: allRows.length,
      cols: headers.length,
      headerRow,
      metaRows,
      headers,
      allRows,
      rowNumbers,
      sampleRows: allRows.slice(0, 8)
    };
  }

  function decodeXmlEntities(str) {
    if (!str || str.indexOf('&') === -1) return str;
    return str
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&amp;/g, '&');
  }

  function extractXmlAttr(tag, attrName) {
    const dq = tag.indexOf(' ' + attrName + '="');
    if (dq !== -1) {
      const start = dq + attrName.length + 3;
      const end = tag.indexOf('"', start);
      return end !== -1 ? tag.slice(start, end) : '';
    }
    const sq = tag.indexOf(' ' + attrName + "='");
    if (sq !== -1) {
      const start = sq + attrName.length + 3;
      const end = tag.indexOf("'", start);
      return end !== -1 ? tag.slice(start, end) : '';
    }
    return '';
  }

  function parseWorksheetXmlFast(xmlText, sharedStrings) {
    const matrix = [];
    let pos = 0;
    let seqRow = 0;

    while (true) {
      const rowStart = xmlText.indexOf('<row', pos);
      if (rowStart === -1) break;
      const afterRowTag = xmlText.charCodeAt(rowStart + 4);
      if (afterRowTag !== 32 && afterRowTag !== 62 && afterRowTag !== 47) {
        pos = rowStart + 4;
        continue;
      }
      const rowTagEnd = xmlText.indexOf('>', rowStart);
      if (rowTagEnd === -1) break;

      const rowOpen = xmlText.slice(rowStart, rowTagEnd + 1);
      const rAttr = extractXmlAttr(rowOpen, 'r');
      const rIdx = rAttr ? (parseInt(rAttr, 10) - 1) : seqRow;
      seqRow++;

      if (xmlText.charCodeAt(rowTagEnd - 1) === 47) {
        while (matrix.length <= rIdx) matrix.push([]);
        pos = rowTagEnd + 1;
        continue;
      }

      const rowClose = xmlText.indexOf('</row>', rowTagEnd);
      if (rowClose === -1) break;
      while (matrix.length <= rIdx) matrix.push([]);
      const rowRow = matrix[rIdx];

      let cPos = rowTagEnd + 1;
      let seqCol = 0;
      while (cPos < rowClose) {
        const cStart = xmlText.indexOf('<c', cPos);
        if (cStart === -1 || cStart >= rowClose) break;
        const afterC = xmlText.charCodeAt(cStart + 2);
        if (afterC !== 32 && afterC !== 62 && afterC !== 47) {
          cPos = cStart + 2;
          continue;
        }
        const cTagEnd = xmlText.indexOf('>', cStart);
        if (cTagEnd === -1 || cTagEnd >= rowClose) break;

        if (xmlText.charCodeAt(cTagEnd - 1) === 47) {
          seqCol++;
          cPos = cTagEnd + 1;
          continue;
        }

        const cClose = xmlText.indexOf('</c>', cTagEnd);
        if (cClose === -1 || cClose > rowClose) break;

        const cOpen = xmlText.slice(cStart, cTagEnd + 1);
        const ref = extractXmlAttr(cOpen, 'r');
        const cIdx = ref ? colRefToIndex(ref) : seqCol;
        seqCol++;
        const type = extractXmlAttr(cOpen, 't');

        let val = '';
        if (type === 'inlineStr') {
          let tPos = cTagEnd + 1;
          while (tPos < cClose) {
            const tStart = xmlText.indexOf('<t', tPos);
            if (tStart === -1 || tStart >= cClose) break;
            const tTagEnd = xmlText.indexOf('>', tStart);
            if (tTagEnd === -1 || tTagEnd >= cClose) break;
            const tClose = xmlText.indexOf('</t>', tTagEnd);
            if (tClose === -1 || tClose > cClose) break;
            val += decodeXmlEntities(xmlText.slice(tTagEnd + 1, tClose));
            tPos = tClose + 4;
          }
        } else {
          const vStart = xmlText.indexOf('<v', cTagEnd + 1);
          if (vStart !== -1 && vStart < cClose) {
            const vTagEnd = xmlText.indexOf('>', vStart);
            const vClose = vTagEnd !== -1 ? xmlText.indexOf('</v>', vTagEnd) : -1;
            if (vTagEnd !== -1 && vClose !== -1 && vClose < cClose) {
              val = xmlText.slice(vTagEnd + 1, vClose);
              if (type === 's' && val !== '') {
                val = sharedStrings[parseInt(val, 10)] || '';
              } else if (type === 'b') {
                val = val === '1' ? 'TRUE' : 'FALSE';
              } else {
                val = decodeXmlEntities(val);
              }
            }
          }
        }

        while (rowRow.length <= cIdx) rowRow.push('');
        rowRow[cIdx] = String(val).trim();
        cPos = cClose + 4;
      }

      pos = rowClose + 6;
    }

    return matrix;
  }

  async function parseXlsx(arrayBuffer) {
    const { entries } = await unzipEntries(arrayBuffer);
    const parser = new DOMParser();

    const getEntryReader = (path) => {
      if (entries[path]) return entries[path];
      const low = path.toLowerCase();
      const matchedKey = Object.keys(entries).find(k => k.toLowerCase() === low);
      return matchedKey ? entries[matchedKey] : null;
    };

    // Shared Strings
    const sharedStrings = [];
    const ssReader = getEntryReader('xl/sharedStrings.xml');
    if (ssReader) {
      const ssXml = parser.parseFromString(await ssReader(), 'application/xml');
      const sis = ssXml.getElementsByTagName('si');
      for (let i = 0; i < sis.length; i++) {
        const ts = sis[i].getElementsByTagName('t');
        let str = '';
        for (let j = 0; j < ts.length; j++) str += ts[j].textContent || '';
        sharedStrings.push(str);
      }
    }

    // Workbook sheet names & relationship IDs
    const sheetMeta = [];
    const wbReader = getEntryReader('xl/workbook.xml');
    if (wbReader) {
      const wbXml = parser.parseFromString(await wbReader(), 'application/xml');
      const relMap = {};
      const relReader = getEntryReader('xl/_rels/workbook.xml.rels');
      if (relReader) {
        const relXml = parser.parseFromString(await relReader(), 'application/xml');
        const rels = relXml.getElementsByTagName('Relationship');
        for (let i = 0; i < rels.length; i++) {
          const id = rels[i].getAttribute('Id');
          const target = (rels[i].getAttribute('Target') || '').replace(/^(\.\.\/)+/, '').replace(/^\/?/, '');
          relMap[id] = target.startsWith('xl/') ? target : `xl/${target}`;
        }
      }
      const sheets = wbXml.getElementsByTagName('sheet');
      for (let i = 0; i < sheets.length; i++) {
        const name = sheets[i].getAttribute('name') || `Sheet${i + 1}`;
        const rId = sheets[i].getAttribute('r:id') || sheets[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        const path = relMap[rId] || `xl/worksheets/sheet${i + 1}.xml`;
        sheetMeta.push({ name, path });
      }
    }

    const parsedSheets = [];
    for (const sm of sheetMeta) {
      const wsReader = getEntryReader(sm.path);
      if (!wsReader) continue;
      const wsXmlText = await wsReader();
      let matrix;
      if (wsXmlText.length > 1500000) {
        matrix = parseWorksheetXmlFast(wsXmlText, sharedStrings);
      } else {
        const wsXml = parser.parseFromString(wsXmlText, 'application/xml');
        const rowNodes = wsXml.getElementsByTagName('row');
        matrix = [];

        for (let r = 0; r < rowNodes.length; r++) {
          const rIdxAttr = rowNodes[r].getAttribute('r');
          const rIdx = rIdxAttr ? parseInt(rIdxAttr, 10) - 1 : r;
          while (matrix.length <= rIdx) matrix.push([]);
          const cells = rowNodes[r].getElementsByTagName('c');
          for (let c = 0; c < cells.length; c++) {
            const cell = cells[c];
            const ref = cell.getAttribute('r');
            const cIdx = ref ? colRefToIndex(ref) : c;
            const type = cell.getAttribute('t');
            let val = '';
            if (type === 'inlineStr') {
              const tNodes = cell.getElementsByTagName('t');
              for (let t = 0; t < tNodes.length; t++) val += tNodes[t].textContent || '';
            } else {
              const vNode = cell.getElementsByTagName('v')[0];
              val = vNode ? (vNode.textContent || '') : '';
              if (type === 's' && val !== '') {
                val = sharedStrings[parseInt(val, 10)] || '';
              } else if (type === 'b') {
                val = val === '1' ? 'TRUE' : 'FALSE';
              }
            }
            while (matrix[rIdx].length <= cIdx) matrix[rIdx].push('');
            matrix[rIdx][cIdx] = String(val).trim();
          }
        }
      }
      parsedSheets.push(buildSheetObject(sm.name, matrix, sm.path));
    }
    return parsedSheets;
  }

  function suggestMappings(headers) {
    const map = {};
    headers.forEach(col => {
      const low = col.toLowerCase().trim();
      let targetKey = '';
      if (low.includes('pip')) targetKey = 'pipCode';
      else if (low === 'code' || low.includes('bns') || low.includes('catalogue') || low.includes('part code')) targetKey = 'customerProductCode';
      else if (low.includes('strength')) targetKey = 'productStrength';
      else if (low.includes('dmd nm') || low.includes('description') || low.includes('drug') || low.includes('product') || low.includes('nomenclature')) targetKey = 'productName';
      else if (low.includes('org bulk') || low === 'qty' || low === 'order qty' || low === 'qty required' || low === 'order quantity') targetKey = 'quantity';
      else if (low.includes('target price') || low.includes('target £')) targetKey = 'targetPrice';
      else if (low.includes('pack') || low === 'unit' || low === 'uom') targetKey = 'packSize';
      else if (low.includes('depot') || low.includes('note') || low.includes('remark')) targetKey = 'notes';

      map[col] = {
        targetKey,
        mode: targetKey ? 'auto' : 'manual',
        imported: Boolean(targetKey),
        status: targetKey ? 'Mapped' : 'Unmapped'
      };
    });
    return map;
  }

  // Standard IEEE 802.3 CRC-32 table for ZIP generation
  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(entriesList, mimeType) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const item of entriesList) {
      const nameBytes = encoder.encode(item.name);
      const data = item.data;
      const method = item.method || 0;
      const flags = item.flags || 0;
      const dosTime = item.dosTime || 0;
      const dosDate = item.dosDate || 0x5421;
      const crc = item.crc32 !== undefined ? item.crc32 : crc32(data);
      const compSize = item.compSize !== undefined ? item.compSize : data.length;
      const uncompSize = item.uncompSize !== undefined ? item.uncompSize : data.length;

      const lfh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, flags, true);
      lv.setUint16(8, method, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, compSize, true);
      lv.setUint32(22, uncompSize, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      const cdfh = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdfh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, flags, true);
      cv.setUint16(10, method, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, compSize, true);
      cv.setUint32(24, uncompSize, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cdfh.set(nameBytes, 46);

      localParts.push(lfh, data);
      centralParts.push(cdfh);
      offset += lfh.length + data.length;
    }

    const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entriesList.length, true);
    ev.setUint16(10, entriesList.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: mimeType });
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // Find an existing non-target price column to populate in-place, or -1 to append BNS Best Price
  function findQuotedPriceColIndex(headers) {
    for (let i = 0; i < headers.length; i++) {
      const h = String(headers[i] || '').toLowerCase().trim();
      if (!h || h.includes('target')) continue;
      if (/\b(bns\s*(best)?\s*price|quoted\s*price|unit\s*price|offer\s*price|best\s*price|price|rate)\b/.test(h)) {
        return i;
      }
    }
    return -1;
  }

  function setXmlCellValue(wsXml, ns, rowEl, colIdx, excelRow, value, isNumber, fallbackStyle) {
    const ref = colIndexToLetters(colIdx) + excelRow;
    const cells = Array.from(rowEl.getElementsByTagName('c'));
    let cell = cells.find(c => (c.getAttribute('r') || '').toUpperCase() === ref);

    if (!cell) {
      cell = wsXml.createElementNS(ns, 'c');
      cell.setAttribute('r', ref);
      if (fallbackStyle) cell.setAttribute('s', fallbackStyle);
      const insertBefore = cells.find(c => colRefToIndex(c.getAttribute('r')) > colIdx) || null;
      rowEl.insertBefore(cell, insertBefore);
    }

    while (cell.firstChild) cell.removeChild(cell.firstChild);
    if (value === '' || value === null || value === undefined) {
      cell.removeAttribute('t');
      return;
    }

    if (isNumber) {
      cell.removeAttribute('t');
      const vNode = wsXml.createElementNS(ns, 'v');
      vNode.textContent = String(value);
      cell.appendChild(vNode);
    } else {
      cell.setAttribute('t', 'inlineStr');
      const isNode = wsXml.createElementNS(ns, 'is');
      const tNode = wsXml.createElementNS(ns, 't');
      tNode.textContent = String(value);
      isNode.appendChild(tNode);
      cell.appendChild(isNode);
    }
  }

  function buildStandaloneXlsxBlob(sheetName, allGridRows, headerRowNum) {
    const encoder = new TextEncoder();
    const safeSheetName = String(sheetName || 'Sheet1').replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || 'Sheet1';
    const maxCols = Math.max(...allGridRows.map(r => r.length), 1);

    const colsXml = [];
    for (let c = 0; c < maxCols; c++) {
      let maxLen = 10;
      for (const r of allGridRows) {
        const len = String(r[c] == null ? '' : r[c]).length;
        if (len > maxLen) maxLen = Math.min(48, len);
      }
      colsXml.push(`<col min="${c + 1}" max="${c + 1}" width="${maxLen + 3}" customWidth="1"/>`);
    }

    const rowXml = allGridRows.map((row, idx) => {
      const excelRow = idx + 1;
      const isHeader = excelRow === headerRowNum;
      const cellsXml = row.map((val, cIdx) => {
        if (val === '' || val === null || val === undefined) return '';
        const ref = colIndexToLetters(cIdx) + excelRow;
        const styleAttr = isHeader ? ' s="1"' : '';
        if (typeof val === 'number' && isFinite(val)) {
          return `<c r="${ref}"${styleAttr}><v>${val}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(val)}</t></is></c>`;
      }).filter(Boolean).join('');
      return `<row r="${excelRow}">${cellsXml}</row>`;
    }).join('');

    const dimEnd = colIndexToLetters(maxCols - 1) + Math.max(allGridRows.length, 1);

    const files = [
      {
        name: '[Content_Types].xml',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
          '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
          '</Types>'
        )
      },
      {
        name: '_rels/.rels',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
          '</Relationships>'
        )
      },
      {
        name: 'xl/workbook.xml',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          `<sheets><sheet name="${escapeXml(safeSheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
          '</workbook>'
        )
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
          '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
          '</Relationships>'
        )
      },
      {
        name: 'xl/styles.xml',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
          '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
          '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
          '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
          '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
          '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
          '</styleSheet>'
        )
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        data: encoder.encode(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
          `<dimension ref="A1:${dimEnd}"/>` +
          `<cols>${colsXml.join('')}</cols>` +
          `<sheetData>${rowXml}</sheetData>` +
          '</worksheet>'
        )
      }
    ];

    return buildZipBlob(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  function buildExportPlan(workbook, sheetIndex, lineItems) {
    const sheet = workbook && workbook.sheets ? (workbook.sheets[sheetIndex || 0] || workbook.sheets[0]) : null;
    if (!sheet) {
      const headers = ['Customer PIP Code', 'Product Description', 'Quantity', 'BNS Best Price (£)'];
      const rows = (lineItems || []).map(item => [
        item.custCode === '— (No PIP)' ? '' : item.custCode,
        item.custName || '',
        item.qty || 0,
        item.finalPrice > 0 ? Number(item.finalPrice.toFixed(2)) : ''
      ]);
      return {
        sheetName: 'Sheet1',
        headerRow: 1,
        metaRows: [],
        headers,
        rows,
        rowNumbers: rows.map((_, i) => i + 2),
        priceColIdx: 3,
        appendedPriceCol: false,
        priceColHeader: 'BNS Best Price (£)'
      };
    }

    const existingPriceIdx = findQuotedPriceColIndex(sheet.headers);
    const appendedPriceCol = existingPriceIdx < 0;
    const priceColIdx = appendedPriceCol ? sheet.headers.length : existingPriceIdx;
    const priceColHeader = appendedPriceCol ? 'BNS Best Price (£)' : sheet.headers[existingPriceIdx];
    const headers = appendedPriceCol ? [...sheet.headers, priceColHeader] : [...sheet.headers];

    const bySourceRow = new Map();
    (lineItems || []).forEach((item, idx) => {
      const key = item.sourceRowIndex !== undefined ? item.sourceRowIndex : idx;
      bySourceRow.set(key, item);
    });

    const rows = sheet.allRows.map((origRow, rIdx) => {
      const out = [...origRow];
      const item = bySourceRow.get(rIdx);
      const price = item && item.finalPrice > 0
        ? Number(item.finalPrice.toFixed(2))
        : (item && item.masterPrice > 0 ? Number(item.masterPrice.toFixed(2)) : '');
      if (appendedPriceCol) out.push(price);
      else out[priceColIdx] = price;
      return out;
    });

    return {
      sheet,
      sheetName: sheet.name,
      headerRow: sheet.headerRow || 1,
      metaRows: sheet.metaRows || [],
      headers,
      rows,
      rowNumbers: sheet.rowNumbers && sheet.rowNumbers.length === rows.length
        ? sheet.rowNumbers
        : rows.map((_, i) => (sheet.headerRow || 1) + 1 + i),
      priceColIdx,
      appendedPriceCol,
      priceColHeader
    };
  }

  async function exportWorkbook({ workbook, sheetIndex = 0, lineItems = [], tenderId = 'Tender' }) {
    const plan = buildExportPlan(workbook, sheetIndex, lineItems);
    const origName = (workbook && workbook.fileName) ? workbook.fileName.replace(/\.[^.]+$/, '') : tenderId;
    const fileName = `${origName}_BNS_Quoted.xlsx`;

    // If original .xlsx bytes are available, patch the active sheet XML in-place to preserve
    // all original formatting, column widths, merged headers, formulas, and extra worksheets.
    if (workbook && workbook.rawArrayBuffer && plan.sheet && plan.sheet.xmlPath) {
      const { entries, rawEntries } = await unzipEntries(workbook.rawArrayBuffer);
      if (entries[plan.sheet.xmlPath]) {
        const parser = new DOMParser();
        const wsXml = parser.parseFromString(await entries[plan.sheet.xmlPath](), 'application/xml');
        const ns = wsXml.documentElement.namespaceURI || 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
        const sheetData = wsXml.getElementsByTagName('sheetData')[0];

        if (sheetData) {
          const allRowEls = Array.from(sheetData.getElementsByTagName('row'));
          const findOrCreateRow = (excelRow) => {
            let rowEl = allRowEls.find(r => parseInt(r.getAttribute('r'), 10) === excelRow);
            if (!rowEl) {
              rowEl = wsXml.createElementNS(ns, 'row');
              rowEl.setAttribute('r', String(excelRow));
              const nextEl = allRowEls.find(r => parseInt(r.getAttribute('r'), 10) > excelRow) || null;
              sheetData.insertBefore(rowEl, nextEl);
              allRowEls.push(rowEl);
              allRowEls.sort((a, b) => parseInt(a.getAttribute('r'), 10) - parseInt(b.getAttribute('r'), 10));
            }
            return rowEl;
          };

          const headerRowEl = findOrCreateRow(plan.headerRow);
          const headerCells = Array.from(headerRowEl.getElementsByTagName('c'));
          const adjHeaderCell = headerCells[headerCells.length - 1];
          const headerStyle = adjHeaderCell ? adjHeaderCell.getAttribute('s') : null;
          if (plan.appendedPriceCol) {
            setXmlCellValue(wsXml, ns, headerRowEl, plan.priceColIdx, plan.headerRow, plan.priceColHeader, false, headerStyle);
          }

          plan.rows.forEach((rowVals, idx) => {
            const excelRow = plan.rowNumbers[idx];
            const rowEl = findOrCreateRow(excelRow);
            const priceVal = rowVals[plan.priceColIdx];
            setXmlCellValue(wsXml, ns, rowEl, plan.priceColIdx, excelRow, priceVal, typeof priceVal === 'number', null);
          });

          // Ensure appended column is visible in <cols> and <dimension>
          if (plan.appendedPriceCol) {
            const colsEl = wsXml.getElementsByTagName('cols')[0];
            if (colsEl) {
              const colNum = String(plan.priceColIdx + 1);
              const newCol = wsXml.createElementNS(ns, 'col');
              newCol.setAttribute('min', colNum);
              newCol.setAttribute('max', colNum);
              newCol.setAttribute('width', '18');
              newCol.setAttribute('customWidth', '1');
              colsEl.appendChild(newCol);
            }
            const dimEl = wsXml.getElementsByTagName('dimension')[0];
            if (dimEl) {
              const maxRow = Math.max(...plan.rowNumbers, plan.headerRow);
              const ref = dimEl.getAttribute('ref') || 'A1';
              const startPart = ref.split(':')[0] || 'A1';
              dimEl.setAttribute('ref', `${startPart}:${colIndexToLetters(plan.priceColIdx)}${maxRow}`);
            }
          }

          let xmlOut = new XMLSerializer().serializeToString(wsXml);
          if (!xmlOut.startsWith('<?xml')) {
            xmlOut = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xmlOut;
          }
          const xmlBytes = new TextEncoder().encode(xmlOut);
          const rebuilt = rawEntries.map(entry => {
            if (entry.name === plan.sheet.xmlPath) {
              return { name: entry.name, data: xmlBytes, method: 0, flags: 0 };
            }
            return entry;
          });
          const blob = buildZipBlob(rebuilt, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          return { blob, fileName, plan };
        }
      }
    }

    // Standalone .xlsx build (preserving metadata rows, imported columns, and single BNS Best Price column)
    const gridRows = [
      ...plan.metaRows,
      plan.headers,
      ...plan.rows
    ];
    const blob = buildStandaloneXlsxBlob(plan.sheetName, gridRows, plan.metaRows.length + 1);
    return { blob, fileName, plan };
  }

  async function readFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.csv')) {
      const text = await file.text();
      return [buildSheetObject('CSV_Sheet', parseCsv(text))];
    }
    if (name.endsWith('.xlsx')) {
      const buf = await file.arrayBuffer();
      const sheets = await parseXlsx(buf);
      sheets._rawArrayBuffer = buf;
      return sheets;
    }
    throw new Error('Legacy .xls binary format requires the Phase 2 Python backend. Please upload .xlsx or .csv in browser.');
  }

  return { readFile, suggestMappings, buildExportPlan, exportWorkbook };
})();
