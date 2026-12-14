"""CLI script to import New Microsoft Excel Worksheet.xlsx (2,622 SKUs) into MySQL bns_tms."""

from decimal import Decimal
from pathlib import Path
import sys

from app.database import SessionLocal
from app.models import BnsProductMaster
from app.services.excel_service import _read_workbook_sheets
from app.services.matching_service import normalize_product_name


def import_excel(path: Path) -> None:
    sheets = _read_workbook_sheets(path)
    rows = next(iter(sheets.values()), [])
    if len(rows) < 2:
        print("No data rows found.")
        return

    db = SessionLocal()
    count = 0
    try:
        for row in rows[1:]:
            if len(row) < 8 or not row[0].strip():
                continue
            code = row[0].strip()
            desc = row[1].strip()
            cat = row[2].strip()
            pa = Decimal(row[3] or "0")
            pb = Decimal(row[4] or "0")
            pc = Decimal(row[5] or "0")
            stock = int(float(row[6] or "0"))
            status = "Active" if row[7].strip().upper() == "Y" else "Inactive"

            existing = db.query(BnsProductMaster).filter(BnsProductMaster.bns_code == code).first()
            if existing:
                existing.pip_code = code
                existing.dmd_nm = desc
                existing.normalized_name = normalize_product_name(desc)
                existing.category = cat
                existing.price_a_gbp = pa
                existing.price_b_gbp = pb
                existing.price_c_gbp = pc
                existing.best_price_gbp = pa
                existing.stock_qty = stock
                existing.status = status
            else:
                db.add(BnsProductMaster(
                    bns_code=code,
                    pip_code=code,
                    dmd_nm=desc,
                    normalized_name=normalize_product_name(desc),
                    category=cat,
                    price_a_gbp=pa,
                    price_b_gbp=pb,
                    price_c_gbp=pc,
                    best_price_gbp=pa,
                    stock_qty=stock,
                    status=status,
                    effective_month="2026-12",
                ))
            count += 1
        db.commit()
        print(f"Imported/updated {count} BNS Product Master SKUs into MySQL.")
    finally:
        db.close()


if __name__ == "__main__":
    excel_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "New Microsoft Excel Worksheet.xlsx"
    import_excel(excel_path)
