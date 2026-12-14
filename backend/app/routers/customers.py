"""Customer Management & Multi-Format Saved Excel Templates router."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Customer
from app.schemas import CustomerCreate, CustomerOut

router = APIRouter(prefix="/api/customers", tags=["Customers"])


@router.get("", response_model=list[CustomerOut])
def list_customers(q: Optional[str] = Query(default=None), db: Session = Depends(get_db)):
    query = db.query(Customer).filter(Customer.is_active.is_(True))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            Customer.customer_name.ilike(like)
            | Customer.customer_code.ilike(like)
            | Customer.contact_person.ilike(like)
        )
    return query.order_by(Customer.customer_name.asc()).all()


@router.post("", response_model=CustomerOut, status_code=201)
def create_customer(payload: CustomerCreate, db: Session = Depends(get_db)):
    existing = db.query(Customer).filter(Customer.customer_code == payload.customer_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Customer code already exists.")
    cust = Customer(**payload.model_dump())
    db.add(cust)
    db.commit()
    db.refresh(cust)
    return cust


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found.")
    return cust
