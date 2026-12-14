"""Reports & Dashboard Analytics router."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AwardOutcome, ExportLog, PriceModificationLog, Tender, TenderLineItem

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/dashboard-summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_tenders = db.query(Tender).count()
    pending_tenders = db.query(Tender).filter(Tender.status.in_(["Pending Upload", "Mapping Required"])).count()
    in_progress = db.query(Tender).filter(Tender.status.in_(["Matching in Progress", "Pending Review"])).count()
    completed = db.query(Tender).filter(Tender.status.in_(["Approved", "Exported"])).count()
    unmatched_products = db.query(TenderLineItem).filter(TenderLineItem.matching_status == "Unmatched").count()

    return {
        "total_tenders": total_tenders,
        "pending_tenders": pending_tenders,
        "in_progress": in_progress,
        "completed_tenders": completed,
        "unmatched_products": unmatched_products,
    }


@router.get("/award-outcomes")
def get_award_outcomes(db: Session = Depends(get_db)):
    return db.query(AwardOutcome).order_by(AwardOutcome.recorded_at.desc()).limit(100).all()


@router.get("/price-modifications")
def get_price_modifications(db: Session = Depends(get_db)):
    return db.query(PriceModificationLog).order_by(PriceModificationLog.modified_at.desc()).limit(100).all()


@router.get("/export-history")
def get_export_history(db: Session = Depends(get_db)):
    return db.query(ExportLog).order_by(ExportLog.exported_at.desc()).limit(100).all()
