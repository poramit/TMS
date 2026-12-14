"""Tiered BNS Group Product Matching Engine.

Solves the key drawbacks identified in BNS Group's As-Is process:
1. Many customers omit PIP codes (blank Col B) -> falls back cleanly to dm+d ID, aliases, and fuzzy Dmd Nm matching.
2. Customer descriptions vary -> normalizes strength/pack/punctuation before RapidFuzz token scoring.
"""

import re
from decimal import Decimal
from typing import Optional

from rapidfuzz import fuzz, process
from sqlalchemy.orm import Session

from app.config import settings
from app.models import BnsProductMaster, Customer, ProductMatchAlias, TenderLineItem


def _price_for_category(product: BnsProductMaster, category: str) -> Decimal:
    if category == "B":
        return product.price_b_gbp or product.best_price_gbp
    if category == "C":
        return product.price_c_gbp or product.best_price_gbp
    return product.price_a_gbp or product.best_price_gbp


def normalize_product_name(name: str) -> str:
    """Normalize UK medicine descriptions for reliable comparison."""
    text = name.lower().strip()
    text = re.sub(r"[^a-z0-9./%\s-]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def match_tender_lines(db: Session, customer_id: int, lines: list[TenderLineItem]) -> dict[str, int]:
    """Run tiered matching across all tender line items and apply Customer Category A/B/C pricing."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    cust_cat = customer.customer_category if customer else "A"
    active_products = db.query(BnsProductMaster).filter(BnsProductMaster.status == "Active").all()

    by_pip: dict[str, list[BnsProductMaster]] = {}
    by_dmd: dict[str, list[BnsProductMaster]] = {}
    by_norm_name: dict[str, BnsProductMaster] = {}
    norm_choices: list[str] = []

    for prod in active_products:
        if prod.pip_code:
            by_pip.setdefault(prod.pip_code.strip().upper(), []).append(prod)
        if prod.dmd_code:
            by_dmd.setdefault(prod.dmd_code.strip(), []).append(prod)
        by_norm_name[prod.normalized_name] = prod
        norm_choices.append(prod.normalized_name)

    aliases = db.query(ProductMatchAlias).filter(
        (ProductMatchAlias.customer_id == customer_id) | (ProductMatchAlias.customer_id.is_(None))
    ).all()
    alias_by_name = {a.normalized_customer_name: a.bns_product for a in aliases if a.bns_product}

    stats = {"matched": 0, "multiple": 0, "manual_review": 0, "unmatched": 0}

    for item in lines:
        if item.manual_override and item.matched_bns_product_id:
            stats["matched"] += 1
            continue

        pip_key = (item.customer_pip_code or "").strip().upper()
        dmd_key = (item.substitute_id or "").strip()
        norm_cust = normalize_product_name(item.customer_dmd_nm)

        matched_prod: Optional[BnsProductMaster] = None
        method = "UNMATCHED"
        confidence = Decimal("0.00")
        status = "Unmatched"

        # Tier 1: Exact PIP Code match
        if pip_key and pip_key in by_pip:
            candidates = by_pip[pip_key]
            matched_prod = candidates[0]
            method = "PIP_EXACT"
            confidence = Decimal("99.00") if len(candidates) == 1 else Decimal("82.00")
            status = "Matched" if len(candidates) == 1 else "Multiple Matches"

        # Tier 2: Learned Alias match
        elif norm_cust in alias_by_name:
            matched_prod = alias_by_name[norm_cust]
            method = "ALIAS"
            confidence = Decimal("96.00")
            status = "Matched"

        # Tier 3: Exact NHS dm+d / Substitute ID match (crucial when PIP Code is blank)
        elif dmd_key and dmd_key in by_dmd:
            candidates = by_dmd[dmd_key]
            matched_prod = candidates[0]
            method = "DMD_EXACT"
            confidence = Decimal("95.00") if len(candidates) == 1 else Decimal("80.00")
            status = "Matched" if len(candidates) == 1 else "Multiple Matches"

        # Tier 4: Fuzzy Dmd Nm token matching (fallback when neither PIP nor dm+d matches)
        elif norm_choices:
            best = process.extractOne(norm_cust, norm_choices, scorer=fuzz.token_sort_ratio)
            if best:
                best_name, score, _ = best
                if score >= settings.FUZZY_MATCH_AUTO_THRESHOLD:
                    matched_prod = by_norm_name[best_name]
                    method = "FUZZY_NAME"
                    confidence = Decimal(f"{score:.2f}")
                    status = "Matched"
                elif score >= settings.FUZZY_MATCH_REVIEW_THRESHOLD:
                    matched_prod = by_norm_name[best_name]
                    method = "FUZZY_NAME"
                    confidence = Decimal(f"{score:.2f}")
                    status = "Manual Review"

        if matched_prod:
            cat_price = _price_for_category(matched_prod, cust_cat)
            item.matched_bns_product_id = matched_prod.id
            item.matched_bns_code = matched_prod.bns_code
            item.bns_best_price_gbp = cat_price
            if not item.final_tender_price_gbp or item.final_tender_price_gbp == Decimal("0"):
                item.final_tender_price_gbp = cat_price
        else:
            item.matched_bns_product_id = None
            item.matched_bns_code = None
            item.bns_best_price_gbp = Decimal("0.0000")

        item.match_method = method
        item.confidence_score = confidence
        item.matching_status = status

        if status == "Matched":
            stats["matched"] += 1
        elif status == "Multiple Matches":
            stats["multiple"] += 1
        elif status == "Manual Review":
            stats["manual_review"] += 1
        else:
            stats["unmatched"] += 1

    return stats
