"""Pydantic v2 schemas for API requests and responses."""

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    role: str


class CustomerTemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    template_name: str
    sheet_name: str
    header_row: int
    column_mappings_json: dict[str, Any]
    is_default: bool
    last_used_at: Optional[datetime] = None


class CustomerCreate(BaseModel):
    customer_code: str = Field(..., max_length=40)
    customer_name: str = Field(..., max_length=180)
    customer_category: str = Field(default="A", pattern="^[ABC]$")
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_code: str
    customer_name: str
    customer_category: str
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    templates: list[CustomerTemplateOut] = []


class ProductCreate(BaseModel):
    bns_code: str
    pip_code: Optional[str] = None
    dmd_code: Optional[str] = None
    dmd_nm: str
    description: Optional[str] = None
    brand: Optional[str] = None
    category: Optional[str] = None
    pack_size: Optional[str] = None
    price_a_gbp: Decimal = Decimal("0.0000")
    price_b_gbp: Decimal = Decimal("0.0000")
    price_c_gbp: Decimal = Decimal("0.0000")
    best_price_gbp: Decimal = Decimal("0.0000")
    stock_qty: int = 0
    effective_month: Optional[str] = "2026-12"
    status: str = "Active"


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bns_code: str
    pip_code: Optional[str] = None
    dmd_code: Optional[str] = None
    dmd_nm: str
    description: Optional[str] = None
    brand: Optional[str] = None
    category: Optional[str] = None
    pack_size: Optional[str] = None
    price_a_gbp: Decimal
    price_b_gbp: Decimal
    price_c_gbp: Decimal
    best_price_gbp: Decimal
    stock_qty: int
    effective_month: Optional[str] = None
    status: str


class SheetInfo(BaseModel):
    name: str
    rows: int
    cols: int
    header_row: int
    headers: list[str]
    preview_rows: list[list[str]]


class TenderUploadResponse(BaseModel):
    tender_id: int
    tender_code: str
    original_filename: str
    file_size_bytes: int
    sheets: list[SheetInfo]
    suggested_mappings: dict[str, str]


class ColumnMappingSubmit(BaseModel):
    sheet_name: str
    header_row: int = 1
    column_mappings: dict[str, str]
    save_as_template: bool = False
    template_name: Optional[str] = None


class LineMatchUpdate(BaseModel):
    bns_product_id: int
    save_alias: bool = True


class LinePriceUpdate(BaseModel):
    final_tender_price_gbp: Decimal
    reason: Optional[str] = "Tender Team target price rework"


class TenderApprovalRequest(BaseModel):
    approver_notes: Optional[str] = None


class TenderAwardRequest(BaseModel):
    awarded_lines: int
    lost_lines: int
    awarded_value_gbp: Decimal
    notes: Optional[str] = None


class TenderLineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sr_no: int
    excel_row_num: int
    substitute_id: Optional[str] = None
    customer_pip_code: Optional[str] = None
    customer_dmd_nm: str
    order_qty: Decimal
    pack_size: Optional[str] = None
    target_price_gbp: Optional[Decimal] = None
    matched_bns_code: Optional[str] = None
    match_method: str
    confidence_score: Decimal
    matching_status: str
    bns_best_price_gbp: Decimal
    final_tender_price_gbp: Decimal
    award_status: str
    manual_override: bool


class TenderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tender_code: str
    reference_no: str
    customer_id: int
    team_stage: str
    status: str
    original_filename: Optional[str] = None
    sheet_name: Optional[str] = None
    header_row: int
    tender_date: date
    deadline: Optional[date] = None
    has_target_price: bool
    total_lines: int
    matched_lines: int
    unmatched_lines: int
    total_master_value: Decimal
    total_final_value: Decimal
    award_outcome: str
