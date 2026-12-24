import { useEffect, useMemo, useState } from 'react';
import { Eye, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, Users } from 'lucide-react';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { BUSINESS_CATEGORIES, CLIENT_STATUSES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatINR } from '../../utils/formatters.js';
import { isValidEmail, isValidIndianPhone, validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const EMPTY_FORM = {
  fullName: '',
  companyName: '',
  email: '',
  phone: '',
  location: '',
  businessCategory: BUSINESS_CATEGORIES[0],
  status: 'Active',
  registrationDate: new Date().toISOString().slice(0, 10),
  notes: '',
};

export function ClientsPage() {
  const { dataVersion, notify } = useAgency();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [detailClient, setDetailClient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [clientList, projectList] = await Promise.all([
      clientsService.list(),
      projectsService.list(),
    ]);
    setClients(clientList);
    setProjects(projectList);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [clients, search, statusFilter]);

  const openAddModal = () => {
    setEditingClient(null);
    setForm({ ...EMPTY_FORM, registrationDate: new Date().toISOString().slice(0, 10) });
    setErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setForm({ ...client });
    setErrors({});
    setFormModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'fullName', label: 'Full name' },
      { key: 'companyName', label: 'Company name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'location', label: 'Location' },
    ]);
    if (form.email && !isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (form.phone && !isValidIndianPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian phone number (e.g. +91 98201 44510).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (editingClient) {
        await clientsService.update(editingClient.id, form);
        notify(`Updated client ${form.companyName}.`);
      } else {
        await clientsService.create(form);
        notify(`Added client ${form.companyName}.`);
      }
      setFormModalOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to save client.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await clientsService.remove(deleteTarget.id);
      notify(`Deleted client ${deleteTarget.companyName}.`, 'info');
      if (detailClient?.id === deleteTarget.id) setDetailClient(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to delete client.', 'error');
    }
  };

  const clientProjects = useMemo(() => {
    if (!detailClient) return [];
    return projects.filter((p) => p.clientId === detailClient.id);
  }, [detailClient, projects]);

  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true,
      render: (row) => <span className="font-mono text-xs text-[#A3FF12]">{row.code || row.id}</span>,
    },
    {
      key: 'companyName',
      label: 'Client / Company',
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-medium text-white">{row.companyName}</div>
          <div className="text-xs text-[#9CA3AF]">{row.fullName}</div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Contact',
      render: (row) => (
        <div className="text-xs">
          <div className="text-white">{row.email}</div>
          <div className="text-[#9CA3AF] font-mono">{row.phone}</div>
        </div>
      ),
    },
    {
      key: 'location',
      label: 'Location',
      sortable: true,
      render: (row) => <span className="text-xs text-[#9CA3AF] block max-w-[140px] truncate">{row.location}</span>,
    },
    {
      key: 'businessCategory',
      label: 'Category',
      sortable: true,
      render: (row) => <span className="text-xs text-white/90 block max-w-[130px] truncate">{row.businessCategory}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge value={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailClient(row)}
            title="View details"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] hover:border-[#A3FF12] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit client"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white hover:border-white/30 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete client"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 hover:border-rose-400/50 cursor-pointer"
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
        title="Client Management (CRM)"
        subtitle="Manage Indian business clients, contact records, and historical project engagements."
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </button>
        }
      />

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client ID, name, company, email, or city..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {CLIENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filteredClients}
        onRowClick={(row) => setDetailClient(row)}
        emptyState={
          <EmptyState
            icon={Users}
            title="No clients match your filters"
            description="Adjust your search query or add a new Indian business client to the CRM."
            actionLabel="Add Client"
            onAction={openAddModal}
          />
        }
      />

      {/* Add / Edit Client Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingClient ? `Edit Client — ${editingClient.id}` : 'Add New Client'}
        subtitle="CRM RECORD"
      >
        <form id="clientForm" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required error={errors.fullName}>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aarav Mehta"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Company Name" required error={errors.companyName}>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="Veda Organics Pvt. Ltd."
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Email Address" required error={errors.email}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="aarav@company.in"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Phone Number" required error={errors.phone}>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98201 44510"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="City / Location" required error={errors.location}>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Mumbai, Maharashtra"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Business Category">
              <select
                value={form.businessCategory}
                onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                className={INPUT_CLASS}
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Client Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Registration Date">
              <input
                type="date"
                value={form.registrationDate}
                onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Notes">
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Engagement context, preferred communication schedule, or key stakeholders..."
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              {editingClient ? 'Save Changes' : 'Create Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Client Details Modal */}
      <Modal
        isOpen={Boolean(detailClient)}
        onClose={() => setDetailClient(null)}
        title={detailClient?.companyName || ''}
        subtitle={detailClient ? `${detailClient.id} • ${detailClient.businessCategory}` : ''}
      >
        {detailClient && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#080B0A] border border-white/[0.08]">
              <div>
                <div className="text-sm font-semibold text-white">{detailClient.fullName}</div>
                <div className="text-xs text-[#9CA3AF]">
                  Registered on {formatDate(detailClient.registrationDate)}
                </div>
              </div>
              <StatusBadge value={detailClient.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#A3FF12] shrink-0" />
                <span className="text-white truncate">{detailClient.email}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#A3FF12] shrink-0" />
                <span className="text-white font-mono">{detailClient.phone}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#A3FF12] shrink-0" />
                <span className="text-white truncate">{detailClient.location}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-1.5">
                Client Notes
              </h4>
              <p className="text-sm text-white/90 bg-[#080B0A] border border-white/[0.06] rounded-lg p-3.5">
                {detailClient.notes || 'No notes recorded.'}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2">
                Project History ({clientProjects.length})
              </h4>
              {clientProjects.length === 0 ? (
                <div className="text-xs text-[#9CA3AF] p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06]">
                  No projects linked to this client yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {clientProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{proj.name}</div>
                        <div className="text-[11px] text-[#9CA3AF]">
                          {proj.category} &middot; {formatINR(proj.budget)} &middot; Due{' '}
                          {formatDate(proj.deadline)}
                        </div>
                      </div>
                      <StatusBadge value={proj.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Client Record"
        message={`Remove ${deleteTarget?.companyName} (${deleteTarget?.id}) from the CRM demo store?`}
      />
    </div>
  );
}
