import { useEffect, useMemo, useState } from 'react';
import { Eye, FileSignature, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { contractsService } from '../../services/contracts.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { CONTRACT_STATUSES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatINR } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';
import { UnifynectLogo } from '../../components/ui/UnifynectLogo.jsx';

const EMPTY_CONTRACT = {
  title: '',
  clientId: '',
  projectId: '',
  value: 150000,
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  status: 'Draft',
  terms:
    'Sample Statement of Work covering web design & development deliverables, milestone schedule, and mutual confidentiality.',
};

export function ContractsPage() {
  const { dataVersion, notify } = useAgency();
  const [contracts, setContracts] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CONTRACT);
  const [errors, setErrors] = useState({});

  const [previewContract, setPreviewContract] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [ctr, cl, prj] = await Promise.all([
      contractsService.list(),
      clientsService.list(),
      projectsService.list(),
    ]);
    setContracts(ctr);
    setClients(cl);
    setProjects(prj);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      const clientName = clientMap[c.clientId]?.companyName || '';
      const okStatus = statusFilter === 'All' || c.status === statusFilter;
      const okQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [contracts, clientMap, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_CONTRACT,
      clientId: clients[0]?.id || '',
      projectId: projects[0]?.id || '',
      startDate: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (ctr) => {
    setEditing(ctr);
    setForm({ ...ctr });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Contract title' },
      { key: 'clientId', label: 'Client' },
      { key: 'endDate', label: 'End date' },
    ]);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = { ...form, value: Number(form.value) || 0 };
    if (editing) {
      await contractsService.update(editing.id, payload);
      notify(`Updated contract ${payload.title}.`);
    } else {
      await contractsService.create(payload);
      notify(`Created contract ${payload.title}.`);
    }
    setFormOpen(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await contractsService.remove(deleteTarget.id);
    notify(`Deleted contract ${deleteTarget.id}.`, 'info');
    if (previewContract?.id === deleteTarget.id) setPreviewContract(null);
    setDeleteTarget(null);
    loadData();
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
      label: 'Contract',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.title}</div>
          <div className="text-xs text-[#9CA3AF]">
            {clientMap[r.clientId]?.companyName || r.clientId}
          </div>
        </div>
      ),
    },
    {
      key: 'projectId',
      label: 'Project',
      render: (r) => (
        <span className="text-xs text-[#9CA3AF]">{projectMap[r.projectId]?.name || r.projectId}</span>
      ),
    },
    {
      key: 'value',
      label: 'Contract Value',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-white">{formatINR(r.value)}</span>,
    },
    {
      key: 'endDate',
      label: 'Term',
      render: (r) => (
        <span className="text-xs text-[#9CA3AF]">
          {formatDate(r.startDate)} &rarr; {formatDate(r.endDate)}
        </span>
      ),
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
            onClick={() => setPreviewContract(r)}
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
        title="Contract Management"
        badge="NON-BINDING DEMO"
        subtitle="Organize Statements of Work and service agreements (document preview only, no e-signature)."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Contract</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contracts by ID, title, or client..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {CONTRACT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={(r) => setPreviewContract(r)}
        emptyState={
          <EmptyState
            icon={FileSignature}
            title="No contracts found"
            description="Create a new Statement of Work draft for an agency project."
            actionLabel="Create Contract"
            onAction={openCreate}
          />
        }
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Contract — ${editing.id}` : 'Create New Contract'}
        subtitle="CONTRACT DRAFT"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Contract Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Client" required error={errors.clientId}>
              <select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select client...</option>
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
            <FormField label="Contract Value (₹)">
              <input
                type="number"
                min="0"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {CONTRACT_STATUSES.map((s) => (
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
            <FormField label="End Date" required error={errors.endDate}>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Contract Terms">
            <textarea
              rows={4}
              value={form.terms}
              onChange={(e) => setForm({ ...form, terms: e.target.value })}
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
              {editing ? 'Save Contract' : 'Create Contract'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contract Preview Modal */}
      <Modal
        isOpen={Boolean(previewContract)}
        onClose={() => setPreviewContract(null)}
        title="Contract Document Preview"
        subtitle={previewContract ? `${previewContract.id} • SAMPLE DOCUMENT PREVIEW` : ''}
        maxWidth="max-w-3xl"
        footer={
          previewContract && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Preview
            </button>
          )
        }
      >
        {previewContract && (
          <div className="print-surface rounded-xl bg-[#080B0A] border border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <UnifynectLogo />
              <div className="text-right">
                <div className="font-mono text-xs text-[#A3FF12]">{previewContract.id}</div>
                <div className="mt-1">
                  <StatusBadge value={previewContract.status} />
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              Demonstration Preview Only — No legally binding electronic signature workflow is implemented in this frontend demo.
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-white">{previewContract.title}</h2>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Between <strong>UNIFYNECT Studio</strong> and{' '}
                <strong>{clientMap[previewContract.clientId]?.companyName || previewContract.clientId}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Project</div>
                <div className="text-white font-medium mt-0.5">
                  {projectMap[previewContract.projectId]?.name || 'General Retainer'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Agreement Value</div>
                <div className="font-mono text-base font-bold text-[#A3FF12] mt-0.5">
                  {formatINR(previewContract.value)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Effective Term</div>
                <div className="text-white mt-0.5">
                  {formatDate(previewContract.startDate)} &ndash; {formatDate(previewContract.endDate)}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-1.5">
                Terms &amp; Statement of Work
              </h4>
              <p className="text-sm text-white/90 leading-relaxed whitespace-pre-line">
                {previewContract.terms}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Contract"
        message={`Delete contract "${deleteTarget?.title}" (${deleteTarget?.id})?`}
      />
    </div>
  );
}
