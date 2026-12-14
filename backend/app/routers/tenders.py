"""Tender Workflow router: Upload -> Dynamic Mapping -> Matching -> Processing -> Approval -> Export -> Award Tracking."""

from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
import shutil
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    AwardOutcome,
    BnsProductMaster,
    Customer,
    CustomerExcelTemplate,
    ExportLog,
    PriceModificationLog,
    ProductMatchAlias,
    Tender,
    TenderLineItem,
)
from app.schemas import (
    ColumnMappingSubmit,
    LineMatchUpdate,
    LinePriceUpdate,
    TenderApprovalRequest,
    TenderAwardRequest,
    TenderLineOut,
    TenderOut,
    TenderUploadResponse,
)
from app.services.excel_service import (
    export_tender_preserving_format,
    extract_tender_lines,
    inspect_excel_file,
    suggest_column_mappings,
)
from app.services.matching_service import match_tender_lines, normalize_product_name

router = APIRouter(prefix="/api/tenders", tags=["Tenders & Processing"])


def _recalculate_tender_totals(db: Session, tender: Tender) -> None:
    lines = db.query(TenderLineItem).filter(TenderLineItem.tender_id == tender.id).all()
    tender.total_lines = len(lines)
    tender.matched_lines = sum(1 for l in lines if l.matching_status == "Matched")
    tender.unmatched_lines = sum(1 for l in lines if l.matching_status == "Unmatched")
    tender.has_target_price = any(l.target_price_gbp is not None for l in lines)
    tender.total_master_value = sum(
        ((l.order_qty or Decimal("0")) * (l.bns_best_price_gbp or Decimal("0")) for l in lines),
        Decimal("0.00"),
    )
    tender.total_final_value = sum(
        ((l.order_qty or Decimal("0")) * (l.final_tender_price_gbp or Decimal("0")) for l in lines),
        Decimal("0.00"),
    )


@router.get("", response_model=list[TenderOut])
def list_tenders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    customer_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Tender)
    if status_filter and status_filter != "All":
        query = query.filter(Tender.status == status_filter)
    if customer_id:
        query = query.filter(Tender.customer_id == customer_id)
    return query.order_by(Tender.created_at.desc()).all()


