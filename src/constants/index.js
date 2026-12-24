export const BRAND = {
  name: 'UNIFYNECT',
  tagline: 'Connecting Ideas. Building Digital Experiences.',
  email: 'hello@unifynect.in',
  phone: '+91 98204 51290',
  city: 'Bengaluru, India',
  gstin: '29AABCU9603R1ZM',
};

export const SERVICE_CATEGORIES = [
  'Website Design & Development',
  'Website Redesign',
];

export const CLIENT_STATUSES = ['Active', 'Onboarding', 'Paused', 'Completed', 'Inactive'];

export const BUSINESS_CATEGORIES = [
  'D2C E-Commerce',
  'SaaS & Tech',
  'Hospitality & Dining',
  'Healthcare & Clinics',
  'Financial Services',
  'Real Estate',
  'Education & EdTech',
  'Manufacturing & B2B',
];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
];

export const LEAD_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const LEAD_SOURCES = [
  'Website Inquiry',
  'LinkedIn Outreach',
  'Client Referral',
  'Clutch / Agency Directory',
  'Cold Email',
  'Instagram / Dribbble',
];

export const PROJECT_STATUSES = [
  'Planning',
  'In Progress',
  'On Hold',
  'Review',
  'Completed',
  'Cancelled',
];

export const TASK_STATUSES = ['To Do', 'In Progress', 'Review', 'Completed'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const PROPOSAL_STATUSES = [
  'Draft',
  'Sent (demo)',
  'Viewed (demo)',
  'Accepted (demo)',
  'Rejected (demo)',
  'Expired',
];

export const CONTRACT_STATUSES = [
  'Draft',
  'Pending Signature',
  'Active',
  'Completed',
  'Expired',
  'Cancelled',
];

export const INVOICE_STATUSES = [
  'Draft',
  'Sent (demo)',
  'Paid (demo)',
  'Partially Paid (demo)',
  'Overdue',
  'Cancelled',
];

export const PAYMENT_STATUSES = ['Pending', 'Paid (demo)', 'Failed (demo)', 'Refunded (demo)'];
export const PAYMENT_METHODS = ['NEFT / RTGS (Demo)', 'UPI Business (Demo)', 'Bank Transfer (Demo)', 'Corporate Card (Demo)'];

export const FILE_CATEGORIES = ['Documents', 'Images', 'Designs', 'Contracts', 'Invoices', 'Other'];

export const EVENT_TYPES = ['Client Meeting', 'Project Deadline', 'Follow-up', 'Internal Task', 'Other'];

export const EXPENSE_CATEGORIES = [
  'Software',
  'Hosting',
  'Domain',
  'Marketing',
  'Equipment',
  'Travel',
  'Other',
];

export const EXPENSE_STATUSES = ['Paid', 'Reimbursable', 'Pending', 'Scheduled'];

export const PORTFOLIO_CATEGORIES = [
  'Business Website',
  'E-Commerce Website',
  'Portfolio Website',
  'Agency Website',
];

export const DEMO_ROLES = ['Admin', 'Manager', 'Developer', 'Staff', 'Client'];

export const ROLE_PERMISSIONS = {
  Admin: [
    'Full access to all 16 agency modules',
    'Manage team roles, agency settings & user accounts',
    'Create/delete clients, contracts, invoices & expenses',
    'Access Client Portal view for support',
  ],
  Manager: [
    'Manage clients, leads, proposals, projects & tasks',
    'Track invoices, payments, calendar & communication',
    'Cannot access agency expenses or user/role administration',
  ],
  Developer: [
    'View assigned projects, tasks, files & calendar deadlines',
    'Update task statuses and upload deliverables',
    'No access to agency expenses, billing, or role settings',
  ],
  Staff: [
    'View assigned projects, tasks, files & calendar deadlines',
    'Update task statuses and collaborate in project threads',
    'No access to agency expenses, billing, or role settings',
  ],
  Client: [
    'Restricted to the Client Portal only',
    'Backend enforces strict access to own client records',
  ],
};

export const STATUS_TONES = {
  Active: 'electric',
  Completed: 'green',
  'Paid (demo)': 'green',
  'Accepted (demo)': 'green',
  Converted: 'green',
  Paid: 'green',
  Published: 'green',
  'In Progress': 'electric',
  Qualified: 'electric',
  'Proposal Sent': 'amber',
  'Sent (demo)': 'blue',
  'Viewed (demo)': 'purple',
  Review: 'purple',
  'Pending Signature': 'amber',
  Negotiation: 'amber',
  'Partially Paid (demo)': 'amber',
  Onboarding: 'blue',
  Contacted: 'blue',
  Planning: 'blue',
  'To Do': 'neutral',
  New: 'blue',
  Draft: 'neutral',
  Pending: 'amber',
  Reimbursable: 'blue',
  Scheduled: 'purple',
  'On Hold': 'amber',
  Paused: 'amber',
  Overdue: 'red',
  'Failed (demo)': 'red',
  'Rejected (demo)': 'red',
  Lost: 'red',
  Cancelled: 'red',
  Expired: 'neutral',
  Inactive: 'neutral',
  'Refunded (demo)': 'purple',
  Low: 'neutral',
  Medium: 'blue',
  High: 'amber',
  Urgent: 'red',
};
