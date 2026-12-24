import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Kanban, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { tasksService } from '../../services/tasks.service.js';
import { projectsService } from '../../services/projects.service.js';
import { settingsService } from '../../services/settings.service.js';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const EMPTY_TASK = {
  title: '',
  projectId: '',
  assigneeId: '',
  priority: 'Medium',
  status: 'To Do',
  dueDate: new Date().toISOString().slice(0, 10),
  description: '',
};

export function TasksPage() {
  const { dataVersion, notify } = useAgency();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [viewMode, setViewMode] = useState('kanban');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    try {
      const [t, p, u] = await Promise.all([
        tasksService.list(),
        projectsService.list(),
        settingsService.listTeamDirectory(),
      ]);
      setTasks(t);
      setProjects(p);
      setUsers(u);
    } catch (err) {
      notify(err.message || 'Unable to load tasks.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);
  const userMap = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u])), [users]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const okProject = projectFilter === 'All' || t.projectId === projectFilter;
      const okPriority = priorityFilter === 'All' || t.priority === priorityFilter;
      const okStatus = statusFilter === 'All' || t.status === statusFilter;
      const projName = projectMap[t.projectId]?.name || '';
      const okQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        projName.toLowerCase().includes(q);
      return okProject && okPriority && okStatus && okQuery;
    });
  }, [tasks, projectMap, search, projectFilter, priorityFilter, statusFilter]);

  const openCreate = () => {
    setEditingTask(null);
    setForm({
      ...EMPTY_TASK,
      projectId: projects[0]?.id || '',
      assigneeId: users[0]?.id || '',
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setForm({ ...task });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Task title' },
      { key: 'projectId', label: 'Project' },
      { key: 'dueDate', label: 'Due date' },
    ]);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (editingTask) {
        await tasksService.update(editingTask.id, form);
        notify(`Updated task ${form.title}.`);
      } else {
        await tasksService.create(form);
        notify(`Created task ${form.title}.`);
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to save task.', 'error');
    }
  };

  const handleStatusChange = async (taskId, status) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing) return;
    try {
      await tasksService.update(taskId, {
        title: existing.title,
        projectId: existing.projectId,
        assigneeId: existing.assigneeId || null,
        priority: existing.priority,
        status,
        dueDate: existing.dueDate,
        description: existing.description || '',
      });
      notify(`Task ${existing.code || taskId} moved to ${status}.`);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to update task status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await tasksService.remove(deleteTarget.id);
      notify(`Deleted task ${deleteTarget.title}.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to delete task.', 'error');
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-[#A3FF12]">{r.id}</span>,
    },
    {
      key: 'title',
      label: 'Task',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.title}</div>
          <div className="text-xs text-[#9CA3AF]">{projectMap[r.projectId]?.name || r.projectId}</div>
        </div>
      ),
    },
    {
      key: 'assigneeId',
      label: 'Assignee',
      render: (r) => (
        <span className="text-xs text-white/90">{userMap[r.assigneeId]?.name || 'Unassigned'}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (r) => <StatusBadge value={r.priority} />,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.dueDate)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Management"
        subtitle="Coordinate engineering & design deliverables across active agency sprints."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-[#151A17] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </button>
          </>
        }
      />

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title, ID, or project..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {viewMode === 'list' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
          >
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}
      </div>

      {viewMode === 'list' ? (
        <DataTable
          columns={columns}
          data={filteredTasks}
          emptyState={
            <EmptyState
              icon={CheckSquare}
              title="No tasks match your filters"
              description="Create a new task or adjust your project/priority filters."
              actionLabel="Add Task"
              onAction={openCreate}
            />
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {TASK_STATUSES.map((columnStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === columnStatus);
            return (
              <div
                key={columnStatus}
                className="rounded-xl bg-[#151A17] border border-white/[0.08] flex flex-col max-h-[680px]"
              >
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <StatusBadge value={columnStatus} />
                  <span className="text-xs font-mono text-[#9CA3AF]">{colTasks.length}</span>
                </div>
                <div className="p-3 space-y-3 overflow-y-auto flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#9CA3AF]/60 text-center py-8 border border-dashed border-white/10 rounded-lg">
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 rounded-xl bg-[#080B0A] border border-white/[0.08] hover:border-[#A3FF12]/50 transition-colors space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#A3FF12]">{task.id}</span>
                          <StatusBadge value={task.priority} />
                        </div>
                        <div className="text-xs font-semibold text-white leading-snug">{task.title}</div>
                        <div className="text-[11px] text-[#9CA3AF] truncate">
                          {projectMap[task.projectId]?.name || task.projectId}
                        </div>
                        <p className="text-[11px] text-[#9CA3AF]/80 line-clamp-2">{task.description}</p>
                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.06]">
                          <span className="text-white/80">
                            {userMap[task.assigneeId]?.name?.split(' ')[0] || 'Team'}
                          </span>
                          <span className="text-[#9CA3AF]">{formatDate(task.dueDate)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 pt-1">
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className="flex-1 px-2 py-1 rounded bg-[#151A17] border border-white/10 text-[11px] text-white focus:outline-none focus:border-[#A3FF12]"
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openEdit(task)}
                            className="p-1.5 rounded bg-[#151A17] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(task)}
                            className="p-1.5 rounded bg-[#151A17] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTask ? `Edit Task — ${editingTask.id}` : 'Create New Task'}
        subtitle="SPRINT TASK"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Task Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Project" required error={errors.projectId}>
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Assign To (Demo)">
              <select
                value={form.assigneeId}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                className={INPUT_CLASS}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Priority">
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={INPUT_CLASS}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Due Date" required error={errors.dueDate}>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Description">
            <textarea
              rows={3}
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
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              {editingTask ? 'Save Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}" (${deleteTarget?.id})?`}
      />
    </div>
  );
}
