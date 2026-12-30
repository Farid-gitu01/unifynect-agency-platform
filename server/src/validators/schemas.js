import { z } from 'zod';

const optionalId = z
  .string()
  .trim()
  .nullish()
  .transform((val) => (val && val !== '' ? val : null));

export const clientBodySchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  companyName: z.string().trim().min(1, 'Company name is required.'),
  email: z.string().trim().email('Valid email is required.'),
  phone: z.string().trim().min(6, 'Phone number is required.'),
  location: z.string().trim().min(1, 'Location is required.'),
  businessCategory: z.string().trim().min(1).default('SaaS & Tech'),
  status: z.enum(['Active', 'Onboarding', 'Paused', 'Completed', 'Inactive']).default('Active'),
  registrationDate: z.string().optional(),
  notes: z.string().optional().default(''),
});

export const leadBodySchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  companyName: z.string().trim().min(1, 'Company name is required.'),
  email: z.string().trim().email('Valid email is required.'),
  phone: z.string().optional().default(''),
  location: z.string().optional().default(''),
  serviceInterest: z
    .enum(['Website Design & Development', 'Website Redesign'])
    .default('Website Design & Development'),
  source: z.string().optional().default('Website Inquiry'),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  status: z
    .enum(['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'])
    .default('New'),
  estimatedBudget: z.coerce.number().min(0).default(0),
  followUpDate: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

export const projectBodySchema = z.object({
  name: z.string().trim().min(1, 'Project name is required.'),
  clientId: z.string().trim().min(1, 'Assigned client is required.'),
  category: z
    .enum(['Website Design & Development', 'Website Redesign'])
    .default('Website Design & Development'),
  startDate: z.string().optional(),
  deadline: z.string().trim().min(1, 'Deadline is required.'),
  budget: z.coerce.number().min(0).default(0),
  status: z
    .enum(['Planning', 'In Progress', 'On Hold', 'Review', 'Completed', 'Cancelled'])
    .default('Planning'),
  progress: z.coerce.number().min(0).max(100).default(0),
  description: z.string().optional().default(''),
});

export const taskBodySchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.'),
  projectId: z.string().trim().min(1, 'Project is required.'),
  assigneeId: optionalId,
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  status: z.enum(['To Do', 'In Progress', 'Review', 'Completed']).default('To Do'),
  dueDate: z.string().trim().min(1, 'Due date is required.'),
  description: z.string().optional().default(''),
});

export const proposalBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Proposal title is required.'),
    clientId: optionalId,
    leadId: optionalId,
    projectId: optionalId,
    servicesIncluded: z.array(z.string()).min(1).default(['Website Design & Development']),
    scope: z.string().trim().min(1, 'Project scope is required.'),
    deliverables: z.array(z.string()).default([]),
    estimatedBudget: z.coerce.number().min(0).default(0),
    timeline: z.string().optional().default(''),
    terms: z.string().optional().default(''),
    status: z
      .enum(['Draft', 'Sent (demo)', 'Viewed (demo)', 'Accepted (demo)', 'Rejected (demo)', 'Expired'])
      .default('Draft'),
    createdAtDate: z.string().optional(),
  })
  .refine((data) => Boolean(data.clientId || data.leadId), {
    message: 'Select either a client or a lead.',
    path: ['clientId'],
  });

export const contractBodySchema = z.object({
  title: z.string().trim().min(1, 'Contract title is required.'),
  clientId: z.string().trim().min(1, 'Client is required.'),
  projectId: optionalId,
  value: z.coerce.number().min(0).default(0),
  startDate: z.string().optional(),
  endDate: z.string().trim().min(1, 'End date is required.'),
  status: z
    .enum(['Draft', 'Pending Signature', 'Active', 'Completed', 'Expired', 'Cancelled'])
    .default('Draft'),
  terms: z.string().optional().default(''),
});

export const invoiceBodySchema = z.object({
  clientId: z.string().trim().min(1, 'Client is required.'),
  projectId: optionalId,
  issueDate: z.string().optional(),
  dueDate: z.string().trim().min(1, 'Due date is required.'),
  discount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(28).default(18),
  status: z
    .enum(['Draft', 'Sent (demo)', 'Paid (demo)', 'Partially Paid (demo)', 'Overdue', 'Cancelled'])
    .default('Draft'),
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1, 'Description is required.'),
        quantity: z.coerce.number().min(1),
        unitPrice: z.coerce.number().min(0),
      })
    )
    .min(1, 'At least one line item is required.'),
  notes: z.string().optional().default(''),
});

export const paymentBodySchema = z.object({
  invoiceId: z.string().trim().min(1, 'Invoice is required.'),
  clientId: optionalId,
  projectId: optionalId,
  amount: z.coerce.number().min(0),
  paymentDate: z.string().optional(),
  method: z.string().trim().min(1).default('NEFT / RTGS (Demo)'),
  transactionRef: z.string().trim().min(1, 'Transaction reference is required.'),
  status: z.enum(['Pending', 'Paid (demo)', 'Failed (demo)', 'Refunded (demo)']).default('Paid (demo)'),
  notes: z.string().optional().default(''),
});

export const calendarBodySchema = z.object({
  title: z.string().trim().min(1, 'Event title is required.'),
  type: z
    .enum(['Client Meeting', 'Project Deadline', 'Follow-up', 'Internal Task', 'Other'])
    .default('Client Meeting'),
  date: z.string().trim().min(1, 'Date is required.'),
  time: z.string().optional().default('11:00'),
  clientId: optionalId,
  projectId: optionalId,
  description: z.string().optional().default(''),
});

export const expenseBodySchema = z.object({
  title: z.string().trim().min(1, 'Expense title is required.'),
  category: z
    .enum(['Software', 'Hosting', 'Domain', 'Marketing', 'Equipment', 'Travel', 'Other'])
    .default('Software'),
  amount: z.coerce.number().positive('Amount must be greater than 0.'),
  date: z.string().trim().min(1, 'Date is required.'),
  paymentMethod: z.string().optional().default('Corporate Card (Demo)'),
  projectId: optionalId,
  status: z.enum(['Paid', 'Reimbursable', 'Pending', 'Scheduled']).default('Paid'),
  description: z.string().optional().default(''),
});

function isSafeHttpUrl(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeGithubUrl(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (host === 'github.com' || host === 'www.github.com')
    );
  } catch {
    return false;
  }
}

export const portfolioBodySchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(140, 'Title must be 140 characters or fewer.'),
  category: z
    .enum(['Business Website', 'E-Commerce Website', 'Portfolio Website', 'Agency Website'])
    .default('Business Website'),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required.')
    .max(2000, 'Description must be 2000 characters or fewer.'),
  coverTheme: z.enum(['lime', 'amber', 'emerald', 'slate', 'teal']).optional().default('lime'),
  coverImageUrl: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .default(null)
    .refine((val) => !val || isSafeHttpUrl(val), 'Thumbnail URL must use http:// or https://.'),
  techStack: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  completionDate: z.string().trim().max(20).optional(),
  projectUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((val) => isSafeHttpUrl(val), 'Live project URL must use http:// or https://.'),
  githubUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((val) => isSafeGithubUrl(val), 'GitHub URL must be a valid https://github.com/... link.'),
  featured: z.boolean().default(false),
  status: z.enum(['Draft', 'Published', 'Archived']).optional(),
  published: z.boolean().optional(),
  isDemoShowcase: z.boolean().optional(),
});
