import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { User } from '../models/User.model.js';
import { Organization } from '../models/Organization.model.js';
import { Client } from '../models/Client.model.js';
import { Lead } from '../models/Lead.model.js';
import { Project } from '../models/Project.model.js';
import { Task } from '../models/Task.model.js';
import { Proposal } from '../models/Proposal.model.js';
import { Contract } from '../models/Contract.model.js';
import { Invoice } from '../models/Invoice.model.js';
import { Payment } from '../models/Payment.model.js';
import { FileRecord } from '../models/File.model.js';
import { Conversation } from '../models/Conversation.model.js';
import { Message } from '../models/Message.model.js';
import { CalendarEvent } from '../models/CalendarEvent.model.js';
import { Expense } from '../models/Expense.model.js';
import { Portfolio } from '../models/Portfolio.model.js';
import { Notification } from '../models/Notification.model.js';

async function seedDevelopmentData() {
  if (env.isProduction) {
    throw new Error('seed:dev is strictly blocked in NODE_ENV=production.');
  }

  const devPassword = process.env.DEV_SEED_PASSWORD || '';
  if (devPassword.length < 8) {
    throw new Error('Set DEV_SEED_PASSWORD (>= 8 chars) in env before running development seeding.');
  }

  await connectDatabase();

  // Clear collections cleanly in development seed mode only
  await Promise.all([
    Organization.deleteMany({}),
    Client.deleteMany({}),
    Lead.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Proposal.deleteMany({}),
    Contract.deleteMany({}),
    Invoice.deleteMany({}),
    Payment.deleteMany({}),
    FileRecord.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    CalendarEvent.deleteMany({}),
    Expense.deleteMany({}),
    Portfolio.deleteMany({}),
    Notification.deleteMany({}),
    User.deleteMany({ role: { $ne: 'Admin' } }),
  ]);

  await Organization.create({
    key: 'default',
    agencyName: 'UNIFYNECT',
    tagline: 'Connecting Ideas. Building Digital Experiences.',
    contactEmail: 'hello@unifynect.in',
    contactPhone: '+91 98204 51290',
    address: '42, 100 Feet Road, Indiranagar, Bengaluru 560038',
    gstin: '29AABCU9603R1ZM',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST, UTC+05:30)',
    defaultTaxRate: 18,
  });

  const passwordHash = await bcrypt.hash(devPassword, 10);

  const clients = await Client.insertMany([
    {
      code: 'CL-101',
      fullName: 'Aarav Mehta',
      companyName: 'Veda Organics Pvt. Ltd.',
      email: 'aarav.mehta@vedaorganics.in',
      phone: '+91 98201 44510',
      location: 'Mumbai, Maharashtra',
      businessCategory: 'D2C E-Commerce',
      status: 'Active',
      registrationDate: '2026-08-14',
      notes: 'Scaling Ayurvedic skincare D2C storefront; weekly sprint demos on Fridays.',
    },
    {
      code: 'CL-102',
      fullName: 'Priya Nair',
      companyName: 'Kochi Spice Guild',
      email: 'priya@kochispiceguild.in',
      phone: '+91 94471 22890',
      location: 'Kochi, Kerala',
      businessCategory: 'Hospitality & Dining',
      status: 'Active',
      registrationDate: '2026-09-03',
      notes: 'Redesigning legacy hospitality & tasting-room reservation site.',
    },
    {
      code: 'CL-103',
      fullName: 'Rohan Kulkarni',
      companyName: 'FinEdge Advisory LLP',
      email: 'rohan.k@finedgeadvisory.in',
      phone: '+91 98220 77314',
      location: 'Pune, Maharashtra',
      businessCategory: 'Financial Services',
      status: 'Active',
      registrationDate: '2026-09-21',
      notes: 'Wealth management portal redesign focusing on compliance clarity.',
    },
    {
      code: 'CL-104',
      fullName: 'Ananya Sharma',
      companyName: 'AetherCare Diagnostics',
      email: 'ananya@aethercare.in',
      phone: '+91 99001 63422',
      location: 'Bengaluru, Karnataka',
      businessCategory: 'Healthcare & Clinics',
      status: 'Onboarding',
      registrationDate: '2026-11-28',
      notes: 'Diagnostic booking & Bengaluru branch locator website.',
    },
    {
      code: 'CL-105',
      fullName: 'Vikramaditya Rao',
      companyName: 'Deccan Precision Works',
      email: 'v.rao@deccanprecision.co.in',
      phone: '+91 98490 51908',
      location: 'Hyderabad, Telangana',
      businessCategory: 'Manufacturing & B2B',
      status: 'Completed',
      registrationDate: '2026-06-10',
      notes: 'Delivered B2B CNC catalog website.',
    },
    {
      code: 'CL-106',
      fullName: 'Sneha Deshmukh',
      companyName: 'Navya EdTech Solutions',
      email: 'sneha@navyaedtech.in',
      phone: '+91 98250 88412',
      location: 'Ahmedabad, Gujarat',
      businessCategory: 'Education & EdTech',
      status: 'Active',
      registrationDate: '2026-10-12',
      notes: 'Full redesign of cohort landing pages and syllabus explorer.',
    },
  ]);

  const clMap = Object.fromEntries(clients.map((c) => [c.code, c._id]));

  const staffUsers = await User.insertMany([
    {
      code: 'USR-02',
      name: 'Ishaan Verma',
      email: 'ishaan@unifynect.in',
      passwordHash,
      role: 'Manager',
      designation: 'Project & Client Operations Manager',
      avatarInitials: 'IV',
      status: 'Active',
    },
    {
      code: 'USR-03',
      name: 'Tanvi Deshpande',
      email: 'tanvi@unifynect.in',
      passwordHash,
      role: 'Staff',
      designation: 'Senior UI Engineer',
      avatarInitials: 'TD',
      status: 'Active',
    },
    {
      code: 'USR-04',
      name: 'Karan Bedi',
      email: 'karan@unifynect.in',
      passwordHash,
      role: 'Developer',
      designation: 'Frontend & Animation Specialist',
      avatarInitials: 'KB',
      status: 'Active',
    },
    {
      code: 'USR-05',
      name: 'Aarav Mehta',
      email: 'aarav.mehta@vedaorganics.in',
      passwordHash,
      role: 'Client',
      designation: 'Veda Organics Pvt. Ltd.',
      clientId: clMap['CL-101'],
      avatarInitials: 'AM',
      status: 'Active',
    },
    {
      code: 'USR-06',
      name: 'Priya Nair',
      email: 'priya@kochispiceguild.in',
      passwordHash,
      role: 'Client',
      designation: 'Kochi Spice Guild',
      clientId: clMap['CL-102'],
      avatarInitials: 'PN',
      status: 'Active',
    },
  ]);

  const usrMap = Object.fromEntries(staffUsers.map((u) => [u.code, u._id]));

  const leads = await Lead.insertMany([
    {
      code: 'LD-201',
      fullName: 'Siddharth Joshi',
      companyName: 'Monsoon Roasters Co.',
      email: 'siddharth@monsoonroasters.in',
      phone: '+91 98452 10394',
      location: 'Bengaluru, Karnataka',
      serviceInterest: 'Website Design & Development',
      source: 'Website Inquiry',
      priority: 'High',
      status: 'Qualified',
      estimatedBudget: 145000,
      followUpDate: '2026-12-26',
      notes: 'Specialty coffee subscription storefront & wholesale cafe locator.',
    },
    {
      code: 'LD-202',
      fullName: 'Nandini Banerjee',
      companyName: 'Calcutta Heritage Jewels',
      email: 'nandini@calcuttajewels.in',
      phone: '+91 98301 66721',
      location: 'Kolkata, West Bengal',
      serviceInterest: 'Website Redesign',
      source: 'LinkedIn Outreach',
      priority: 'Urgent',
      status: 'Negotiation',
      estimatedBudget: 240000,
      followUpDate: '2026-12-24',
      notes: 'Outdated 2019 storefront with high mobile bounce rate.',
    },
    {
      code: 'LD-203',
      fullName: 'Arjun Kapoor',
      companyName: 'VoltGrid EV Charging',
      email: 'arjun.kapoor@voltgrid.in',
      phone: '+91 98104 89320',
      location: 'New Delhi, Delhi',
      serviceInterest: 'Website Design & Development',
      source: 'Client Referral',
      priority: 'High',
      status: 'Proposal Sent',
      estimatedBudget: 195000,
      followUpDate: '2026-12-27',
      notes: 'Corporate website with interactive EV station ROI calculator.',
    },
    {
      code: 'LD-204',
      fullName: 'Ananya Sharma',
      companyName: 'AetherCare Diagnostics',
      email: 'ananya@aethercare.in',
      phone: '+91 99001 63422',
      location: 'Bengaluru, Karnataka',
      serviceInterest: 'Website Design & Development',
      source: 'Clutch / Agency Directory',
      priority: 'High',
      status: 'Converted',
      estimatedBudget: 175000,
      followUpDate: '2026-11-28',
      notes: 'Converted into client CL-104.',
      convertedClientId: clMap['CL-104'],
    },
  ]);

  const ldMap = Object.fromEntries(leads.map((l) => [l.code, l._id]));

  const projects = await Project.insertMany([
    {
      code: 'PRJ-301',
      name: 'Veda Organics D2C Flagship Store',
      clientId: clMap['CL-101'],
      category: 'Website Design & Development',
      startDate: '2026-10-15',
      deadline: '2026-12-29',
      budget: 225000,
      status: 'In Progress',
      progress: 74,
      description: 'High-speed Ayurvedic D2C storefront with ritual bundle builder and mobile checkout UX.',
      activityHistory: [
        { date: '2026-12-18', text: 'Completed mobile product detail QA and Core Web Vitals tuning.' },
        { date: '2026-12-11', text: 'Client approved ritual bundle wireframe.' },
      ],
      assignedStaffIds: [usrMap['USR-02'], usrMap['USR-03'], usrMap['USR-04']],
    },
    {
      code: 'PRJ-302',
      name: 'Kochi Spice Guild Culinary Redesign',
      clientId: clMap['CL-102'],
      category: 'Website Redesign',
      startDate: '2026-11-01',
      deadline: '2026-12-26',
      budget: 165000,
      status: 'Review',
      progress: 90,
      description: 'Modernizing legacy static site into an atmospheric tasting menu showcase.',
      activityHistory: [{ date: '2026-12-19', text: 'Staging link shared with Priya Nair for final sign-off.' }],
      assignedStaffIds: [usrMap['USR-02'], usrMap['USR-03']],
    },
    {
      code: 'PRJ-303',
      name: 'FinEdge Institutional Advisory Portal',
      clientId: clMap['CL-103'],
      category: 'Website Redesign',
      startDate: '2026-10-20',
      deadline: '2027-01-12',
      budget: 260000,
      status: 'In Progress',
      progress: 58,
      description: 'Advisory portal redesign with interactive SIP & allocation calculators.',
      activityHistory: [{ date: '2026-12-16', text: 'Built portfolio allocation visualization components.' }],
      assignedStaffIds: [usrMap['USR-04']],
    },
    {
      code: 'PRJ-304',
      name: 'AetherCare Diagnostics Web Platform',
      clientId: clMap['CL-104'],
      category: 'Website Design & Development',
      startDate: '2026-12-05',
      deadline: '2027-01-30',
      budget: 175000,
      status: 'Planning',
      progress: 22,
      description: 'Diagnostic center platform with test directory and Bengaluru branch locator.',
      activityHistory: [{ date: '2026-12-14', text: 'Discovery workshop and sitemap finalized.' }],
      assignedStaffIds: [usrMap['USR-03']],
    },
    {
      code: 'PRJ-305',
      name: 'Deccan Precision B2B Catalog',
      clientId: clMap['CL-105'],
      category: 'Website Design & Development',
      startDate: '2026-06-20',
      deadline: '2026-09-15',
      budget: 150000,
      status: 'Completed',
      progress: 100,
      description: 'Industrial precision component catalog with RFQ submission.',
      activityHistory: [{ date: '2026-09-14', text: 'Launched production build (99 Lighthouse).' }],
      assignedStaffIds: [usrMap['USR-04']],
    },
  ]);

  const prjMap = Object.fromEntries(projects.map((p) => [p.code, p._id]));

  await Task.insertMany([
    {
      code: 'TSK-401',
      title: 'Optimize hero WebP image pipeline & LCP',
      projectId: prjMap['PRJ-301'],
      assigneeId: usrMap['USR-03'],
      priority: 'High',
      status: 'Review',
      dueDate: '2026-12-24',
      description: 'Ensure hero skincare showcase loads under 1.2s on 4G mobile networks.',
    },
    {
      code: 'TSK-402',
      title: 'Build ritual bundle price calculator',
      projectId: prjMap['PRJ-301'],
      assigneeId: usrMap['USR-04'],
      priority: 'Urgent',
      status: 'In Progress',
      dueDate: '2026-12-26',
      description: 'Interactive 3-step skincare routine selector with tier discount.',
    },
    {
      code: 'TSK-403',
      title: 'Staging walkthrough & launch checklist',
      projectId: prjMap['PRJ-302'],
      assigneeId: usrMap['USR-02'],
      priority: 'Urgent',
      status: 'Review',
      dueDate: '2026-12-25',
      description: 'Verify SEO metadata and 301 redirects.',
    },
    {
      code: 'TSK-404',
      title: 'Implement SIP & goal projection chart',
      projectId: prjMap['PRJ-303'],
      assigneeId: usrMap['USR-04'],
      priority: 'High',
      status: 'In Progress',
      dueDate: '2026-12-30',
      description: 'Interactive compounding visualization for HNI advisory tracks.',
    },
    {
      code: 'TSK-405',
      title: 'Pre-launch Lighthouse audit',
      projectId: prjMap['PRJ-305'],
      assigneeId: usrMap['USR-03'],
      priority: 'High',
      status: 'Completed',
      dueDate: '2026-09-12',
      description: 'Achieved 99 Performance and 100 SEO scores.',
    },
  ]);

  await Proposal.insertMany([
    {
      code: 'PRP-501',
      title: 'Veda Organics D2C Flagship Storefront Proposal',
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      servicesIncluded: ['Website Design & Development'],
      scope: 'Design and build a conversion-focused Ayurvedic skincare storefront.',
      deliverables: ['Custom UI design system', 'Mobile-first React storefront', 'Technical SEO'],
      estimatedBudget: 225000,
      timeline: '10 Weeks',
      terms: '40% kickoff, 30% staging sign-off, 30% launch.',
      status: 'Accepted (demo)',
      createdAtDate: '2026-10-02',
    },
    {
      code: 'PRP-502',
      title: 'VoltGrid EV Charging Corporate Platform',
      leadId: ldMap['LD-203'],
      servicesIncluded: ['Website Design & Development'],
      scope: 'Build an enterprise EV charging website with interactive station ROI calculator.',
      deliverables: ['Enterprise UI architecture', 'Station estimator widget'],
      estimatedBudget: 195000,
      timeline: '8 Weeks',
      terms: 'Valid for 21 days.',
      status: 'Sent (demo)',
      createdAtDate: '2026-12-12',
    },
  ]);

  await Contract.insertMany([
    {
      code: 'CTR-601',
      title: 'Master Web Engineering Agreement — Veda Organics',
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      value: 225000,
      startDate: '2026-10-15',
      endDate: '2026-12-31',
      status: 'Active',
      terms: 'Scope covers Website Design & Development for Veda Organics D2C Storefront.',
    },
    {
      code: 'CTR-602',
      title: 'Website Redesign SOW — Kochi Spice Guild',
      clientId: clMap['CL-102'],
      projectId: prjMap['PRJ-302'],
      value: 165000,
      startDate: '2026-11-01',
      endDate: '2026-12-28',
      status: 'Active',
      terms: 'Full UX audit, visual redesign, and zero-downtime launch.',
    },
  ]);

  const inv1 = await Invoice.create({
    code: 'INV-001',
    invoiceNumber: 'UNF-2026-001',
    clientId: clMap['CL-105'],
    projectId: prjMap['PRJ-305'],
    issueDate: '2026-09-01',
    dueDate: '2026-09-15',
    discount: 0,
    taxRate: 18,
    status: 'Paid (demo)',
    lineItems: [
      { description: 'B2B Industrial UI/UX Architecture', quantity: 1, unitPrice: 55000 },
      { description: 'Frontend Engineering & RFQ Module', quantity: 1, unitPrice: 95000 },
    ],
    notes: 'Sample GST invoice.',
  });

  const inv2 = await Invoice.create({
    code: 'INV-002',
    invoiceNumber: 'UNF-2026-002',
    clientId: clMap['CL-101'],
    projectId: prjMap['PRJ-301'],
    issueDate: '2026-10-16',
    dueDate: '2026-10-30',
    discount: 0,
    taxRate: 18,
    status: 'Paid (demo)',
    lineItems: [{ description: 'Milestone 1 (40%) — Discovery & Visual Direction', quantity: 1, unitPrice: 90000 }],
    notes: 'Milestone 1 of 3.',
  });

  const inv3 = await Invoice.create({
    code: 'INV-003',
    invoiceNumber: 'UNF-2026-003',
    clientId: clMap['CL-101'],
    projectId: prjMap['PRJ-301'],
    issueDate: '2026-12-12',
    dueDate: '2026-12-28',
    discount: 0,
    taxRate: 18,
    status: 'Sent (demo)',
    lineItems: [{ description: 'Milestone 2 (30%) — Frontend Build & Bundle Builder', quantity: 1, unitPrice: 67500 }],
    notes: 'Awaiting settlement.',
  });

  const inv4 = await Invoice.create({
    code: 'INV-004',
    invoiceNumber: 'UNF-2026-004',
    clientId: clMap['CL-103'],
    projectId: prjMap['PRJ-303'],
    issueDate: '2026-11-22',
    dueDate: '2026-12-06',
    discount: 0,
    taxRate: 18,
    status: 'Overdue',
    lineItems: [{ description: 'Milestone 1 (40%) — Advisory Portal Kickoff', quantity: 1, unitPrice: 104000 }],
    notes: 'Follow up with FinEdge accounts.',
  });

  await Payment.insertMany([
    {
      code: 'PAY-801',
      invoiceId: inv1._id,
      clientId: clMap['CL-105'],
      projectId: prjMap['PRJ-305'],
      amount: inv1.total,
      paymentDate: '2026-09-14',
      method: 'NEFT / RTGS (Demo)',
      transactionRef: 'DEMO-NEFT-884120',
      status: 'Paid (demo)',
      notes: 'Full invoice settled.',
    },
    {
      code: 'PAY-802',
      invoiceId: inv2._id,
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      amount: inv2.total,
      paymentDate: '2026-10-24',
      method: 'Bank Transfer (Demo)',
      transactionRef: 'DEMO-IMPS-319402',
      status: 'Paid (demo)',
      notes: 'Milestone 1 settled.',
    },
    {
      code: 'PAY-803',
      invoiceId: inv3._id,
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      amount: inv3.total,
      paymentDate: '2026-12-20',
      method: 'Bank Transfer (Demo)',
      transactionRef: 'DEMO-PENDING-003',
      status: 'Pending',
      notes: 'Awaiting accounts confirmation.',
    },
  ]);

  await FileRecord.insertMany([
    {
      code: 'FIL-901',
      name: 'Veda_Organics_Design_System_v2.fig',
      category: 'Designs',
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      size: 18450000,
      mimeType: 'application/octet-stream',
      storageProvider: 'seed_metadata',
      uploadedBy: usrMap['USR-03'],
      uploadedByName: 'Tanvi Deshpande',
      uploadedAt: '2026-12-10',
      description: 'Complete typography, color tokens, and product card component library.',
      previewText: 'Figma Design System Spec — Veda Organics D2C Storefront.',
    },
    {
      code: 'FIL-902',
      name: 'Kochi_Spice_Guild_UX_Audit.pdf',
      category: 'Documents',
      clientId: clMap['CL-102'],
      projectId: prjMap['PRJ-302'],
      size: 3250000,
      mimeType: 'application/pdf',
      storageProvider: 'seed_metadata',
      uploadedBy: usrMap['USR-02'],
      uploadedByName: 'Ishaan Verma',
      uploadedAt: '2026-11-08',
      description: 'Conversion friction audit & mobile speed remediation plan.',
      previewText: 'UX Audit Summary for Kochi Spice Guild.',
    },
  ]);

  const conv1 = await Conversation.create({
    code: 'CONV-1001',
    clientId: clMap['CL-101'],
    projectId: prjMap['PRJ-301'],
    subject: 'Ritual Bundle Builder & Mobile Checkout QA',
    unreadCount: 1,
    lastMessagePreview: 'Updated step 2 packshot ordering on staging.',
    lastUpdated: '2026-12-20T14:20:00',
  });

  const conv2 = await Conversation.create({
    code: 'CONV-1002',
    clientId: clMap['CL-102'],
    projectId: prjMap['PRJ-302'],
    subject: 'Staging Sign-off & Bilingual Menu Review',
    unreadCount: 0,
    lastMessagePreview: 'Malayalam tasting menu titles look accurate.',
    lastUpdated: '2026-12-19T18:05:00',
  });

  await Message.insertMany([
    {
      conversationId: conv1._id,
      senderId: usrMap['USR-03'],
      sender: 'Tanvi Deshpande',
      senderRole: 'Agency',
      text: 'Hi Aarav, we pushed the updated ritual bundle calculator to staging.',
      status: 'Read',
      timestamp: '2026-12-19T11:10:00',
    },
    {
      conversationId: conv1._id,
      senderId: usrMap['USR-05'],
      sender: 'Aarav Mehta',
      senderRole: 'Client',
      text: 'Looks super crisp on mobile! Ready for Friday sprint review.',
      status: 'Read',
      timestamp: '2026-12-20T14:20:00',
    },
    {
      conversationId: conv2._id,
      senderId: usrMap['USR-06'],
      sender: 'Priya Nair',
      senderRole: 'Client',
      text: 'Malayalam tasting menu titles look accurate. Let us sync Monday.',
      status: 'Read',
      timestamp: '2026-12-19T18:05:00',
    },
  ]);

  await CalendarEvent.insertMany([
    {
      code: 'EVT-1101',
      title: 'Kochi Spice Guild Staging Walkthrough',
      type: 'Client Meeting',
      date: '2026-12-23',
      time: '15:00',
      clientId: clMap['CL-102'],
      projectId: prjMap['PRJ-302'],
      description: 'Final pre-launch walkthrough.',
    },
    {
      code: 'EVT-1102',
      title: 'Kochi Spice Guild Launch Deadline',
      type: 'Project Deadline',
      date: '2026-12-26',
      time: '18:00',
      clientId: clMap['CL-102'],
      projectId: prjMap['PRJ-302'],
      description: 'DNS cutover & post-deploy smoke test.',
    },
    {
      code: 'EVT-1103',
      title: 'Veda Organics Production Handover',
      type: 'Project Deadline',
      date: '2026-12-29',
      time: '17:00',
      clientId: clMap['CL-101'],
      projectId: prjMap['PRJ-301'],
      description: 'Target launch for Veda Organics D2C Store.',
    },
  ]);

  await Expense.insertMany([
    {
      code: 'EXP-1201',
      title: 'Figma Organization Annual Seat Renewal',
      category: 'Software',
      amount: 14400,
      date: '2026-12-03',
      paymentMethod: 'Corporate Card (Demo)',
      status: 'Paid',
      description: 'Design seats for UI/UX prototyping.',
    },
    {
      code: 'EXP-1202',
      title: 'Vercel Pro & Render Staging',
      category: 'Hosting',
      amount: 4200,
      date: '2026-12-06',
      paymentMethod: 'Corporate Card (Demo)',
      projectId: prjMap['PRJ-301'],
      status: 'Paid',
      description: 'Staging preview deployments.',
    },
    {
      code: 'EXP-1203',
      title: 'LinkedIn B2B Agency Spotlight',
      category: 'Marketing',
      amount: 18500,
      date: '2026-11-14',
      paymentMethod: 'Corporate Card (Demo)',
      status: 'Paid',
      description: 'Q4 D2C & SaaS founder outreach campaign.',
    },
  ]);

  await Portfolio.insertMany([
    {
      code: 'PRT-1301',
      title: 'KŌROKU — Modern Omakase & Fire Dining (Demo Showcase)',
      category: 'Business Website',
      description: 'Atmospheric dark-editorial hospitality concept with live reservation UX.',
      coverTheme: 'amber',
      techStack: ['React', 'Tailwind CSS', 'SVG Art Direction', 'Vite'],
      completionDate: '2026-10-10',
      projectUrl: 'https://demo-koroku.unifynect.in',
      featured: true,
      published: true,
      isDemoShowcase: true,
    },
    {
      code: 'PRT-1302',
      title: 'VECTRA CAPITAL — Enterprise Advisory (Demo Showcase)',
      category: 'Business Website',
      description: 'Institutional finance flagship concept with allocation metrics.',
      coverTheme: 'emerald',
      techStack: ['React', 'Recharts', 'Tailwind CSS'],
      completionDate: '2026-11-02',
      projectUrl: 'https://demo-vectra.unifynect.in',
      featured: true,
      published: true,
      isDemoShowcase: true,
    },
    {
      code: 'PRT-1303',
      title: 'AETHER AUDIO — Flagship Acoustic Hardware (Demo Showcase)',
      category: 'E-Commerce Website',
      description: 'High-contrast D2C product launch concept with acoustic specs.',
      coverTheme: 'lime',
      techStack: ['React', 'Tailwind CSS', 'Custom SVG'],
      completionDate: '2026-11-22',
      projectUrl: 'https://demo-aether.unifynect.in',
      featured: true,
      published: true,
      isDemoShowcase: true,
    },
  ]);

  await Notification.insertMany([
    {
      targetRoles: ['Admin', 'Manager'],
      title: 'Invoice UNF-2026-004 Overdue',
      detail: 'FinEdge Advisory LLP milestone invoice is past due date (06 Dec).',
      path: '/invoices',
      unread: true,
    },
    {
      targetRoles: ['Admin', 'Manager', 'Developer', 'Staff'],
      title: 'New Client Message',
      detail: 'Priya Nair replied on Kochi Spice Guild Staging Sign-off.',
      path: '/communication',
      unread: true,
    },
  ]);

  logger.info('Development demo seed completed cleanly.');
  await disconnectDatabase();
}

seedDevelopmentData()
  .then(() => process.exit(0))
  .catch(async (err) => {
    logger.error('Development seed failed', { message: err.message });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
