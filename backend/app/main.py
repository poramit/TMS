"""FastAPI application entry point for BNS Group TMS Phase 2 Backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, customers, products, reports, tenders

app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0-alpha",
    description="Phase 2 Backend API for BNS Group Tender Management System (FastAPI + openpyxl + MySQL 8.0).",
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")] if settings.CORS_ORIGINS != "*" else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(customers.router)
app.include_router(products.router)
app.include_router(tenders.router)
app.include_router(reports.router)


@app.get("/api/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "phase": "Phase 2 Backend"}
