"""Excel ingestion, dynamic column inspection, and native-format export service."""

from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

import openpyxl
import xlrd


HEADER_KEYWORDS = {
    "substitute", "code", "pip", "dmd", "nm", "product", "description", "drug",
    "qty", "quantity", "order", "unit", "pack", "price", "target", "line", "item",
}


def _clean_cell(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, float) and val.is_integer():
        return str(int(val))
    return str(val).strip()


def _detect_header_row(rows: list[list[str]]) -> int:
    """Return 1-based row index most likely to represent the BOQ table header."""
    best_idx = 1
    best_score = -1
    for idx, row in enumerate(rows[:15], start=1):
        non_empty = [c for c in row if c]
        if len(non_empty) < 2:
            continue
        score = len(non_empty)
        joined = " ".join(non_empty).lower()
        for kw in HEADER_KEYWORDS:
            if kw in joined:
                score += 2
        if score > best_score:
            best_score = score
            best_idx = idx
    return best_idx


def _read_workbook_sheets(file_path: Path) -> dict[str, list[list[str]]]:
    ext = file_path.suffix.lower()
    sheets: dict[str, list[list[str]]] = {}

    if ext == ".xlsx":
        wb = openpyxl.load_workbook(file_path, data_only=True, read_only=True)
        for name in wb.sheetnames:
            ws = wb[name]
            rows = [[_clean_cell(c) for c in row] for row in ws.iter_rows(values_only=True)]
            sheets[name] = rows
        wb.close()
    elif ext == ".xls":
        book = xlrd.open_workbook(str(file_path))
        for name in book.sheet_names():
            sheet = book.sheet_by_name(name)
            rows = []
            for r in range(sheet.nrows):
                rows.append([_clean_cell(sheet.cell_value(r, c)) for c in range(sheet.ncols)])
            sheets[name] = rows
    else:
        raise ValueError("Unsupported file extension. Only .xls and .xlsx are supported.")

    return sheets


def inspect_excel_file(file_path: Path, max_preview: int = 8) -> list[dict[str, Any]]:
    """Inspect all worksheets, detect headers, and return preview slices."""
    sheets_map = _read_workbook_sheets(file_path)
    results: list[dict[str, Any]] = []

    for name, rows in sheets_map.items():
        if not rows:
            results.append({
                "name": name, "rows": 0, "cols": 0, "header_row": 1, "headers": [], "preview_rows": []
            })
            continue

        header_row = _detect_header_row(rows)
        raw_headers = rows[header_row - 1] if header_row - 1 < len(rows) else []
        # Trim trailing empty header columns
        last_non_empty = 0
        for idx, h in enumerate(raw_headers):
            if h:
                last_non_empty = idx + 1
        headers = [raw_headers[i] or f"Column_{i + 1}" for i in range(last_non_empty)]
        data_rows = rows[header_row:]
        non_empty_data = [r[:last_non_empty] for r in data_rows if any(c for c in r[:last_non_empty])]

        results.append({
            "name": name,
            "rows": len(non_empty_data),
            "cols": len(headers),
            "header_row": header_row,
            "headers": headers,
            "preview_rows": non_empty_data[:max_preview],
        })

    return results


def suggest_column_mappings(headers: list[str]) -> dict[str, str]:
    """Auto-suggest internal TMS target keys for each customer Excel column header."""
    suggestions: dict[str, str] = {}
    for col in headers:
        low = col.lower().strip()
        if "substitute" in low or "dm+d" in low or "dmd id" in low or "snomed" in low:
            suggestions[col] = "substituteCode"
        elif low == "code" or "pip" in low or "mat. code" in low:
            suggestions[col] = "customerProductCode"
        elif "dmd nm" in low or "description" in low or "drug" in low or "product name" in low or "nomenclature" in low:
            suggestions[col] = "productName"
        elif "org bulk" in low or low in {"qty", "order qty", "qty required", "order quantity"}:
            suggestions[col] = "quantity"
        elif "bulk order qty" in low or "pharmacy" in low or "chemist" in low:
            suggestions[col] = "branchQty"
        elif "target price" in low or "target £" in low:
            suggestions[col] = "targetPrice"
        elif "pack" in low or "uom" in low or low == "unit":
            suggestions[col] = "packSize"
        elif "line" in low or "item #" in low or "sr" in low or "sl no" in low:
            suggestions[col] = "lineNo"
        elif "depot" in low or "note" in low or "remark" in low:
            suggestions[col] = "notes"
        else:
            suggestions[col] = ""
    return suggestions


