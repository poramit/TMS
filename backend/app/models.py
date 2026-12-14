"""SQLAlchemy 2.0 ORM models matching database/schema.sql."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    permissions_json: Mapped[list] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"), nullable=False)
    department: Mapped[str] = mapped_column(String(120), default="Tender & Pricing")
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    role: Mapped["Role"] = relationship()


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    customer_name: Mapped[str] = mapped_column(String(180), nullable=False)
    customer_category: Mapped[str] = mapped_column(Enum("A", "B", "C"), default="A", nullable=False)
    contact_person: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    templates: Mapped[list["CustomerExcelTemplate"]] = relationship(
        back_populates="customer", cascade="all, delete-orphan"
    )


class CustomerExcelTemplate(Base):
    __tablename__ = "customer_excel_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    template_name: Mapped[str] = mapped_column(String(160), nullable=False)
    sheet_name: Mapped[str] = mapped_column(String(120), nullable=False)
    header_row: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    column_mappings_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_used_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    customer: Mapped["Customer"] = relationship(back_populates="templates")


class BnsProductMaster(Base):
    __tablename__ = "bns_product_master"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bns_code: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    pip_code: Mapped[Optional[str]] = mapped_column(String(40), nullable=True, index=True)
    dmd_code: Mapped[Optional[str]] = mapped_column(String(40), nullable=True, index=True)
    dmd_nm: Mapped[str] = mapped_column(String(350), nullable=False)
    normalized_name: Mapped[str] = mapped_column(String(350), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    brand: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    pack_size: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    price_a_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    price_b_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    price_c_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    best_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    stock_qty: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    effective_month: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    status: Mapped[str] = mapped_column(Enum("Active", "Inactive"), default="Active", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class ProductMatchAlias(Base):
    __tablename__ = "product_match_aliases"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[Optional[int]] = mapped_column(ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    customer_pip_code: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    customer_dmd_code: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    normalized_customer_name: Mapped[str] = mapped_column(String(350), nullable=False)
    bns_product_id: Mapped[int] = mapped_column(ForeignKey("bns_product_master.id", ondelete="CASCADE"), nullable=False)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    bns_product: Mapped["BnsProductMaster"] = relationship()


class Tender(Base):
    __tablename__ = "tenders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tender_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    reference_no: Mapped[str] = mapped_column(String(100), nullable=False)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"), nullable=False)
    template_id: Mapped[Optional[int]] = mapped_column(ForeignKey("customer_excel_templates.id", ondelete="SET NULL"), nullable=True)
    assigned_to: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    team_stage: Mapped[str] = mapped_column(
        Enum("Sales Team", "Tender Team", "Tender Team (Rework)", "Completed", "Rework Needed", "Exported & Tracked"),
        default="Sales Team",
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        Enum("Pending Upload", "Mapping Required", "Matching in Progress", "Pending Review", "Approved", "Exported", "Returned"),
        default="Pending Upload",
        nullable=False,
    )
    original_filename: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    stored_file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    sheet_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    header_row: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    column_mappings_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    tender_date: Mapped[date] = mapped_column(Date, nullable=False)
    deadline: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    has_target_price: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    total_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    matched_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    unmatched_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_master_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    total_final_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    award_outcome: Mapped[str] = mapped_column(
        Enum("Not Submitted", "Pending Outcome", "Awarded", "Partially Awarded", "Lost"),
        default="Not Submitted",
        nullable=False,
    )
    approver_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    customer: Mapped["Customer"] = relationship()
    assignee: Mapped[Optional["User"]] = relationship()
    line_items: Mapped[list["TenderLineItem"]] = relationship(
        back_populates="tender", cascade="all, delete-orphan"
    )


class TenderLineItem(Base):
    __tablename__ = "tender_line_items"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    tender_id: Mapped[int] = mapped_column(ForeignKey("tenders.id", ondelete="CASCADE"), nullable=False)
    sr_no: Mapped[int] = mapped_column(Integer, nullable=False)
    excel_row_num: Mapped[int] = mapped_column(Integer, nullable=False)
    substitute_id: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    customer_pip_code: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    customer_dmd_nm: Mapped[str] = mapped_column(String(400), nullable=False)
    branch_quantities_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    order_qty: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    pack_size: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    target_price_gbp: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 4), nullable=True)
    matched_bns_product_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("bns_product_master.id", ondelete="SET NULL"), nullable=True
    )
    matched_bns_code: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    match_method: Mapped[str] = mapped_column(
        Enum("PIP_EXACT", "DMD_EXACT", "ALIAS", "FUZZY_NAME", "MANUAL", "UNMATCHED"),
        default="UNMATCHED",
        nullable=False,
    )
    confidence_score: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("0.00"), nullable=False)
    matching_status: Mapped[str] = mapped_column(
        Enum("Matched", "Unmatched", "Multiple Matches", "Manual Review"),
        default="Unmatched",
        nullable=False,
    )
    bns_best_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    final_tender_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0.0000"), nullable=False)
    award_status: Mapped[str] = mapped_column(Enum("Pending", "Awarded", "Lost"), default="Pending", nullable=False)
    manual_override: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    raw_row_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    tender: Mapped["Tender"] = relationship(back_populates="line_items")
    bns_product: Mapped[Optional["BnsProductMaster"]] = relationship()


class PriceModificationLog(Base):
    __tablename__ = "price_modification_logs"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    tender_id: Mapped[int] = mapped_column(ForeignKey("tenders.id", ondelete="CASCADE"), nullable=False)
    line_item_id: Mapped[int] = mapped_column(ForeignKey("tender_line_items.id", ondelete="CASCADE"), nullable=False)
    bns_code: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    bns_best_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    old_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    new_price_gbp: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    modified_by: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    modified_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class ExportLog(Base):
    __tablename__ = "export_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tender_id: Mapped[int] = mapped_column(ForeignKey("tenders.id", ondelete="CASCADE"), nullable=False)
    exported_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    exported_file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    format_preserved: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    tender_value_gbp: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    exported_by: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    exported_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class AwardOutcome(Base):
    __tablename__ = "award_outcomes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tender_id: Mapped[int] = mapped_column(ForeignKey("tenders.id", ondelete="CASCADE"), nullable=False)
    quoted_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    awarded_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    lost_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    awarded_value_gbp: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    recorded_by: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
