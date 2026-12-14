/* ==========================================================================
   BNS Group — TMS System Data Store
   ONLY Real Product Master Data (2,622 SKUs from New Microsoft Excel Worksheet.xlsx)
   All dummy customer and tender records have been removed.
   ========================================================================== */

window.TMS = window.TMS || {};

window.TMS.MockData = {
  currentUser: {
    name: 'Aarav Patel',
    initials: 'AP',
    email: 'aarav.patel@bnsgroup.co.uk',
    role: 'Tender Team Lead',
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
    { key: 'customerProductCode', label: 'BNS Product Code', required: false, hint: 'BNS Product / PIP code (falls back to Product Name if blank)' },
    { key: 'productName', label: 'Product Description', required: true, hint: 'Primary product description used to match BNS Product Master' },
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

  teamUsers: [
    { name: 'Aarav Patel', email: 'aarav.patel@bnsgroup.co.uk', role: 'Tender Team Lead', status: 'Active', lastActive: 'Online now' },
    { name: 'Hannah Reid', email: 'hannah.reid@bnsgroup.co.uk', role: 'Sales Team Lead', status: 'Active', lastActive: '10 mins ago' },
    { name: 'Oliver Grant', email: 'oliver.grant@bnsgroup.co.uk', role: 'Sales Executive', status: 'Active', lastActive: '42 mins ago' },
    { name: 'Priya Sharma', email: 'priya.sharma@bnsgroup.co.uk', role: 'Tender Pricing Analyst', status: 'Active', lastActive: '1 hour ago' },
    { name: 'Daniel Hughes', email: 'daniel.hughes@bnsgroup.co.uk', role: 'Commercial Approver', status: 'Active', lastActive: 'Yesterday' }
  ]
};
