"""BNS Best Price Product Master CRUD & Excel Bulk Importer router."""

from decimal import Decimal
from pathlib import Path
import shutil
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import BnsProductMaster
from app.schemas import ProductCreate, ProductOut
from app.services.excel_service import _read_workbook_sheets
from app.services.matching_service import normalize_product_name

router = APIRouter(prefix="/api/products", tags=["BNS Product Master"])


@router.get("", response_model=list[ProductOut])
def list_products(
    q: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=100, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(BnsProductMaster)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            BnsProductMaster.bns_code.ilike(like)
            | BnsProductMaster.pip_code.ilike(like)
            | BnsProductMaster.dmd_code.ilike(like)
            | BnsProductMaster.dmd_nm.ilike(like)
            | BnsProductMaster.brand.ilike(like)
        )
    if category and category != "All":
        query = query.filter(BnsProductMaster.category == category)
    if status_filter and status_filter != "All":
        query = query.filter(BnsProductMaster.status == status_filter)
    return query.order_by(BnsProductMaster.bns_code.asc()).limit(limit).all()


@router.post("", response_model=ProductOut, status_code=201)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    if db.query(BnsProductMaster).filter(BnsProductMaster.bns_code == payload.bns_code).first():
        raise HTTPException(status_code=400, detail="BNS Code already exists.")
    prod = BnsProductMaster(
        **payload.model_dump(),
        normalized_name=normalize_product_name(payload.dmd_nm),
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    return prod


@router.post("/import-excel")
def import_bns_master_excel(
    file: UploadFile = File(...),
    effective_month: str = Query(default="2026-12"),
    db: Session = Depends(get_db),
):
    """Import or refresh monthly BNS Best Price Master Excel (.xls/.xlsx)."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in {".xls", ".xlsx"}:
        raise HTTPException(status_code=400, detail="Only .xls or .xlsx files are supported.")

    dest = Path(settings.UPLOAD_DIR) / f"bns_master_{effective_month}{ext}"
    with dest.open("wb") as buf:
        shutil.copyfileobj(file.file, buf)

    sheets = _read_workbook_sheets(dest)
    first_sheet = next(iter(sheets.values()), [])
    if len(first_sheet) < 2:
        raise HTTPException(status_code=400, detail="Master Excel sheet is empty.")

    headers = [h.lower().strip() for h in first_sheet[0]]
    def col_idx(candidates: list[str], exact: bool = False) -> Optional[int]:
        for idx, h in enumerate(headers):
            if exact:
                if h in candidates:
                    return idx
            elif any(c in h for c in candidates):
                return idx
        return None

    idx_code = col_idx(["code", "bns_code", "bns"], exact=True) or col_idx(["bns", "code"])
    idx_pip = col_idx(["pip", "pip_code"])
    idx_dmd = col_idx(["dmd_code", "substitute", "snomed"])
    idx_desc = col_idx(["description", "dmd_nm", "product", "name"])
    idx_cat = col_idx(["category"])
    idx_a = col_idx(["a", "group a", "price_a"], exact=True) or col_idx(["group a", "price_a"])
    idx_b = col_idx(["b", "group b", "price_b"], exact=True) or col_idx(["group b", "price_b"])
    idx_c = col_idx(["c", "group c", "price_c"], exact=True) or col_idx(["group c", "price_c"])
    idx_stock = col_idx(["stock", "stock_qty"])
    idx_status = col_idx(["statues", "status", "active"])

    if idx_code is None or idx_desc is None:
        raise HTTPException(
            status_code=400,
            detail="Master Excel must contain Code and DESCRIPTION columns.",
        )

    def parse_dec(row: list[str], idx: Optional[int]) -> Decimal:
        if idx is None or idx >= len(row):
            return Decimal("0")
        raw = row[idx].replace("£", "").replace(",", "").strip()
        try:
            return Decimal(raw or "0")
        except Exception:
            return Decimal("0")

    upserted = 0
    for row in first_sheet[1:]:
        bns_code = row[idx_code].strip() if idx_code < len(row) else ""
        desc = row[idx_desc].strip() if idx_desc < len(row) else ""
        if not bns_code or not desc:
            continue

        p_a = parse_dec(row, idx_a)
        p_b = parse_dec(row, idx_b)
        p_c = parse_dec(row, idx_c)
        stock = int(parse_dec(row, idx_stock))
        cat_val = row[idx_cat].strip() if idx_cat is not None and idx_cat < len(row) else None
        raw_status = row[idx_status].strip().upper() if idx_status is not None and idx_status < len(row) else "Y"
        status_val = "Active" if raw_status in {"Y", "YES", "ACTIVE", "1", "TRUE"} else "Inactive"

        pip = row[idx_pip].strip() if idx_pip is not None and idx_pip < len(row) else bns_code
        dmd = row[idx_dmd].strip() if idx_dmd is not None and idx_dmd < len(row) else None

        existing = db.query(BnsProductMaster).filter(BnsProductMaster.bns_code == bns_code).first()
        if existing:
            existing.pip_code = pip or existing.pip_code
            existing.dmd_code = dmd or existing.dmd_code
            existing.dmd_nm = desc
            existing.normalized_name = normalize_product_name(desc)
            existing.category = cat_val or existing.category
            existing.price_a_gbp = p_a
            existing.price_b_gbp = p_b
            existing.price_c_gbp = p_c
            existing.best_price_gbp = p_a
            existing.stock_qty = stock
            existing.status = status_val
            existing.effective_month = effective_month
        else:
            db.add(BnsProductMaster(
                bns_code=bns_code,
                pip_code=pip or bns_code,
                dmd_code=dmd or None,
                dmd_nm=desc,
                normalized_name=normalize_product_name(desc),
                category=cat_val,
                price_a_gbp=p_a,
                price_b_gbp=p_b,
                price_c_gbp=p_c,
                best_price_gbp=p_a,
                stock_qty=stock,
                status=status_val,
                effective_month=effective_month,
            ))
        upserted += 1

    db.commit()
    return {"status": "imported", "records_processed": upserted, "effective_month": effective_month}
