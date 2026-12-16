-- ============================================================================
-- BNS Group — Tender Management System (TMS)
-- Phase 2: Initial MySQL 8.0 Seed Data (Roles, Users, Sample Master Items)
-- Customers intentionally left empty so users create them from scratch (A/B/C).
-- ============================================================================

USE bns_tms;

INSERT INTO roles (name, permissions_json) VALUES
  ('Admin', JSON_ARRAY('upload', 'map', 'match', 'edit_price', 'master_edit', 'approve', 'export', 'manage_users')),
  ('Sales Team', JSON_ARRAY('upload', 'map', 'match', 'award_track')),
  ('Tender Team', JSON_ARRAY('match', 'edit_price', 'master_edit', 'approve', 'export')),
  ('Commercial Approver', JSON_ARRAY('approve', 'export', 'view_reports'))
ON DUPLICATE KEY UPDATE permissions_json = VALUES(permissions_json);

-- Run backend/init_passwords.py to set valid bcrypt hashes for demo login
INSERT INTO users (full_name, email, password_hash, role_id, department, phone) VALUES
  ('Tushar Patel', 'tushar.patel@bnsgroup.co.uk', '$2b$12$placeholder', (SELECT id FROM roles WHERE name='Tender Team'), 'BNS Group • Tender & Pricing', '+44 20 7946 0812'),
  ('Hannah Reid', 'hannah.reid@bnsgroup.co.uk', '$2b$12$placeholder', (SELECT id FROM roles WHERE name='Sales Team'), 'BNS Group • Pharmacy Sales', '+44 20 7946 0845'),
  ('Daniel Hughes', 'daniel.hughes@bnsgroup.co.uk', '$2b$12$placeholder', (SELECT id FROM roles WHERE name='Commercial Approver'), 'BNS Group • Commercial', '+44 20 7946 0899')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- Sample rows from New Microsoft Excel Worksheet.xlsx (use backend/import_master_cli.py to load all 2,622 rows)
INSERT INTO bns_product_master (bns_code, pip_code, dmd_nm, normalized_name, category, price_a_gbp, price_b_gbp, price_c_gbp, best_price_gbp, stock_qty, effective_month, status) VALUES
  ('5866B', '5866B', 'Azilect 1mg Tablets 28', 'azilect 1mg tablets 28', 'Parallel Import', 69.5000, 16.3500, 16.3500, 69.5000, 21, '2026-12', 'Active'),
  ('4458', '4458', 'Vitamin BPC Capsules 1000', 'vitamin bpc capsules 1000', 'Generics', 16.8000, 16.7500, 16.7500, 16.8000, 21, '2026-12', 'Active'),
  ('0130', '0130', 'Amlodipine 5mg Tablets 28', 'amlodipine 5mg tablets 28', 'Generics', 0.8500, 0.0800, 0.0800, 0.8500, 209293, '2026-12', 'Active'),
  ('0786', '0786', 'Omeprazole 20mg Capsules 28', 'omeprazole 20mg capsules 28', 'Generics', 0.8000, 0.2700, 0.2700, 0.8000, 255602, '2026-12', 'Active'),
  ('4653', '4653', 'Metformin 500mg Tablets 28', 'metformin 500mg tablets 28', 'Generics', 0.5500, 0.1400, 0.1400, 0.5500, 130769, '2026-12', 'Active'),
  ('0579', '0579', 'Dapagliflozin Tablets 10mg 28', 'dapagliflozin tablets 10mg 28', 'Generics', 35.6600, 0.8000, 0.8000, 35.6600, 146562, '2026-12', 'Active'),
  ('0370', '0370', 'APIXABAN 5 MG FC TABLETS X56', 'apixaban 5 mg fc tablets x56', 'Generics', 11.5000, 0.9900, 0.9900, 11.5000, 93099, '2026-12', 'Active')
ON DUPLICATE KEY UPDATE
  price_a_gbp = VALUES(price_a_gbp),
  price_b_gbp = VALUES(price_b_gbp),
  price_c_gbp = VALUES(price_c_gbp),
  stock_qty = VALUES(stock_qty);
