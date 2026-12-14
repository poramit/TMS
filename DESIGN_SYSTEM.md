# BNS Group — Tender Management System (TMS) — Phase 1 UI/UX Design System

> **Scope:** Phase 1 UI/UX Design & Interactive Frontend Prototype only (BNS Group pharmaceutical tender mock data, zero backend/database/Excel-parsing logic).

---

## 1. Design Tokens & Color Palette

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Primary** | `--color-navy-800` | `#142D4E` | Sidebar shell, primary brand lockups, context strips, headings |
| **Secondary** | `--color-blue-600` | `#2563EB` | Primary CTAs, active nav highlights, mapping connectors |
| **App Background** | `--color-bg-app` | `#F5F7FA` | Main viewport canvas |
| **Surface / Card** | `--color-bg-card` | `#FFFFFF` | Cards, data tables, modals, top navigation |
| **Borders** | `--color-border` | `#E2E8F0` | Subtle 1px structural dividers |
| **Success** | `--color-success-600` / `-100` | `#16A34A` / `#DCFCE7` | Matched, Approved, Exported, Active states |
| **Warning** | `--color-warning-600` / `-100` | `#D97706` / `#FEF3C7` | Manual Review, Mapping Required, Price variance |
| **Error** | `--color-error-600` / `-100` | `#DC2626` / `#FEE2E2` | Unmatched products, Missing prices, Validation alerts |

---

## 2. Typography System

- **UI Font Stack:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Monospace Stack (SKUs, Tender IDs, Excel Sheet/Column Refs):** `'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace`
- **Tabular Numerals:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) applied across all quantities, Master Prices, Final Tender Prices, and confidence percentages.
- **Controlled Scale:** Page titles `20px` (`600`), card titles `15px` (`600`), body `14px`, table cells `13px`, captions/badges `11.5px–12px`.

---

## 3. Reusable Component Library (`styles/components.css`, `js/components.js`)

- **Application Shell:** Persistent `#142D4E` sidebar (`252px`, collapsible mobile drawer `< 960px`) + sticky `60px` topbar with Breadcrumb, Global Search (`/` shortcut), Notifications popover, Current Date, and User Profile menu.
- **6-Step Workflow Stepper:** `1. Upload Excel` → `2. Select Worksheet` → `3. Map Columns` → `4. Match Products` → `5. Review Tender` → `6. Export`.
- **KPI Summary Cards:** 4-, 5-, and 6-column responsive grids with attention highlighting for Unmatched Products.
- **Enterprise Data Tables:** Sortable headers, search/filter toolbars, pagination, unmatched row highlighting (`.row-unmatched`), inline price editing, loading skeleton state, and empty states.
- **Modals, Confirmation Dialogs & Toasts:** Product Master search picker, New/Edit Tender, Save Mapping Template, Excel Preview Export, Delete/Approve confirmation dialogs, and non-blocking toast notifications.

---

## 4. Screen Inventory (All 12 Screens)

1. **Login Page** (`#login`) — Corporate split-screen login with Remember Me, Forgot Password modal, and Sign In.
2. **Dashboard** (`#dashboard`) — 5 KPIs, Monthly Tender Statistics SVG chart, Tender Status Overview bars, Recent Tenders table, Recent Activities timeline, Quick Upload Tender CTA.
3. **Tender Management** (`#tenders`) — Full tender list with Search, Status/Customer/Date filters, UI State switcher (Data / Loading Skeleton / Empty), View/Edit/Delete/Process Tender actions.
4. **Upload Tender** (`#upload-tender`) — Step 1 Customer selection (searchable dropdown + Category A/B/C radio buttons + New Customer modal) followed by Step 2 mandatory drag-and-drop `.XLS`/`.XLSX`/`.CSV` upload, worksheet selector, spreadsheet preview grid, and Submit action.
5. **Dynamic Excel Column Mapping** (`#product-mapping`) — Context strip (Customer, File Name, Worksheet), two-panel mapping UI connecting Customer Excel Columns to Internal TMS Fields with Automatically Suggested / Manual Mapping indicators, Save Template, Preview Mapping, and Confirm Mapping.
6. **Product Matching** (`#product-matching`) — Status filter tabs (`Matched`, `Unmatched`, `Multiple Matches`, `Manual Review`), confidence bars, Search BNS Product Master picker modal, and Confirm Match action.
7. **Tender Processing Table** (`#tender-processing`) — Sortable, filterable, paginated table clearly distinguishing `BNS Best Price` from editable `Final Tender Price` with variance % badges and unmatched row highlighting.
8. **BNS Product Master** (`#product-master`) — Searchable SKU catalog (`BNS Code`, `PIP Code`) with Excel Upload Preview modal and Add/Edit/Remove SKU modals.
9. **Customer Management** (`#customers`) — Customer table paired with a detail panel displaying multiple saved Excel templates and column mappings per customer.
10. **Tender Review & Approval** (`#tender-review`) — 6 executive metrics, Product Review table, Price Summary, Approve Tender confirmation, Return for Correction modal, and Step 6 Native Excel Export preview modal.
11. **Reports** (`#reports`) — 6 tabbed report views (Tender-wise, Customer-wise, Product Matching, Unmatched Product, Price Modification History, Export History) + SVG chart.
12. **Settings** (`#settings`) — 5 sections: User Profile, User Management, Roles & Permissions matrix, Company Information, and Application Preferences.
