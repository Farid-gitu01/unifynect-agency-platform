import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, FileText, Pencil, Plus, Printer, Search, Send, Trash2, XCircle } from 'lucide-react';
import { proposalsService } from '../../services/proposals.service.js';
import { clientsService } from '../../services/clients.service.js';
import { leadsService } from '../../services/leads.service.js';
import { projectsService } from '../../services/projects.service.js';
import { PROPOSAL_STATUSES, SERVICE_CATEGORIES } from '../../constants/index.js';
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

const EMPTY_PROPOSAL = {
  title: '',
  clientId: '',
  leadId: '',
  projectId: '',
  servicesIncluded: ['Website Design & Development'],
  scope: '',
  deliverablesText: 'Custom UI/UX Design\nResponsive Frontend Build\nTechnical SEO & Performance QA',
  estimatedBudget: 150000,
  timeline: '8 Weeks',
  terms: '40% advance, 30% staging sign-off, 30% production launch.',
  status: 'Draft',
  createdAtDate: new Date().toISOString().slice(0, 10),
};

export function ProposalsPage() {
  const { dataVersion, notify } = useAgency();
  const [proposals, setProposals] = useState([]);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PROPOSAL);
  const [errors, setErrors] = useState({});

  const [previewProposal, setPreviewProposal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [prp, cl, ld, prj] = await Promise.all([
      proposalsService.list(),
      clientsService.list(),
      leadsService.list(),
      projectsService.list(),
    ]);
    setProposals(prp);
    setClients(cl);
    setLeads(ld);
    setProjects(prj);
    if (previewProposal) {
      const refreshed = prp.find((item) => item.id === previewProposal.id);
      if (refreshed) setPreviewProposal(refreshed);
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const leadMap = useMemo(() => Object.fromEntries(leads.map((l) => [l.id, l])), [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals.filter((p) => {
      const recipient =
        clientMap[p.clientId]?.companyName || leadMap[p.leadId]?.companyName || '';
      const okStatus = statusFilter === 'All' || p.status === statusFilter;
      const okQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        recipient.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [proposals, clientMap, leadMap, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_PROPOSAL,
      clientId: clients[0]?.id || '',
      createdAtDate: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (prp) => {
    setEditing(prp);
    setForm({
      ...prp,
      clientId: prp.clientId || '',
      leadId: prp.leadId || '',
      projectId: prp.projectId || '',
      deliverablesText: (prp.deliverables || []).join('\n'),
    });
    setErrors({});
    setFormOpen(true);
  };

  const toggleService = (svc) => {
    setForm((prev) => {
      const exists = prev.servicesIncluded.includes(svc);
      const next = exists
        ? prev.servicesIncluded.filter((s) => s !== svc)
        : [...prev.servicesIncluded, svc];
      return { ...prev, servicesIncluded: next.length ? next : [svc] };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Proposal title' },
      { key: 'scope', label: 'Project scope' },
    ]);
    if (!form.clientId && !form.leadId) {
      nextErrors.clientId = 'Select either a client or a lead.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      title: form.title,
      clientId: form.clientId || null,
      leadId: form.leadId || null,
      projectId: form.projectId || null,
      servicesIncluded: form.servicesIncluded,
      scope: form.scope,
      deliverables: form.deliverablesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      estimatedBudget: Number(form.estimatedBudget) || 0,
      timeline: form.timeline,
      terms: form.terms,
      status: form.status,
      createdAtDate: form.createdAtDate || new Date().toISOString().slice(0, 10),
    };

    if (editing) {
      await proposalsService.update(editing.id, payload);
      notify(`Updated proposal ${payload.title}.`);
    } else {
      await proposalsService.create(payload);
      notify(`Created proposal ${payload.title}.`);
    }
    setFormOpen(false);
    loadData();
  };

  const simulateStatus = async (proposalId, status) => {
    const existing = proposals.find((p) => p.id === proposalId);
    if (!existing) return;
    const updated = await proposalsService.update(proposalId, {
      title: existing.title,
      clientId: existing.clientId || null,
      leadId: existing.leadId || null,
      projectId: existing.projectId || null,
      servicesIncluded: existing.servicesIncluded,
      scope: existing.scope,
      deliverables: existing.deliverables,
      estimatedBudget: existing.estimatedBudget,
      timeline: existing.timeline,
      terms: existing.terms,
      status,
      createdAtDate: existing.createdAtDate,
    });
    setPreviewProposal(updated);
    notify(`Proposal status updated: ${status}`);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await proposalsService.remove(deleteTarget.id);
    notify(`Deleted proposal ${deleteTarget.id}.`, 'info');
    if (previewProposal?.id === deleteTarget.id) setPreviewProposal(null);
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
      label: 'Proposal',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.title}</div>
          <div className="text-xs text-[#9CA3AF]">
            {clientMap[r.clientId]?.companyName || leadMap[r.leadId]?.companyName || 'Unassigned'}
          </div>
        </div>
      ),
    },
    {
      key: 'estimatedBudget',
      label: 'Est. Budget',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-white">{formatINR(r.estimatedBudget)}</span>,
    },
    {
      key: 'timeline',
      label: 'Timeline',
      render: (r) => <span className="text-xs text-[#9CA3AF]">{r.timeline}</span>,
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
            onClick={() => setPreviewProposal(r)}
            title="Preview proposal"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            title="Edit proposal"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            title="Delete proposal"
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
        title="Proposal Management"
        badge="DEMO WORKFLOW"
        subtitle="Draft, preview, and simulate sending or approving client website proposals."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Proposal</span>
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
            placeholder="Search proposals by title, ID, client, or lead..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {PROPOSAL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={(r) => setPreviewProposal(r)}
        emptyState={
          <EmptyState
            icon={FileText}
            title="No proposals found"
            description="Create a new website proposal for an existing client or qualified lead."
            actionLabel="Create Proposal"
            onAction={openCreate}
          />
        }
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Proposal — ${editing.id}` : 'Create New Proposal'}
        subtitle="PROPOSAL BUILDER"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Proposal Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Client" error={errors.clientId}>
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
            <FormField label="Linked Lead">
              <select
                value={form.leadId}
                onChange={(e) => setForm({ ...form, leadId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>{l.companyName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Linked Project">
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

          <FormField label="Services Included">
            <div className="flex flex-wrap gap-2">
              {SERVICE_CATEGORIES.map((svc) => {
                const active = form.servicesIncluded.includes(svc);
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => toggleService(svc)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-[#A3FF12]/15 border-[#A3FF12] text-[#A3FF12]'
                        : 'bg-[#080B0A] border-white/10 text-[#9CA3AF]'
                    }`}
                  >
                    {svc}
                  </button>
                );
              })}
            </div>
          </FormField>

          <FormField label="Project Scope" required error={errors.scope}>
            <textarea
              rows={2}
              value={form.scope}
              onChange={(e) => setForm({ ...form, scope: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField label="Deliverables (one per line)">
            <textarea
              rows={3}
              value={form.deliverablesText}
              onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Estimated Budget (₹)">
              <input
                type="number"
                min="0"
                value={form.estimatedBudget}
                onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Timeline">
              <input
                type="text"
                value={form.timeline}
                onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {PROPOSAL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Terms & Conditions">
            <textarea
              rows={2}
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
              {editing ? 'Save Proposal' : 'Create Proposal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Proposal Document Preview Modal */}
      <Modal
        isOpen={Boolean(previewProposal)}
        onClose={() => setPreviewProposal(null)}
        title="Proposal Preview"
        subtitle={previewProposal ? `${previewProposal.id} • SIMULATED WORKFLOW ONLY` : ''}
        maxWidth="max-w-3xl"
        footer={
          previewProposal && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => simulateStatus(previewProposal.id, 'Sent (demo)')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Simulate Send
                </button>
                <button
                  type="button"
                  onClick={() => simulateStatus(previewProposal.id, 'Accepted (demo)')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#72D92A]/15 border border-[#72D92A]/35 text-[#72D92A] text-xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Simulate Accept
                </button>
                <button
                  type="button"
                  onClick={() => simulateStatus(previewProposal.id, 'Rejected (demo)')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Simulate Reject
                </button>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Preview
              </button>
            </div>
          )
        }
      >
        {previewProposal && (
          <div className="print-surface rounded-xl bg-[#080B0A] border border-white/10 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <UnifynectLogo />
              <div className="text-right">
                <div className="font-mono text-xs text-[#A3FF12]">{previewProposal.id}</div>
                <div className="text-xs text-[#9CA3AF] mt-1">
                  Created {formatDate(previewProposal.createdAtDate || previewProposal.createdAt)}
                </div>
                <div className="mt-1.5">
                  <StatusBadge value={previewProposal.status} />
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#9CA3AF]">
                Prepared For
              </div>
              <div className="text-base font-bold text-white mt-0.5">
                {clientMap[previewProposal.clientId]?.companyName ||
                  leadMap[previewProposal.leadId]?.companyName ||
                  'Prospective Client'}
              </div>
              <h2 className="font-display text-xl font-bold text-[#A3FF12] mt-3">
                {previewProposal.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Services</div>
                <div className="text-white font-medium mt-0.5">
                  {(previewProposal.servicesIncluded || []).join(', ')}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Estimated Investment</div>
                <div className="font-mono text-base font-bold text-[#A3FF12] mt-0.5">
                  {formatINR(previewProposal.estimatedBudget)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#151A17] border border-white/10">
                <div className="text-[#9CA3AF]">Estimated Timeline</div>
                <div className="text-white font-semibold mt-0.5">{previewProposal.timeline}</div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-1.5">
                Scope Overview
              </h4>
              <p className="text-sm text-white/90 leading-relaxed">{previewProposal.scope}</p>
            </div>

            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2">
                Key Deliverables
              </h4>
              <ul className="space-y-1.5 text-sm text-white/90 list-disc list-inside">
                {(previewProposal.deliverables || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10 text-xs text-[#9CA3AF]">
              <strong className="text-white">Terms &amp; Conditions:</strong> {previewProposal.terms}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Proposal"
        message={`Delete proposal "${deleteTarget?.title}" (${deleteTarget?.id})?`}
      />
    </div>
  );
}