def _to_decimal(val: str, default: Decimal = Decimal("0")) -> Decimal:
    if not val:
        return default
    cleaned = val.replace("£", "").replace(",", "").strip()
    try:
        return Decimal(cleaned)
    except InvalidOperation:
        return default


def extract_tender_lines(
    file_path: Path,
    sheet_name: str,
    header_row: int,
    column_mappings: dict[str, str],
) -> list[dict[str, Any]]:
    """Parse all rows from the selected worksheet using dynamic column mappings."""
    sheets_map = _read_workbook_sheets(file_path)
    if sheet_name not in sheets_map:
        raise ValueError(f"Worksheet '{sheet_name}' not found in workbook.")

    rows = sheets_map[sheet_name]
    headers = rows[header_row - 1]
    col_index = { (h or f"Column_{i+1}"): i for i, h in enumerate(headers) }

    # Invert mappings where 1 TMS key maps to 1 primary column (and branchQty collects multiple)
    primary_map: dict[str, int] = {}
    branch_cols: list[tuple[str, int]] = []
    for col_name, target_key in column_mappings.items():
        if not target_key or col_name not in col_index:
            continue
        if target_key == "branchQty":
            branch_cols.append((col_name, col_index[col_name]))
        elif target_key not in primary_map:
            primary_map[target_key] = col_index[col_name]

    extracted: list[dict[str, Any]] = []
    sr = 0
    for offset, row in enumerate(rows[header_row:], start=header_row + 1):
        def get_val(key: str) -> str:
            idx = primary_map.get(key)
            return row[idx].strip() if idx is not None and idx < len(row) else ""

        dmd_nm = get_val("productName")
        if not dmd_nm:
            continue

        sr += 1
        branch_qty = {col_name: _to_decimal(row[idx] if idx < len(row) else "") for col_name, idx in branch_cols}
        order_qty = _to_decimal(get_val("quantity"))
        target_raw = get_val("targetPrice")
        target_price = _to_decimal(target_raw) if target_raw else None

        raw_dict = {headers[i] or f"Col_{i+1}": (row[i] if i < len(row) else "") for i in range(len(headers))}

        extracted.append({
            "sr_no": sr,
            "excel_row_num": offset,
            "substitute_id": get_val("substituteCode") or None,
            "customer_pip_code": get_val("customerProductCode") or None,
            "customer_dmd_nm": dmd_nm,
            "branch_quantities_json": branch_qty or None,
            "order_qty": order_qty,
            "pack_size": get_val("packSize") or None,
            "target_price_gbp": target_price,
            "raw_row_json": raw_dict,
        })

    return extracted


def export_tender_preserving_format(
    source_file: Path,
    export_file: Path,
    sheet_name: str,
    header_row: int,
    lines_by_excel_row: dict[int, dict[str, Any]],
) -> Path:
    """Write BNS Code and Final Tender Price (£) back into a copy of the original workbook."""
    if source_file.suffix.lower() != ".xlsx":
        # Convert legacy .xls into .xlsx copy preserving sheet data for export
        sheets_map = _read_workbook_sheets(source_file)
        wb = openpyxl.Workbook()
        wb.remove(wb.active)
        for name, rows in sheets_map.items():
            ws = wb.create_sheet(title=name[:31])
            for r in rows:
                ws.append(r)
    else:
        wb = openpyxl.load_workbook(source_file)

    ws = wb[sheet_name]
    max_col = ws.max_column

    bns_code_col = max_col + 1
    bns_price_col = max_col + 2
    status_col = max_col + 3

    ws.cell(row=header_row, column=bns_code_col, value="BNS Code")
    ws.cell(row=header_row, column=bns_price_col, value="BNS Quoted Price (£)")
    ws.cell(row=header_row, column=status_col, value="Match Status")

    for excel_row, line in lines_by_excel_row.items():
        ws.cell(row=excel_row, column=bns_code_col, value=line.get("matched_bns_code") or "UNMATCHED")
        price_cell = ws.cell(row=excel_row, column=bns_price_col, value=float(line.get("final_tender_price_gbp") or 0))
        price_cell.number_format = "£#,##0.00"
        ws.cell(row=excel_row, column=status_col, value=line.get("matching_status") or "Unmatched")

    export_file.parent.mkdir(parents=True, exist_ok=True)
    wb.save(export_file)
    wb.close()
    return export_file
