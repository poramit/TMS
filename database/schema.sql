-- ============================================================================
-- BNS Group — Tender Management System (TMS)
-- Phase 2: MySQL 8.0 Relational Database Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS bns_tms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bns_tms;

-- ----------------------------------------------------------------------------
-- 1. Roles & Users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  permissions_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL,
  department VARCHAR(120) DEFAULT 'Tender & Pricing',
  phone VARCHAR(40) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. Customers & Saved Multi-Format Excel Templates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_code VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(180) NOT NULL,
  customer_category ENUM('A', 'B', 'C') NOT NULL DEFAULT 'A',
  contact_person VARCHAR(120) NULL,
  email VARCHAR(160) NULL,
  phone VARCHAR(40) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_customers_name (customer_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customer_excel_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  template_name VARCHAR(160) NOT NULL,
  sheet_name VARCHAR(120) NOT NULL,
  header_row INT NOT NULL DEFAULT 1,
  column_mappings_json JSON NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  last_used_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tpl_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_tpl_customer (customer_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. BNS Best Price Master & Learned Match Aliases
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bns_product_master (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bns_code VARCHAR(60) NOT NULL UNIQUE,
  pip_code VARCHAR(40) NULL,
  dmd_code VARCHAR(40) NULL,
  dmd_nm VARCHAR(350) NOT NULL,
  normalized_name VARCHAR(350) NOT NULL,
  description VARCHAR(500) NULL,
  brand VARCHAR(120) NULL,
  category VARCHAR(100) NULL,
  pack_size VARCHAR(60) NULL,
  price_a_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  price_b_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  price_c_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  best_price_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  stock_qty INT NOT NULL DEFAULT 0,
  effective_month VARCHAR(20) NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bns_pip (pip_code),
  INDEX idx_bns_dmd (dmd_code),
  INDEX idx_bns_status (status),
  FULLTEXT INDEX ft_bns_dmd_nm (dmd_nm, normalized_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_match_aliases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NULL,
  customer_pip_code VARCHAR(40) NULL,
  customer_dmd_code VARCHAR(40) NULL,
  normalized_customer_name VARCHAR(350) NOT NULL,
  bns_product_id INT NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_alias_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_alias_product FOREIGN KEY (bns_product_id) REFERENCES bns_product_master(id) ON DELETE CASCADE,
  INDEX idx_alias_pip (customer_pip_code),
  INDEX idx_alias_dmd (customer_dmd_code),
  INDEX idx_alias_name (normalized_customer_name(191))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. Tenders & Line Items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tender_code VARCHAR(40) NOT NULL UNIQUE,
  reference_no VARCHAR(100) NOT NULL,
  customer_id INT NOT NULL,
  template_id INT NULL,
  assigned_to INT NULL,
  team_stage ENUM('Sales Team', 'Tender Team', 'Tender Team (Rework)', 'Completed', 'Rework Needed', 'Exported & Tracked') NOT NULL DEFAULT 'Sales Team',
  status ENUM('Pending Upload', 'Mapping Required', 'Matching in Progress', 'Pending Review', 'Approved', 'Exported', 'Returned') NOT NULL DEFAULT 'Pending Upload',
  original_filename VARCHAR(255) NULL,
  stored_file_path VARCHAR(500) NULL,
  file_size_bytes BIGINT NULL,
  sheet_name VARCHAR(120) NULL,
  header_row INT NOT NULL DEFAULT 1,
  column_mappings_json JSON NULL,
  tender_date DATE NOT NULL,
  deadline DATE NULL,
  has_target_price TINYINT(1) NOT NULL DEFAULT 0,
  total_lines INT NOT NULL DEFAULT 0,
  matched_lines INT NOT NULL DEFAULT 0,
  unmatched_lines INT NOT NULL DEFAULT 0,
  total_master_value DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_final_value DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  award_outcome ENUM('Not Submitted', 'Pending Outcome', 'Awarded', 'Partially Awarded', 'Lost') NOT NULL DEFAULT 'Not Submitted',
  approver_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tenders_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_tenders_template FOREIGN KEY (template_id) REFERENCES customer_excel_templates(id) ON DELETE SET NULL,
  CONSTRAINT fk_tenders_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_tenders_status (status),
  INDEX idx_tenders_customer (customer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tender_line_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tender_id INT NOT NULL,
  sr_no INT NOT NULL,
  excel_row_num INT NOT NULL,
  substitute_id VARCHAR(60) NULL,
  customer_pip_code VARCHAR(60) NULL,
  customer_dmd_nm VARCHAR(400) NOT NULL,
  branch_quantities_json JSON NULL,
  order_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  pack_size VARCHAR(60) NULL,
  target_price_gbp DECIMAL(12, 4) NULL,
  matched_bns_product_id INT NULL,
  matched_bns_code VARCHAR(60) NULL,
  match_method ENUM('PIP_EXACT', 'DMD_EXACT', 'ALIAS', 'FUZZY_NAME', 'MANUAL', 'UNMATCHED') NOT NULL DEFAULT 'UNMATCHED',
  confidence_score DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  matching_status ENUM('Matched', 'Unmatched', 'Multiple Matches', 'Manual Review') NOT NULL DEFAULT 'Unmatched',
  bns_best_price_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  final_tender_price_gbp DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  award_status ENUM('Pending', 'Awarded', 'Lost') NOT NULL DEFAULT 'Pending',
  manual_override TINYINT(1) NOT NULL DEFAULT 0,
  raw_row_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lines_tender FOREIGN KEY (tender_id) REFERENCES tenders(id) ON DELETE CASCADE,
  CONSTRAINT fk_lines_product FOREIGN KEY (matched_bns_product_id) REFERENCES bns_product_master(id) ON DELETE SET NULL,
  INDEX idx_lines_tender (tender_id),
  INDEX idx_lines_status (matching_status)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. Audit Logs, Export History & Post-Submission Award Tracking
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS price_modification_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tender_id INT NOT NULL,
  line_item_id BIGINT NOT NULL,
  bns_code VARCHAR(60) NULL,
  bns_best_price_gbp DECIMAL(12, 4) NOT NULL,
  old_price_gbp DECIMAL(12, 4) NOT NULL,
  new_price_gbp DECIMAL(12, 4) NOT NULL,
  reason VARCHAR(255) NULL,
  modified_by INT NULL,
  modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pml_tender FOREIGN KEY (tender_id) REFERENCES tenders(id) ON DELETE CASCADE,
  CONSTRAINT fk_pml_line FOREIGN KEY (line_item_id) REFERENCES tender_line_items(id) ON DELETE CASCADE,
  CONSTRAINT fk_pml_user FOREIGN KEY (modified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS export_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tender_id INT NOT NULL,
  exported_filename VARCHAR(255) NOT NULL,
  exported_file_path VARCHAR(500) NOT NULL,
  format_preserved TINYINT(1) NOT NULL DEFAULT 1,
  tender_value_gbp DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  exported_by INT NULL,
  exported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exp_tender FOREIGN KEY (tender_id) REFERENCES tenders(id) ON DELETE CASCADE,
  CONSTRAINT fk_exp_user FOREIGN KEY (exported_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS award_outcomes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tender_id INT NOT NULL,
  quoted_lines INT NOT NULL DEFAULT 0,
  awarded_lines INT NOT NULL DEFAULT 0,
  lost_lines INT NOT NULL DEFAULT 0,
  awarded_value_gbp DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  notes VARCHAR(500) NULL,
  recorded_by INT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_award_tender FOREIGN KEY (tender_id) REFERENCES tenders(id) ON DELETE CASCADE,
  CONSTRAINT fk_award_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
