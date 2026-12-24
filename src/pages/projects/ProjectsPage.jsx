import { useEffect, useMemo, useState } from 'react';
import { Eye, FolderKanban, LayoutGrid, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { projectsService } from '../../services/projects.service.js';
import { clientsService } from '../../services/clients.service.js';
import { tasksService } from '../../services/tasks.service.js';
import { filesService } from '../../services/files.service.js';
import { PROJECT_STATUSES, SERVICE_CATEGORIES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatFileSize, formatINR } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const EMPTY_PROJECT = {
  name: '',
  clientId: '',
  category: SERVICE_CATEGORIES[0],
  startDate: new Date().toISOString().slice(0, 10),
  deadline: '',
  budget: 150000,
  status: 'Planning',
  progress: 15,
  description: '',
};

export function ProjectsPage() {
  const { dataVersion, notify } = useAgency();
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);

  const [viewMode, setViewMode] = useState('cards');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [errors, setErrors] = useState({});

  const [detailProject, setDetailProject] = useState(null);
  const [activityNote, setActivityNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [p, c, t, f] = await Promise.all([
      projectsService.list(),
      clientsService.list(),
      tasksService.list(),
      filesService.list(),
    ]);
    setProjects(p);
    setClients(c);
    setTasks(t);
    setFiles(f);
    if (detailProject) {
      const refreshed = p.find((item) => item.id === detailProject.id);
      if (refreshed) setDetailProject(refreshed);
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const clientName = clientMap[p.clientId]?.companyName || '';
      const okStatus = statusFilter === 'All' || p.status === statusFilter;
      const okCat = categoryFilter === 'All' || p.category === categoryFilter;
      const okQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q);
      return okStatus && okCat && okQuery;
    });
  }, [projects, clientMap, search, statusFilter, categoryFilter]);

  const openCreate = () => {
    setEditingProject(null);
    setForm({
      ...EMPTY_PROJECT,
      clientId: clients[0]?.id || '',
      startDate: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (project) => {
    setEditingProject(project);
    setForm({ ...project });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'name', label: 'Project name' },
      { key: 'clientId', label: 'Assigned client' },
      { key: 'deadline', label: 'Expected deadline' },
    ]);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      ...form,
      budget: Number(form.budget) || 0,
      progress: Math.max(0, Math.min(100, Number(form.progress) || 0)),
    };

    try {
      if (editingProject) {
        await projectsService.update(editingProject.id, payload);
        notify(`Updated project ${payload.name}.`);
      } else {
        await projectsService.create(payload);
        notify(`Created project ${payload.name}.`);
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to save project.', 'error');
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!detailProject || !activityNote.trim()) return;
    try {
      const updated = await projectsService.addActivity(detailProject.id, activityNote.trim());
      setActivityNote('');
      if (updated) setDetailProject(updated);
      notify('Added activity entry.');
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to log activity.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await projectsService.remove(deleteTarget.id);
      notify(`Deleted project ${deleteTarget.name}.`, 'info');
      if (detailProject?.id === deleteTarget.id) setDetailProject(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to delete project.', 'error');
    }
  };

  const relatedTasks = useMemo(
    () => (detailProject ? tasks.filter((t) => t.projectId === detailProject.id) : []),
    [detailProject, tasks]
  );

  const relatedFiles = useMemo(
    () => (detailProject ? files.filter((f) => f.projectId === detailProject.id) : []),
    [detailProject, files]
  );

  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-[#A3FF12]">{r.code || r.id}</span>,
    },
    {
      key: 'name',
      label: 'Project',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.name}</div>
          <div className="text-xs text-[#9CA3AF]">{clientMap[r.clientId]?.companyName || r.clientId}</div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Service',
      render: (r) => <span className="text-xs text-white/90">{r.category}</span>,
    },
    {
      key: 'budget',
      label: 'Budget',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-white">{formatINR(r.budget)}</span>,
    },
    {
      key: 'progress',
      label: 'Progress',
      sortable: true,
      render: (r) => (
        <div className="w-28 space-y-1">
          <div className="text-[11px] font-mono text-white">{r.progress}%</div>
          <div className="h-1.5 rounded-full bg-[#080B0A] overflow-hidden">
            <div className="h-full bg-[#A3FF12]" style={{ width: `${r.progress}%` }} />
          </div>
        </div>
      ),
    },
    {
      key: 'deadline',
      label: 'Deadline',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.deadline)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailProject(r)}
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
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
        title="Project Management"
        subtitle="Manage client website builds and redesigns across planning, review, and launch."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-[#151A17] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'cards' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'table' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project</span>
            </button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by ID, title, or client company..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Services</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={filteredProjects}
          onRowClick={(r) => setDetailProject(r)}
          emptyState={
            <EmptyState
              icon={FolderKanban}
              title="No projects match your filters"
              description="Create a new website build or adjust your filters."
              actionLabel="Create Project"
              onAction={openCreate}
            />
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects match your filters"
          description="Create a new website build or adjust your filters."
          actionLabel="Create Project"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((proj) => (
            <div
              key={proj.id}
              onClick={() => setDetailProject(proj)}
              className="rounded-xl bg-[#151A17] border border-white/[0.08] hover:border-[#A3FF12]/60 transition-colors p-5 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#A3FF12]">{proj.id}</span>
                  <StatusBadge value={proj.status} />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">{proj.name}</h3>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    {clientMap[proj.clientId]?.companyName || proj.clientId}
                  </div>
                </div>
                <p className="text-xs text-[#9CA3AF] line-clamp-2">{proj.description}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9CA3AF]">Progress</span>
                    <span className="font-mono text-white">{proj.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#080B0A] overflow-hidden">
                    <div className="h-full bg-[#A3FF12]" style={{ width: `${proj.progress}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-white">{formatINR(proj.budget)}</span>
                  <span className="text-[#9CA3AF]">Due {formatDate(proj.deadline)}</span>
                </div>
                <div className="flex items-center justify-between pt-1" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[11px] font-mono text-[#72D92A]">{proj.category}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(proj)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(proj)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProject ? `Edit Project — ${editingProject.id}` : 'Create New Project'}
        subtitle="PROJECT WORKSPACE"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Project Name" required error={errors.name}>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Assign Client" required error={errors.clientId}>
              <select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.id})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Service Category">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLASS}
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Project Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Start Date">
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Expected Deadline" required error={errors.deadline}>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Budget (₹)">
              <input
                type="number"
                min="0"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label={`Completion Progress (${form.progress}%)`}>
              <input
                type="range"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="w-full accent-[#A3FF12] mt-2"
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
              {editingProject ? 'Save Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Project Details Modal */}
      <Modal
        isOpen={Boolean(detailProject)}
        onClose={() => setDetailProject(null)}
        title={detailProject?.name || ''}
        subtitle={detailProject ? `${detailProject.id} • ${detailProject.category}` : ''}
        maxWidth="max-w-3xl"
      >
        {detailProject && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#080B0A] border border-white/[0.08]">
              <div>
                <div className="text-sm font-semibold text-white">
                  {clientMap[detailProject.clientId]?.companyName || detailProject.clientId}
                </div>
                <div className="text-xs text-[#9CA3AF]">
                  {formatDate(detailProject.startDate)} &rarr; {formatDate(detailProject.deadline)} &middot;{' '}
                  <span className="text-[#A3FF12] font-mono">{formatINR(detailProject.budget)}</span>
                </div>
              </div>
              <StatusBadge value={detailProject.status} />
            </div>

            <p className="text-sm text-white/90 leading-relaxed">{detailProject.description}</p>

            {/* Related Tasks */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2">
                Related Tasks ({relatedTasks.length})
              </h4>
              {relatedTasks.length === 0 ? (
                <div className="text-xs text-[#9CA3AF] p-3 rounded-lg bg-[#080B0A] border border-white/[0.06]">
                  No tasks linked yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {relatedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-white">{t.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge value={t.priority} />
                        <StatusBadge value={t.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Project Files */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2">
                Project Files ({relatedFiles.length})
              </h4>
              {relatedFiles.length === 0 ? (
                <div className="text-xs text-[#9CA3AF] p-3 rounded-lg bg-[#080B0A] border border-white/[0.06]">
                  No files attached to this project.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {relatedFiles.map((f) => (
                    <div
                      key={f.id}
                      className="p-2.5 rounded-lg bg-[#080B0A] border border-white/[0.06] text-xs flex items-center justify-between gap-2"
                    >
                      <span className="text-white truncate">{f.name}</span>
                      <span className="font-mono text-[11px] text-[#9CA3AF] shrink-0">
                        {formatFileSize(f.size)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity History */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2">
                Activity History
              </h4>
              <form onSubmit={handleAddActivity} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={activityNote}
                  onChange={(e) => setActivityNote(e.target.value)}
                  placeholder="Log a progress update..."
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Log Update
                </button>
              </form>
              <div className="space-y-2">
                {(detailProject.activityHistory || []).map((act) => (
                  <div
                    key={act.id}
                    className="p-2.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-start justify-between gap-3 text-xs"
                  >
                    <span className="text-white/90">{act.text}</span>
                    <span className="font-mono text-[11px] text-[#9CA3AF] shrink-0">
                      {formatDate(act.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Remove project ${deleteTarget?.name} (${deleteTarget?.id})?`}
      />
    </div>
  );
}
