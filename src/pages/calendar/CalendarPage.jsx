import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { calendarService } from '../../services/calendar.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { EVENT_TYPES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const { dataVersion, notify } = useAgency();
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [viewMode, setViewMode] = useState('month');
  const [cursorDate, setCursorDate] = useState(new Date(2026, 11, 20)); // Dec 2026 matching seed events

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    type: EVENT_TYPES[0],
    date: '2026-12-22',
    time: '11:00',
    clientId: '',
    projectId: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [ev, cl, prj] = await Promise.all([
      calendarService.list(),
      clientsService.list(),
      projectsService.list(),
    ]);
    setEvents(ev);
    setClients(cl);
    setProjects(prj);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const monthDays = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return {
        label: WEEKDAYS[d.getDay()],
        day: d.getDate(),
        iso,
      };
    });
  }, [cursorDate]);

  const eventsByDate = useMemo(() => {
    const map = {};
    events.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [events]);

  const upcomingEvents = useMemo(
    () => [...events].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [events]
  );

  const openCreate = (presetDate = '2026-12-22') => {
    setEditing(null);
    setForm({
      title: '',
      type: EVENT_TYPES[0],
      date: presetDate,
      time: '11:00',
      clientId: '',
      projectId: '',
      description: '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (ev) => {
    setEditing(ev);
    setForm({ ...ev, clientId: ev.clientId || '', projectId: ev.projectId || '' });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Meeting / event title' },
      { key: 'date', label: 'Date' },
    ]);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    const payload = {
      ...form,
      clientId: form.clientId || null,
      projectId: form.projectId || null,
    };
    if (editing) {
      await calendarService.update(editing.id, payload);
      notify(`Updated event "${payload.title}".`);
    } else {
      await calendarService.create(payload);
      notify(`Scheduled event "${payload.title}".`);
    }
    setFormOpen(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await calendarService.remove(deleteTarget.id);
    notify(`Deleted event "${deleteTarget.title}".`, 'info');
    setDeleteTarget(null);
    loadData();
  };

  const stepPeriod = (dir) => {
    const next = new Date(cursorDate);
    if (viewMode === 'month') next.setMonth(next.getMonth() + dir);
    else next.setDate(next.getDate() + dir * 7);
    setCursorDate(next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar & Scheduling"
        badge="LOCAL DEMO"
        subtitle="Manage client meetings, follow-ups, and project deadlines (local state, no Google Calendar)."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-[#151A17] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'month' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'week' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                Weekly
              </button>
            </div>
            <button
              type="button"
              onClick={() => openCreate()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-8 rounded-xl bg-[#151A17] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#A3FF12]" />
              <h2 className="font-display text-base font-bold text-white">
                {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepPeriod(-1)}
                className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date(2026, 11, 20))}
                className="px-2.5 py-1 rounded-lg bg-[#080B0A] border border-white/10 text-xs text-white hover:border-[#A3FF12] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => stepPeriod(1)}
                className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'month' ? (
            <div>
              <div className="grid grid-cols-7 border-b border-white/[0.08] bg-[#0E1210]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-[11px] font-mono uppercase text-[#9CA3AF]"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthDays.map((cell, idx) => {
                  const dayEvents = cell ? eventsByDate[cell.iso] || [] : [];
                  return (
                    <div
                      key={idx}
                      onClick={() => cell && openCreate(cell.iso)}
                      className={`min-h-[96px] p-2 border-r border-b border-white/[0.06] ${
                        cell ? 'hover:bg-white/[0.02] cursor-pointer' : 'bg-[#080B0A]/40'
                      }`}
                    >
                      {cell && (
                        <>
                          <div className="text-[11px] font-mono text-[#9CA3AF] mb-1">{cell.day}</div>
                          <div className="space-y-1">
                            {dayEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEdit(ev);
                                }}
                                className={`w-full px-1.5 py-0.5 rounded text-left text-[10px] truncate block cursor-pointer ${
                                  ev.type === 'Project Deadline'
                                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                                    : 'bg-[#A3FF12]/15 text-[#A3FF12] border border-[#A3FF12]/30'
                                }`}
                              >
                                {ev.time} {ev.title}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
              {weekDays.map((day) => {
                const dayEvents = eventsByDate[day.iso] || [];
                return (
                  <div key={day.iso} className="p-3 min-h-[260px] space-y-2">
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                      <span className="text-[11px] font-mono text-[#9CA3AF]">{day.label}</span>
                      <span className="text-xs font-bold text-white">{day.day}</span>
                    </div>
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        onClick={() => openEdit(ev)}
                        className="p-2 rounded-lg bg-[#080B0A] border border-white/10 hover:border-[#A3FF12] cursor-pointer space-y-1"
                      >
                        <div className="text-[10px] font-mono text-[#A3FF12]">{ev.time}</div>
                        <div className="text-xs font-medium text-white leading-snug">{ev.title}</div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Events & Deadlines Sidebar */}
        <div className="xl:col-span-4 rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            Upcoming Events &amp; Deadlines
          </h2>
          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl bg-[#080B0A] border border-white/[0.06] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-white">{ev.title}</div>
                    <div className="text-[11px] font-mono text-[#A3FF12] mt-0.5">
                      {formatDate(ev.date)} &middot; {ev.time}
                    </div>
                  </div>
                  <StatusBadge
                    value={ev.type}
                    tone={ev.type === 'Project Deadline' ? 'red' : 'electric'}
                  />
                </div>
                {(ev.clientId || ev.projectId) && (
                  <div className="text-[11px] text-[#9CA3AF]">
                    {clientMap[ev.clientId]?.companyName || ''}{' '}
                    {projectMap[ev.projectId]?.name ? `• ${projectMap[ev.projectId].name}` : ''}
                  </div>
                )}
                {ev.description && (
                  <p className="text-[11px] text-[#9CA3AF]/90">{ev.description}</p>
                )}
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="p-1.5 rounded bg-[#151A17] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    className="p-1.5 rounded bg-[#151A17] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Event — ${editing.id}` : 'Schedule New Event'}
        subtitle="CALENDAR EVENT"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Meeting / Event Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Event Type">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={INPUT_CLASS}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Date" required error={errors.date}>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Time">
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Associated Client">
              <select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Associated Project">
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Description">
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {editing ? 'Save Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Calendar Event"
        message={`Remove "${deleteTarget?.title}" from schedule?`}
      />
    </div>
  );
}
