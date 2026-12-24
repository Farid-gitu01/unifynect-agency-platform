import { Client } from '../models/Client.model.js';
import { Lead } from '../models/Lead.model.js';
import { Project } from '../models/Project.model.js';
import { Task } from '../models/Task.model.js';
import { Invoice } from '../models/Invoice.model.js';
import { Payment } from '../models/Payment.model.js';
import { CalendarEvent } from '../models/CalendarEvent.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const [clients, leads, projects, tasks, invoices, payments, events] = await Promise.all([
    Client.find().sort('-createdAt').lean(),
    Lead.find().lean(),
    Project.find().sort('-createdAt').lean(),
    Task.find().lean(),
    Invoice.find({ status: { $ne: 'Cancelled' } }).lean(),
    Payment.find({ status: 'Paid (demo)' }).lean(),
    CalendarEvent.find().lean(),
  ]);

  const activeClients = clients.filter((c) => c.status === 'Active').length;
  const activeProjects = projects.filter((p) =>
    ['Planning', 'In Progress', 'Review', 'On Hold'].includes(p.status)
  ).length;
  const completedProjects = projects.filter((p) => p.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;

  const totalInvoiced = invoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
  const totalCollected = payments.reduce((sum, pay) => sum + (Number(pay.amount) || 0), 0);
  const pendingPayment = Math.max(0, totalInvoiced - totalCollected);

  const monthBuckets = new Map();
  ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'].forEach((m) =>
    monthBuckets.set(m, { month: m, invoiced: 0, collected: 0 })
  );

  invoices.forEach((inv) => {
    if (!inv.issueDate) return;
    const m = new Date(inv.issueDate).toLocaleString('en-US', { month: 'short' });
    if (!monthBuckets.has(m)) monthBuckets.set(m, { month: m, invoiced: 0, collected: 0 });
    monthBuckets.get(m).invoiced += Number(inv.total) || 0;
  });

  payments.forEach((pay) => {
    if (!pay.paymentDate) return;
    const m = new Date(pay.paymentDate).toLocaleString('en-US', { month: 'short' });
    if (!monthBuckets.has(m)) monthBuckets.set(m, { month: m, invoiced: 0, collected: 0 });
    monthBuckets.get(m).collected += Number(pay.amount) || 0;
  });

  const statusCounts = {};
  projects.forEach((p) => {
    statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
  });
  const projectStatusDistribution = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value,
  }));

  const recentActivities = [];
  projects.forEach((p) => {
    (p.activityHistory || []).forEach((act) => {
      recentActivities.push({
        id: `${p._id}-${act._id || act.date}`,
        date: act.date,
        projectName: p.name,
        text: act.text,
      });
    });
  });
  recentActivities.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const upcomingDeadlines = [
    ...tasks
      .filter((t) => t.status !== 'Completed')
      .map((t) => ({
        id: t._id.toString(),
        title: t.title,
        date: t.dueDate,
        kind: 'Task',
        status: t.priority,
      })),
    ...events
      .filter((e) => e.type === 'Project Deadline' || e.type === 'Client Meeting')
      .map((e) => ({
        id: e._id.toString(),
        title: e.title,
        date: e.date,
        kind: e.type,
        status: e.type,
      })),
  ]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(0, 6);

  const clientNameMap = Object.fromEntries(clients.map((c) => [c._id.toString(), c.companyName]));

  res.status(200).json({
    success: true,
    data: {
      metrics: {
        totalClients: clients.length,
        activeClients,
        totalLeads: leads.length,
        activeProjects,
        completedProjects,
        pendingTasks,
        totalInvoiced,
        pendingPayment,
      },
      monthlyRevenue: Array.from(monthBuckets.values()),
      projectStatusDistribution,
      recentActivities: recentActivities.slice(0, 6),
      upcomingDeadlines,
      recentProjects: projects.slice(0, 4).map((p) => ({
        id: p._id.toString(),
        code: p.code,
        name: p.name,
        clientId: p.clientId?.toString(),
        clientName: clientNameMap[p.clientId?.toString()] || '',
        budget: p.budget,
        progress: p.progress,
        status: p.status,
      })),
      recentClients: clients.slice(0, 4).map((c) => ({
        id: c._id.toString(),
        code: c.code,
        fullName: c.fullName,
        companyName: c.companyName,
        location: c.location,
        status: c.status,
      })),
    },
  });
});