@router.post("/upload", response_model=TenderUploadResponse)
def upload_tender_excel(
    customer_id: int = Form(...),
    reference_no: str = Form(...),
    deadline: Optional[date] = Form(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Step 1 & 2: Customer selected first, then mandatory .xls/.xlsx workbook uploaded."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Selected customer not found.")

    ext = Path(file.filename or "").suffix.lower()
    if ext not in {".xls", ".xlsx"}:
        raise HTTPException(status_code=400, detail="Mandatory Excel upload must be .xls or .xlsx.")

    count = db.query(Tender).count() + 1
    tender_code = f"TND-2026-{412 + count:04d}"
    dest = Path(settings.UPLOAD_DIR) / f"{tender_code}_{Path(file.filename).name}"
    with dest.open("wb") as buf:
        shutil.copyfileobj(file.file, buf)

    sheets = inspect_excel_file(dest)
    first_sheet = sheets[0] if sheets else None

    # Check if customer has a default saved template matching the first sheet
    saved_tpl = (
        db.query(CustomerExcelTemplate)
        .filter(CustomerExcelTemplate.customer_id == customer_id, CustomerExcelTemplate.is_default.is_(True))
        .first()
    )
    if saved_tpl and first_sheet and saved_tpl.sheet_name == first_sheet["name"]:
        suggested = saved_tpl.column_mappings_json
    else:
        suggested = suggest_column_mappings(first_sheet["headers"] if first_sheet else [])

    tender = Tender(
        tender_code=tender_code,
        reference_no=reference_no,
        customer_id=customer_id,
        template_id=saved_tpl.id if saved_tpl else None,
        team_stage="Sales Team",
        status="Mapping Required",
        original_filename=file.filename,
        stored_file_path=str(dest),
        file_size_bytes=dest.stat().st_size,
        sheet_name=first_sheet["name"] if first_sheet else None,
        header_row=first_sheet["header_row"] if first_sheet else 1,
        column_mappings_json=suggested,
        tender_date=date.today(),
        deadline=deadline,
    )
    db.add(tender)
    db.commit()
    db.refresh(tender)

    return TenderUploadResponse(
        tender_id=tender.id,
        tender_code=tender.tender_code,
        original_filename=file.filename,
        file_size_bytes=tender.file_size_bytes or 0,
        sheets=sheets,
        suggested_mappings=suggested,
    )


@router.post("/{tender_id}/mapping")
def confirm_column_mapping_and_match(
    tender_id: int,
    payload: ColumnMappingSubmit,
    db: Session = Depends(get_db),
):
    """Step 3 & 4: Persist dynamic column mappings, extract all rows, and run BNS Product Matching."""
    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    if not tender or not tender.stored_file_path:
        raise HTTPException(status_code=404, detail="Tender or uploaded Excel file not found.")

    tender.sheet_name = payload.sheet_name
    tender.header_row = payload.header_row
    tender.column_mappings_json = payload.column_mappings

    if payload.save_as_template and payload.template_name:
        tpl = CustomerExcelTemplate(
            customer_id=tender.customer_id,
            template_name=payload.template_name,
            sheet_name=payload.sheet_name,
            header_row=payload.header_row,
            column_mappings_json=payload.column_mappings,
            is_default=True,
            last_used_at=datetime.now(timezone.utc),
        )
        db.add(tpl)
        db.flush()
        tender.template_id = tpl.id

    # Re-extract rows cleanly
    db.query(TenderLineItem).filter(TenderLineItem.tender_id == tender.id).delete()
    parsed = extract_tender_lines(
        Path(tender.stored_file_path),
        payload.sheet_name,
        payload.header_row,
        payload.column_mappings,
    )

    line_models: list[TenderLineItem] = []
    for row in parsed:
        model = TenderLineItem(tender_id=tender.id, **row)
        db.add(model)
        line_models.append(model)
    db.flush()

    match_stats = match_tender_lines(db, tender.customer_id, line_models)
    tender.status = "Matching in Progress"
    tender.team_stage = "Tender Team (Rework)" if any(l.target_price_gbp for l in line_models) else "Tender Team"
    _recalculate_tender_totals(db, tender)
    db.commit()

    return {"tender_id": tender.id, "extracted_lines": len(line_models), "matching_summary": match_stats}


@router.get("/{tender_id}/lines", response_model=list[TenderLineOut])
def get_tender_lines(
    tender_id: int,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    query = db.query(TenderLineItem).filter(TenderLineItem.tender_id == tender_id)
    if status_filter and status_filter != "All":
        query = query.filter(TenderLineItem.matching_status == status_filter)
    return query.order_by(TenderLineItem.sr_no.asc()).all()


@router.patch("/{tender_id}/lines/{line_id}/match", response_model=TenderLineOut)
def manual_match_line(
    tender_id: int,
    line_id: int,
    payload: LineMatchUpdate,
    db: Session = Depends(get_db),
):
    line = db.query(TenderLineItem).filter(
        TenderLineItem.id == line_id, TenderLineItem.tender_id == tender_id
    ).first()
    product = db.query(BnsProductMaster).filter(BnsProductMaster.id == payload.bns_product_id).first()
    if not line or not product:
        raise HTTPException(status_code=404, detail="Tender line or BNS product not found.")

    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    customer = db.query(Customer).filter(Customer.id == tender.customer_id).first() if tender else None
    cust_cat = customer.customer_category if customer else "A"
    tier_price = (
        product.price_b_gbp if cust_cat == "B"
        else product.price_c_gbp if cust_cat == "C"
        else product.price_a_gbp
    ) or product.best_price_gbp

    line.matched_bns_product_id = product.id
    line.matched_bns_code = product.bns_code
    line.bns_best_price_gbp = tier_price
    line.final_tender_price_gbp = tier_price
    line.match_method = "MANUAL"
    line.confidence_score = Decimal("100.00")
    line.matching_status = "Matched"
    line.manual_override = True

    if payload.save_alias and tender:
        db.add(ProductMatchAlias(
            customer_id=tender.customer_id,
            customer_pip_code=line.customer_pip_code,
            customer_dmd_code=line.substitute_id,
            normalized_customer_name=normalize_product_name(line.customer_dmd_nm),
            bns_product_id=product.id,
        ))

    db.flush()
    if tender:
        _recalculate_tender_totals(db, tender)
    db.commit()
    db.refresh(line)
    return line


@router.patch("/{tender_id}/lines/{line_id}/price", response_model=TenderLineOut)
def update_line_final_price(
    tender_id: int,
    line_id: int,
    payload: LinePriceUpdate,
    db: Session = Depends(get_db),
):
    line = db.query(TenderLineItem).filter(
        TenderLineItem.id == line_id, TenderLineItem.tender_id == tender_id
    ).first()
    if not line:
        raise HTTPException(status_code=404, detail="Tender line not found.")

    old_price = line.final_tender_price_gbp
    line.final_tender_price_gbp = payload.final_tender_price_gbp

    db.add(PriceModificationLog(
        tender_id=tender_id,
        line_item_id=line.id,
        bns_code=line.matched_bns_code,
        bns_best_price_gbp=line.bns_best_price_gbp,
        old_price_gbp=old_price,
        new_price_gbp=payload.final_tender_price_gbp,
        reason=payload.reason,
    ))

    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    db.flush()
    if tender:
        _recalculate_tender_totals(db, tender)
    db.commit()
    db.refresh(line)
    return line


@router.post("/{tender_id}/approve", response_model=TenderOut)
def approve_tender(tender_id: int, payload: TenderApprovalRequest, db: Session = Depends(get_db)):
    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found.")
    tender.status = "Approved"
    tender.team_stage = "Completed"
    tender.approver_notes = payload.approver_notes
    _recalculate_tender_totals(db, tender)
    db.commit()
    db.refresh(tender)
    return tender


@router.post("/{tender_id}/return", response_model=TenderOut)
def return_tender(tender_id: int, payload: TenderApprovalRequest, db: Session = Depends(get_db)):
    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found.")
    tender.status = "Returned"
    tender.team_stage = "Rework Needed"
    tender.approver_notes = payload.approver_notes
    db.commit()
    db.refresh(tender)
    return tender


@router.get("/{tender_id}/export")
def export_tender_excel(tender_id: int, db: Session = Depends(get_db)):
    """Step 6: Export completed tender back in the customer's original Excel format."""
    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    if not tender or not tender.stored_file_path or not tender.sheet_name:
        raise HTTPException(status_code=404, detail="Tender workbook not found for export.")

    lines = db.query(TenderLineItem).filter(TenderLineItem.tender_id == tender.id).all()
    lines_by_row = {
        l.excel_row_num: {
            "matched_bns_code": l.matched_bns_code,
            "final_tender_price_gbp": l.final_tender_price_gbp,
            "matching_status": l.matching_status,
        }
        for l in lines
    }

    stem = Path(tender.original_filename or tender.tender_code).stem
    export_name = f"{stem}_BNS_QUOTED.xlsx"
    export_path = Path(settings.EXPORT_DIR) / f"{tender.tender_code}_{export_name}"

    export_tender_preserving_format(
        Path(tender.stored_file_path),
        export_path,
        tender.sheet_name,
        tender.header_row,
        lines_by_row,
    )

    tender.status = "Exported"
    tender.team_stage = "Exported & Tracked"
    if tender.award_outcome == "Not Submitted":
        tender.award_outcome = "Pending Outcome"

    db.add(ExportLog(
        tender_id=tender.id,
        exported_filename=export_name,
        exported_file_path=str(export_path),
        format_preserved=True,
        tender_value_gbp=tender.total_final_value,
    ))
    db.commit()

    return FileResponse(
        path=str(export_path),
        filename=export_name,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


@router.post("/{tender_id}/award-outcome")
def record_award_outcome(tender_id: int, payload: TenderAwardRequest, db: Session = Depends(get_db)):
    """Post-submission tracking: Record Awarded vs. Lost lines & value."""
    tender = db.query(Tender).filter(Tender.id == tender_id).first()
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found.")

    if payload.awarded_lines == 0:
        tender.award_outcome = "Lost"
    elif payload.lost_lines == 0:
        tender.award_outcome = "Awarded"
    else:
        tender.award_outcome = "Partially Awarded"

    outcome = AwardOutcome(
        tender_id=tender.id,
        quoted_lines=tender.total_lines,
        awarded_lines=payload.awarded_lines,
        lost_lines=payload.lost_lines,
        awarded_value_gbp=payload.awarded_value_gbp,
        notes=payload.notes,
    )
    db.add(outcome)
    db.commit()
    return {"tender_id": tender.id, "award_outcome": tender.award_outcome}
