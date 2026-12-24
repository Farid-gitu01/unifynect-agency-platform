import { Invoice } from '../models/Invoice.model.js';
import { Task } from '../models/Task.model.js';
import { CalendarEvent } from '../models/CalendarEvent.model.js';
import { Contract } from '../models/Contract.model.js';
import { Notification } from '../models/Notification.model.js';

function formatLocalDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateWindow(now = new Date()) {
  const today = formatLocalDate(now);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = formatLocalDate(tomorrowDate);
  return { today, tomorrow };
}

async function createNotificationOnce({ dedupeKey, targetRoles, title, detail, path }) {
  const result = await Notification.updateOne(
    { dedupeKey },
    {
      $setOnInsert: {
        dedupeKey,
        targetRoles,
        title,
        detail,
        path,
        unread: true,
      },
    },
    { upsert: true }
  );
  return result.upsertedCount > 0;
}

/**
 * Flags unpaid invoices past dueDate as Overdue and emits a deduplicated notification.
 */
export async function runOverdueInvoiceSweep(now = new Date()) {
  const { today } = getDateWindow(now);
  const overdueCandidates = await Invoice.find({
    status: { $in: ['Sent (demo)', 'Partially Paid (demo)'] },
    dueDate: { $lt: today },
  })
    .select('_id invoiceNumber dueDate')
    .lean();

  let updatedCount = 0;
  let notificationsCreated = 0;

  for (const inv of overdueCandidates) {
    const res = await Invoice.updateOne(
      { _id: inv._id, status: { $in: ['Sent (demo)', 'Partially Paid (demo)'] } },
      { $set: { status: 'Overdue' } }
    );
    if (res.modifiedCount > 0) updatedCount += 1;

    const created = await createNotificationOnce({
      dedupeKey: `overdue-invoice:${inv._id}:${today}`,
      targetRoles: ['Admin', 'Manager'],
      title: `Invoice ${inv.invoiceNumber} Overdue`,
      detail: `Invoice ${inv.invoiceNumber} passed its due date (${inv.dueDate}).`,
      path: '/invoices',
    });
    if (created) notificationsCreated += 1;
  }

  return {
    scanned: overdueCandidates.length,
    updatedInvoices: updatedCount,
    notificationsCreated,
  };
}

/**
 * Creates deduplicated reminders for Tasks and CalendarEvents due today or tomorrow.
 */
export async function runUpcomingDeadlineReminders(now = new Date()) {
  const { today, tomorrow } = getDateWindow(now);

  const [tasks, events] = await Promise.all([
    Task.find({
      status: { $ne: 'Completed' },
      dueDate: { $in: [today, tomorrow] },
    })
      .select('_id code title dueDate priority')
      .lean(),
    CalendarEvent.find({
      date: { $in: [today, tomorrow] },
      type: { $in: ['Client Meeting', 'Project Deadline', 'Follow-up'] },
    })
      .select('_id code title date time type')
      .lean(),
  ]);

  let notificationsCreated = 0;

  for (const task of tasks) {
    const created = await createNotificationOnce({
      dedupeKey: `task-due:${task._id}:${task.dueDate}`,
      targetRoles: ['Admin', 'Manager', 'Developer', 'Staff'],
      title: `Task Due ${task.dueDate === today ? 'Today' : 'Tomorrow'}: ${task.code}`,
      detail: `${task.title} (${task.priority} priority) is due on ${task.dueDate}.`,
      path: '/tasks',
    });
    if (created) notificationsCreated += 1;
  }

  for (const evt of events) {
    const created = await createNotificationOnce({
      dedupeKey: `calendar-due:${evt._id}:${evt.date}`,
      targetRoles: ['Admin', 'Manager', 'Developer', 'Staff'],
      title: `${evt.type} ${evt.date === today ? 'Today' : 'Tomorrow'}`,
      detail: `${evt.title} scheduled for ${evt.date}${evt.time ? ` at ${evt.time}` : ''}.`,
      path: '/calendar',
    });
    if (created) notificationsCreated += 1;
  }

  return {
    upcomingTasks: tasks.length,
    upcomingEvents: events.length,
    notificationsCreated,
  };
}

/**
 * Transitions Active / Pending Signature contracts past endDate to Expired.
 */
export async function runExpiredContractSweep(now = new Date()) {
  const { today } = getDateWindow(now);
  const candidates = await Contract.find({
    status: { $in: ['Pending Signature', 'Active'] },
    endDate: { $lt: today },
  })
    .select('_id code title endDate')
    .lean();

  let updatedContracts = 0;
  let notificationsCreated = 0;

  for (const ctr of candidates) {
    const res = await Contract.updateOne(
      { _id: ctr._id, status: { $in: ['Pending Signature', 'Active'] } },
      { $set: { status: 'Expired' } }
    );
    if (res.modifiedCount > 0) updatedContracts += 1;

    const created = await createNotificationOnce({
      dedupeKey: `expired-contract:${ctr._id}:${today}`,
      targetRoles: ['Admin', 'Manager'],
      title: `Contract ${ctr.code} Expired`,
      detail: `${ctr.title} passed its end date (${ctr.endDate}).`,
      path: '/contracts',
    });
    if (created) notificationsCreated += 1;
  }

  return {
    scanned: candidates.length,
    updatedContracts,
    notificationsCreated,
  };
}

export const JOB_REGISTRY = Object.freeze({
  'overdue-invoice-sweep': runOverdueInvoiceSweep,
  'upcoming-deadline-reminders': runUpcomingDeadlineReminders,
  'expired-contract-sweep': runExpiredContractSweep,
});
