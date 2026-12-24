import { useEffect, useMemo, useState } from 'react';
import { ArrowRightCircle, Eye, Kanban, List, Pencil, Plus, Search, Target, Trash2 } from 'lucide-react';
import { leadsService } from '../../services/leads.service.js';
import {
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  SERVICE_CATEGORIES,
} from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatINR } from '../../utils/formatters.js';
import { isValidEmail, validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const EMPTY_LEAD = {
  fullName: '',
  companyName: '',
  email: '',
  phone: '',
  location: '',
  serviceInterest: SERVICE_CATEGORIES[0],
  source: LEAD_SOURCES[0],
  priority: 'Medium',
  status: 'New',
  estimatedBudget: 120000,
  followUpDate: new Date().toISOString().slice(0, 10),
  notes: '',
};

export function LeadsPage() {
  const { dataVersion, notify } = useAgency();
  const [leads, setLeads] = useState([]);
  const [viewMode, setViewMode] = useState('pipeline');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [form, setForm] = useState(EMPTY_LEAD);
  const [errors, setErrors] = useState({});

  const [detailLead, setDetailLead] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadLeads = async () => {
    setLeads(await leadsService.list());
  };

  useEffect(() => {
    loadLeads();
  }, [dataVersion]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const okStatus = statusFilter === 'All' || l.status === statusFilter;
      const okPriority = priorityFilter === 'All' || l.priority === priorityFilter;
      const okQuery =
        !q ||
        l.id.toLowerCase().includes(q) ||
        l.fullName.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q);
      return okStatus && okPriority && okQuery;
    });
  }, [leads, search, statusFilter, priorityFilter]);

  const openCreate = () => {
    setEditingLead(null);
    setForm({ ...EMPTY_LEAD, followUpDate: new Date().toISOString().slice(0, 10) });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (lead) => {
    setEditingLead(lead);
    setForm({ ...lead });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'fullName', label: 'Full name' },
      { key: 'companyName', label: 'Company name' },
      { key: 'email', label: 'Email' },
    ]);
    if (form.email && !isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      const payload = { ...form, estimatedBudget: Number(form.estimatedBudget) || 0 };
      if (editingLead) {
        await leadsService.update(editingLead.id, payload);
        notify(`Updated lead ${payload.companyName}.`);
      } else {
        await leadsService.create(payload);
        notify(`Added lead ${payload.companyName}.`);
      }
      setFormOpen(false);
      loadLeads();
    } catch (err) {
      notify(err.message || 'Unable to save lead.', 'error');
    }
  };

  const handleStatusChange = async (leadId, status) => {
    const existing = leads.find((l) => l.id === leadId);
    if (!existing) return;
    try {
      await leadsService.update(leadId, {
        fullName: existing.fullName,
        companyName: existing.companyName,
        email: existing.email,
        phone: existing.phone || '',
        location: existing.location || '',
        serviceInterest: existing.serviceInterest,
        source: existing.source,
        priority: existing.priority,
        status,
        estimatedBudget: existing.estimatedBudget,
        followUpDate: existing.followUpDate || '',
        notes: existing.notes || '',
      });
      notify(`Lead ${existing.code || leadId} moved to ${status}.`);
      loadLeads();
    } catch (err) {
      notify(err.message || 'Unable to update lead stage.', 'error');
    }
  };

  const handleConvertToClient = async (lead) => {
    try {
      const { client } = await leadsService.convertToClient(lead.id);
      notify(`Converted ${lead.companyName} into Client ${client.code || client.id}!`);
      setDetailLead(null);
      loadLeads();
    } catch (err) {
      notify(err.message || 'Unable to convert lead.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await leadsService.remove(deleteTarget.id);
      notify(`Removed lead ${deleteTarget.companyName}.`, 'info');
      if (detailLead?.id === deleteTarget.id) setDetailLead(null);
      setDeleteTarget(null);
      loadLeads();
    } catch (err) {
      notify(err.message || 'Unable to delete lead.', 'error');
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-[#A3FF12]">{r.code || r.id}</span>,
    },
    {
      key: 'companyName',
      label: 'Lead / Company',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.companyName}</div>
          <div className="text-xs text-[#9CA3AF]">{r.fullName}</div>
        </div>
      ),
    },
    {
      key: 'serviceInterest',
      label: 'Service',
      render: (r) => <span className="text-xs text-white/90">{r.serviceInterest}</span>,
    },
    {
      key: 'estimatedBudget',
      label: 'Est. Budget',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-white">{formatINR(r.estimatedBudget)}</span>,
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (r) => <StatusBadge value={r.priority} />,
    },
    {
      key: 'status',
      label: 'Stage',
      sortable: true,
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: 'followUpDate',
      label: 'Follow-up',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.followUpDate)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailLead(r)}
            title="Inspect lead"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            title="Edit lead"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {r.status !== 'Converted' && (
            <button
              type="button"
              onClick={() => handleConvertToClient(r)}
              title="Convert lead to client (Demo)"
              className="p-1.5 rounded-lg bg-[#A3FF12]/12 border border-[#A3FF12]/35 text-[#A3FF12] hover:bg-[#A3FF12] hover:text-[#080B0A] cursor-pointer"
            >
              <ArrowRightCircle className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            title="Delete lead"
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
        title="Lead Management"
        subtitle="Track prospective web design and redesign inquiries through the agency pipeline."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-[#151A17] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('pipeline')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'pipeline' ? 'bg-[#A3FF12] text-[#080B0A] font-bold' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Pipeline</span>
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
              <span>Add Lead</span>
            </button>
          </>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by company, contact name, or source..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Stages</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Priorities</option>
          {LEAD_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={filteredLeads}
          onRowClick={(r) => setDetailLead(r)}
          emptyState={
            <EmptyState
              icon={Target}
              title="No leads found"
              description="Adjust your filters or add a new lead inquiry."
              actionLabel="Add Lead"
              onAction={openCreate}
            />
          }
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {LEAD_STATUSES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage);
            return (
              <div
                key={stage}
                className="w-72 shrink-0 rounded-xl bg-[#151A17] border border-white/[0.08] flex flex-col max-h-[680px]"
              >
                <div className="px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <StatusBadge value={stage} />
                  <span className="text-xs font-mono text-[#9CA3AF]">{stageLeads.length}</span>
                </div>
                <div className="p-3 space-y-3 overflow-y-auto flex-1">
                  {stageLeads.length === 0 ? (
                    <div className="text-xs text-[#9CA3AF]/60 text-center py-6 border border-dashed border-white/10 rounded-lg">
                      No leads in {stage}
                    </div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => setDetailLead(lead)}
                        className="p-3.5 rounded-xl bg-[#080B0A] border border-white/[0.08] hover:border-[#A3FF12]/60 transition-colors cursor-pointer space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-white">{lead.companyName}</div>
                            <div className="text-[11px] text-[#9CA3AF]">{lead.fullName}</div>
                          </div>
                          <StatusBadge value={lead.priority} />
                        </div>

                        <div className="text-[11px] text-[#9CA3AF]">{lead.serviceInterest}</div>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-white/[0.06]">
                          <span className="font-mono font-semibold text-[#A3FF12]">
                            {formatINR(lead.estimatedBudget)}
                          </span>
                          <span className="text-[10px] text-[#9CA3AF]">
                            Due {formatDate(lead.followUpDate)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                            className="flex-1 px-2 py-1 rounded bg-[#151A17] border border-white/10 text-[11px] text-white focus:outline-none focus:border-[#A3FF12]"
                          >
                            {LEAD_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          {lead.status !== 'Converted' && (
                            <button
                              type="button"
                              onClick={() => handleConvertToClient(lead)}
                              title="Convert to Client"
                              className="px-2 py-1 rounded bg-[#A3FF12]/15 border border-[#A3FF12]/35 text-[10px] font-bold text-[#A3FF12] hover:bg-[#A3FF12] hover:text-[#080B0A] cursor-pointer"
                            >
                              Convert
                            </button>
                          )}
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

      {/* Add / Edit Lead Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingLead ? `Edit Lead — ${editingLead.id}` : 'Add New Lead'}
        subtitle="LEAD PIPELINE"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required error={errors.fullName}>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Company Name" required error={errors.companyName}>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Email" required error={errors.email}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Phone">
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98452 10394"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="City / Location">
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Service Interest">
              <select
                value={form.serviceInterest}
                onChange={(e) => setForm({ ...form, serviceInterest: e.target.value })}
                className={INPUT_CLASS}
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Lead Source">
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className={INPUT_CLASS}
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Priority">
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={INPUT_CLASS}
              >
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Stage">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Estimated Budget (₹)">
              <input
                type="number"
                min="0"
                value={form.estimatedBudget}
                onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Follow-up Date">
              <input
                type="date"
                value={form.followUpDate}
                onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Notes">
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              {editingLead ? 'Save Lead' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lead Details Modal */}
      <Modal
        isOpen={Boolean(detailLead)}
        onClose={() => setDetailLead(null)}
        title={detailLead?.companyName || ''}
        subtitle={detailLead ? `${detailLead.id} • ${detailLead.source}` : ''}
        footer={
          detailLead && (
            <>
              <button
                type="button"
                onClick={() => {
                  const target = detailLead;
                  setDetailLead(null);
                  openEdit(target);
                }}
                className="px-4 py-2 rounded-lg bg-[#151A17] border border-white/15 text-xs text-white cursor-pointer"
              >
                Edit Lead
              </button>
              {detailLead.status !== 'Converted' && (
                <button
                  type="button"
                  onClick={() => handleConvertToClient(detailLead)}
                  className="px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Convert to Client (Demo)
                </button>
              )}
            </>
          )
        }
      >
        {detailLead && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl bg-[#080B0A] border border-white/[0.08]">
              <div>
                <div className="font-semibold text-white">{detailLead.fullName}</div>
                <div className="text-xs text-[#9CA3AF]">
                  {detailLead.email} &middot; {detailLead.phone || 'No phone'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={detailLead.priority} />
                <StatusBadge value={detailLead.status} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06]">
                <div className="text-[#9CA3AF]">Estimated Budget</div>
                <div className="font-mono text-base font-bold text-[#A3FF12] mt-0.5">
                  {formatINR(detailLead.estimatedBudget)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06]">
                <div className="text-[#9CA3AF]">Follow-up Date</div>
                <div className="font-mono text-sm font-semibold text-white mt-1">
                  {formatDate(detailLead.followUpDate)}
                </div>
              </div>
            </div>

            {detailLead.convertedClientId && (
              <div className="p-3 rounded-lg bg-[#72D92A]/10 border border-[#72D92A]/30 text-xs text-[#72D92A]">
                Converted to Client ID: <span className="font-mono font-bold">{detailLead.convertedClientId}</span>
              </div>
            )}

            <div>
              <div className="text-xs font-mono uppercase text-[#9CA3AF] mb-1">Discovery Notes</div>
              <p className="text-xs text-white/90 bg-[#080B0A] border border-white/[0.06] rounded-lg p-3.5 leading-relaxed">
                {detailLead.notes || 'No notes recorded.'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message={`Delete lead ${deleteTarget?.companyName} (${deleteTarget?.id})?`}
      />
    </div>
  );
}
