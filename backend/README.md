# BNS Group TMS — Phase 2 Backend (FastAPI + openpyxl + MySQL 8.0)

This directory contains the Phase 2 relational database schema, seed data, Excel processing engine, tiered BNS product matching service, and FastAPI REST API.

> **Environment Note:** Python is not currently installed on `PATH` on this workstation, while **MySQL Server 8.0** (`mysql.exe`) is available. Follow the steps below to run the backend locally.

---

## 1. Load the MySQL 8.0 Database Schema & Seed Data

From PowerShell in `d:\Amit Porwal Projects\TMS\New TMS\dev`:

```powershell
mysql -u root -p < database\schema.sql
mysql -u root -p < database\seed.sql
```

This creates the `bns_tms` database with all 10 tables (`roles`, `users`, `customers`, `customer_excel_templates`, `bns_product_master`, `product_match_aliases`, `tenders`, `tender_line_items`, `price_modification_logs`, `export_logs`, `award_outcomes`) and BNS Group seed records.

---

## 2. Install Python & Backend Dependencies

1. Install **Python 3.11+** (ensure **"Add python.exe to PATH"** is checked during installation).
2. Create a virtual environment and install dependencies:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

3. Copy `.env.example` to `.env` and update your MySQL password:

```powershell
Copy-Item .env.example .env
```

Edit `DATABASE_URL` in `.env`:
```ini
DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/bns_tms?charset=utf8mb4
```

---

## 3. Initialize Demo Passwords & Run the FastAPI Server

```powershell
python init_passwords.py
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger API docs: `http://127.0.0.1:8000/docs`

---

## 4. Key Phase 2 Endpoints Implemented

| Domain | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/login` |
| **Customers & Templates** | `GET /api/customers`, `POST /api/customers`, `GET /api/customers/{id}` |
| **BNS Product Master** | `GET /api/products`, `POST /api/products`, `POST /api/products/import-excel` |
| **Tender Workflow** | `POST /api/tenders/upload` (mandatory `.xls`/`.xlsx`), `POST /api/tenders/{id}/mapping`, `GET /api/tenders/{id}/lines`, `PATCH /api/tenders/{id}/lines/{line_id}/match`, `PATCH /api/tenders/{id}/lines/{line_id}/price`, `POST /api/tenders/{id}/approve`, `POST /api/tenders/{id}/return`, `GET /api/tenders/{id}/export`, `POST /api/tenders/{id}/award-outcome` |
| **Reports** | `GET /api/reports/dashboard-summary`, `GET /api/reports/award-outcomes`, `GET /api/reports/price-modifications`, `GET /api/reports/export-history` |
