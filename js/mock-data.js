/* ==========================================================================
   BNS Group — TMS System Data Store
   ONLY Real Product Master Data (2,622 SKUs from New Microsoft Excel Worksheet.xlsx)
   All dummy customer and tender records have been removed.
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.MockData = {
  currentUser: {
    name: 'Tushar Patel',
    initials: 'TP',
    email: 'tushar.patel@bnsgroup.co.uk',
    role: 'Admin',
    title: 'Tender Team Leader',
    department: 'BNS Group • Tender & Pricing',
    phone: '+44 20 7946 0812'
  },

  notifications: [],

  kpis: {
    totalTenders: 0,
    pendingTenders: 0,
    inProgress: 0,
    completedTenders: 0,
    unmatchedProducts: 0
  },

  monthlyStats: [
    { month: 'Jul', received: 0, completed: 0 },
    { month: 'Aug', received: 0, completed: 0 },
    { month: 'Sep', received: 0, completed: 0 },
    { month: 'Oct', received: 0, completed: 0 },
    { month: 'Nov', received: 0, completed: 0 },
    { month: 'Dec', received: 0, completed: 0 }
  ],

  statusOverview: [],

  recentActivities: [],

  /* Start with zero tenders — populated dynamically when user uploads & processes a tender */
  tenders: [],

  /* No pre-populated fake Excel workbooks */
  sampleExcelPackages: [],

  tmsTargetFields: [
    { key: 'customerProductCode', label: 'BNS Product Code', required: false, hint: 'BNS Product code (falls back to PIP Code or Product Name if blank)' },
    { key: 'pipCode', label: 'PIP Code', required: false, hint: 'Supplier PIP code linked via PIP Code Master' },
    { key: 'productName', label: 'Product Description', required: true, hint: 'Primary product description used to match BNS Product Master' },
    { key: 'productStrength', label: 'Product Strength', required: false, hint: 'Product strength / dosage (e.g., 20mg, 500mg/5ml)' },
    { key: 'quantity', label: 'Order Quantity', required: true, hint: 'Requested tender quantity' },
    { key: 'packSize', label: 'Pack Size / Unit', required: false, hint: 'Pack quantity or unit of measure' },
    { key: 'targetPrice', label: 'Customer Target Price (£)', required: false, hint: 'Optional target price for Tender Team rework' },
    { key: 'notes', label: 'Depot / Remarks / Notes', required: false, hint: 'Delivery depot, cold-chain, or bidder instructions' }
  ],

  initialMappingsByPackage: {},

  /* BNS Product Master loaded directly from New Microsoft Excel Worksheet.xlsx (2,622 SKUs) */
  productMaster: window.TMS.ExcelProductMaster || [],

  /* Start with zero tender line items — populated when a tender Excel is uploaded and mapped */
  tenderLineItems: [],

  /* Start with zero customers — user creates customers with Category A / B / C */
  customers: [],

  reports: {
    awardTracking: [],
    priceModifications: [],
    exportHistory: []
  },

  permissionDefs: [
    { key: 'manage_customers', label: 'Manage Customers (Customer Management)' },
    { key: 'edit_customer', label: 'Edit Customer Account Info (Category, Contact, Email, Phone)' },
    { key: 'upload_map', label: 'Upload & Map Customer Tender Excel' },
    { key: 'match_products', label: 'Match Tender Products' },
    { key: 'edit_price', label: 'Edit Final Tender Prices' },
    { key: 'approve_tender', label: 'Approve / Return Tenders (Step 5)' },
    { key: 'export_approved', label: 'Export Approved Tender Excel (Step 6)' },
    { key: 'product_master', label: 'Access & Upload BNS Product Master' },
    { key: 'pip_master', label: 'Access & Upload PIP Code Master' },
    { key: 'manage_users', label: 'Manage Users, Roles & System Settings' }
  ],

  defaultRolePermissions: {
    'Admin': {
      manage_customers: true,
      edit_customer: true,
      upload_map: true,
      match_products: true,
      edit_price: true,
      approve_tender: true,
      export_approved: true,
      product_master: true,
      pip_master: true,
      manage_users: true
    },
    'Sales Team': {
      manage_customers: true,
      edit_customer: false,
      upload_map: true,
      match_products: true,
      edit_price: false,
      approve_tender: false,
      export_approved: true,
      product_master: false,
      pip_master: false,
      manage_users: false
    },
    'Tender Team': {
      manage_customers: true,
      edit_customer: true,
      upload_map: true,
      match_products: true,
      edit_price: true,
      approve_tender: true,
      export_approved: true,
      product_master: true,
      pip_master: true,
      manage_users: false
    },
    'Commercial Approver': {
      manage_customers: false,
      edit_customer: false,
      upload_map: false,
      match_products: false,
      edit_price: false,
      approve_tender: true,
      export_approved: true,
      product_master: false,
      pip_master: false,
      manage_users: false
    }
  },

  teamUsers: [
    { name: 'Tushar Patel', initials: 'TP', email: 'tushar.patel@bnsgroup.co.uk', password: 'Admin@123', role: 'Admin', title: 'Tender Team Leader', department: 'BNS Group • Tender & Pricing', phone: '+44 20 7946 0812', status: 'Active', lastActive: 'Online now' },
    { name: 'Amit Porwal', initials: 'AP', email: 'amit.porwal@bnsgroup.co.uk', password: 'Sales@123', role: 'Sales Team', title: 'Sales Member', department: 'BNS Group • Pharmacy Sales', phone: '+44 20 7946 0834', status: 'Active', lastActive: 'Online now' },
    { name: 'Hannah Reid', initials: 'HR', email: 'hannah.reid@bnsgroup.co.uk', password: 'Sales@123', role: 'Sales Team', title: 'Sales Team Lead', department: 'BNS Group • Pharmacy Sales', phone: '+44 20 7946 0845', status: 'Active', lastActive: '10 mins ago' },
    { name: 'Oliver Grant', initials: 'OG', email: 'oliver.grant@bnsgroup.co.uk', password: 'Sales@123', role: 'Sales Team', title: 'Sales Executive', department: 'BNS Group • Pharmacy Sales', phone: '+44 20 7946 0861', status: 'Active', lastActive: '42 mins ago' },
    { name: 'Priya Sharma', initials: 'PS', email: 'priya.sharma@bnsgroup.co.uk', password: 'Tender@123', role: 'Tender Team', title: 'Tender Pricing Analyst', department: 'BNS Group • Tender & Pricing', phone: '+44 20 7946 0872', status: 'Active', lastActive: '1 hour ago' },
    { name: 'Daniel Hughes', initials: 'DH', email: 'daniel.hughes@bnsgroup.co.uk', password: 'Approver@123', role: 'Commercial Approver', title: 'Commercial Approver', department: 'BNS Group • Commercial', phone: '+44 20 7946 0899', status: 'Active', lastActive: 'Yesterday' }
  ]
};
