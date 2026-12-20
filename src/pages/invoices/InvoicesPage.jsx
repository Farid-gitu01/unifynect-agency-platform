import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Printer, Receipt, Search, Trash2 } from 'lucide-react';
import { invoicesService } from '../../services/invoices.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { BRAND, INVOICE_STATUSES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { computeInvoiceTotals, formatDate, formatINR } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';
import { UnifynectLogo } from '../../components/ui/UnifynectLogo.jsx';

const createEmptyLineItem = () => ({
  id: `LI-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
  description: '',
  quantity: 1,
  unitPrice: 25000,
});

export function InvoicesPage() {
  const { dataVersion, notify } = useAgency();
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    discount: 0,
    taxRate: 18,
    status: 'Draft',
    lineItems: [createEmptyLineItem()],
    notes: 'Sample GST invoice for demonstration purposes.',
  });
  const [errors, setErrors] = useState({});

  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [inv, cl, prj] = await Promise.all([
      invoicesService.list(),
      clientsService.list(),
      projectsService.list(),
    ]);
    setInvoices(inv);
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
    return invoices.filter((inv) => {
      const clientName = clientMap[inv.clientId]?.companyName || '';
      const okStatus = statusFilter === 'All' || inv.status === statusFilter;
      const okQuery =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.id.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [invoices, clientMap, search, statusFilter]);

  const formTotals = useMemo(
    () => computeInvoiceTotals(form.lineItems, form.discount, form.taxRate),
    [form.lineItems, form.discount, form.taxRate]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      clientId: clients[0]?.id || '',
      projectId: projects[0]?.id || '',
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      discount: 0,
      taxRate: 18,
      status: 'Draft',
      lineItems: [{ ...createEmptyLineItem(), description: 'Website Design & Development Sprint' }],
      notes: 'Sample GST invoice for demonstration purposes.',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (inv) => {
    setEditing(inv);
    setForm({
      ...inv,
      lineItems: inv.lineItems?.length ? inv.lineItems.map((l) => ({ ...l })) : [createEmptyLineItem()],
    });
    setErrors({});
    setFormOpen(true);
  };

  const updateLineItem = (idx, key, value) => {
    setForm((prev) => {
      const next = [...prev.lineItems];
      next[idx] = { ...next[idx], [key]: value };
      return { ...prev, lineItems: next };
    });
  };

  const addLineItem = () => {
    setForm((prev) => ({ ...prev, lineItems: [...prev.lineItems, createEmptyLineItem()] }));
  };

  const removeLineItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      lineItems: prev.lineItems.length > 1 ? prev.lineItems.filter((_, i) => i !== idx) : prev.lineItems,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'clientId', label: 'Client' },
      { key: 'dueDate', label: 'Due date' },
    ]);
    const validItems = form.lineItems.filter((item) => item.description.trim() !== '');
    if (!validItems.length) {
      nextErrors.lineItems = 'At least one line item with a description is required.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      ...form,
      discount: Number(form.discount) || 0,
      taxRate: Number(form.taxRate) || 0,
      lineItems: validItems.map((li) => ({
        ...li,
        quantity: Number(li.quantity) || 1,
        unitPrice: Number(li.unitPrice) || 0,
      })),
    };

    if (editing) {
      await invoicesService.update(editing.id, payload);
      notify(`Updated invoice ${editing.invoiceNumber}.`);
    } else {
      const created = await invoicesService.create(payload);
      notify(`Created invoice ${created.invoiceNumber}.`);
    }
    setFormOpen(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await invoicesService.remove(deleteTarget.id);
    notify(`Deleted invoice ${deleteTarget.invoiceNumber}.`, 'info');
    if (previewInvoice?.id === deleteTarget.id) setPreviewInvoice(null);
    setDeleteTarget(null);
    loadData();
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      sortable: true,
      render: (r) => <span className="font-mono text-xs text-[#A3FF12]">{r.invoiceNumber}</span>,
    },
    {
      key: 'clientId',
      label: 'Client / Project',
      render: (r) => (
        <div>
          <div className="font-medium text-white">{clientMap[r.clientId]?.companyName || r.clientId}</div>
          <div className="text-xs text-[#9CA3AF]">{projectMap[r.projectId]?.name || r.projectId}</div>
        </div>
      ),
    },
    {
      key: 'issueDate',
      label: 'Issued',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.issueDate)}</span>,
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.dueDate)}</span>,
    },
    {
      key: 'total',
      label: 'Total (Incl. GST)',
      sortable: true,
      sortValue: (r) => computeInvoiceTotals(r.lineItems, r.discount, r.taxRate).total,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-white">
          {formatINR(computeInvoiceTotals(r.lineItems, r.discount, r.taxRate).total)}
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
            onClick={() => setPreviewInvoice(r)}
            title="Preview & print invoice"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            title="Edit invoice"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            title="Delete invoice"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const previewTotals = previewInvoice
    ? computeInvoiceTotals(previewInvoice.lineItems, previewInvoice.discount, previewInvoice.taxRate)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoice Management"
        badge="DEMO ONLY"
        subtitle="Create itemized GST demonstration invoices with print-ready preview (no live billing)."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Invoice</span>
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
            placeholder="Search by invoice number or client..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {INVOICE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={(r) => setPreviewInvoice(r)}
        emptyState={
          <EmptyState
            icon={Receipt}
            title="No invoices found"
            description="Create a sample GST invoice for a client project."
            actionLabel="Create Invoice"
            onAction={openCreate}
          />
        }
      />

      {/* Create / Edit Invoice Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Invoice — ${editing.invoiceNumber}` : 'Create Demo Invoice'}
        subtitle="ITEMIZED BILLING"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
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
            <FormField label="Project">
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">General</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Issue Date">
              <input
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className={INPUT_CLASS}
              />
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

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9CA3AF]">Line Items</span>
              <button
                type="button"
                onClick={addLineItem}
                className="text-xs text-[#A3FF12] hover:underline cursor-pointer"
              >
                + Add Line Item
              </button>
            </div>
            {errors.lineItems && <p className="text-xs text-rose-400">{errors.lineItems}</p>}
            <div className="space-y-2">
              {form.lineItems.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                    placeholder="Service / Deliverable description"
                    className={`${INPUT_CLASS} col-span-6`}
                  />
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateLineItem(idx, 'quantity', e.target.value)}
                    placeholder="Qty"
                    className={`${INPUT_CLASS} col-span-2`}
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.unitPrice}
                    onChange={(e) => updateLineItem(idx, 'unitPrice', e.target.value)}
                    placeholder="Unit ₹"
                    className={`${INPUT_CLASS} col-span-3`}
                  />
                  <button
                    type="button"
                    onClick={() => removeLineItem(idx)}
                    className="col-span-1 p-2 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Discount (₹)">
              <input
                type="number"
                min="0"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="GST Rate (Demo %)">
              <input
                type="number"
                min="0"
                max="28"
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {INVOICE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
          </div>

          {/* Live Calculation Summary */}
          <div className="p-3.5 rounded-xl bg-[#080B0A] border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-[#9CA3AF]">Subtotal: </span>
              <span className="font-mono text-white">{formatINR(formTotals.subtotal)}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">Discount: </span>
              <span className="font-mono text-white">-{formatINR(formTotals.discount)}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">GST ({form.taxRate}%): </span>
              <span className="font-mono text-white">{formatINR(formTotals.taxAmount)}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">Total: </span>
              <span className="font-mono text-sm font-bold text-[#A3FF12]">
                {formatINR(formTotals.total)}
              </span>
            </div>
          </div>

          <FormField label="Invoice Notes">
            <textarea
              rows={2}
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
              {editing ? 'Save Invoice' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Print-Friendly Invoice Preview Modal */}
      <Modal
        isOpen={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        title="Invoice Preview (Demo)"
        subtitle={previewInvoice ? previewInvoice.invoiceNumber : ''}
        maxWidth="max-w-3xl"
        footer={
          previewInvoice && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Download PDF (Demo)
            </button>
          )
        }
      >
        {previewInvoice && previewTotals && (
          <div className="print-surface rounded-xl bg-[#080B0A] border border-white/10 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <UnifynectLogo />
                <div className="text-xs text-[#9CA3AF] mt-2">
                  {BRAND.city} &middot; GSTIN: {BRAND.gstin}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-lg font-bold text-white">TAX INVOICE (DEMO)</div>
                <div className="font-mono text-xs text-[#A3FF12] mt-0.5">
                  {previewInvoice.invoiceNumber}
                </div>
                <div className="mt-1.5">
                  <StatusBadge value={previewInvoice.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-mono uppercase text-[#9CA3AF] mb-1">Bill To</div>
                <div className="text-sm font-bold text-white">
                  {clientMap[previewInvoice.clientId]?.companyName || previewInvoice.clientId}
                </div>
                <div className="text-[#9CA3AF]">
                  {clientMap[previewInvoice.clientId]?.fullName} &middot;{' '}
                  {clientMap[previewInvoice.clientId]?.location}
                </div>
                <div className="text-[#9CA3AF]">{clientMap[previewInvoice.clientId]?.email}</div>
              </div>
              <div className="sm:text-right space-y-1">
                <div>
                  <span className="text-[#9CA3AF]">Project: </span>
                  <span className="text-white">
                    {projectMap[previewInvoice.projectId]?.name || 'General'}
                  </span>
                </div>
                <div>
                  <span className="text-[#9CA3AF]">Issue Date: </span>
                  <span className="text-white">{formatDate(previewInvoice.issueDate)}</span>
                </div>
                <div>
                  <span className="text-[#9CA3AF]">Due Date: </span>
                  <span className="text-white">{formatDate(previewInvoice.dueDate)}</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151A17] border-b border-white/10 text-[#9CA3AF] font-mono uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Rate</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {previewInvoice.lineItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 text-white">{item.description}</td>
                      <td className="px-4 py-3 text-right font-mono text-[#9CA3AF]">{item.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono text-[#9CA3AF]">
                        {formatINR(item.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-white">
                        {formatINR((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-full sm:w-64 space-y-2 text-xs">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Subtotal</span>
                  <span className="font-mono text-white">{formatINR(previewTotals.subtotal)}</span>
                </div>
                {previewTotals.discount > 0 && (
                  <div className="flex justify-between text-[#9CA3AF]">
                    <span>Discount</span>
                    <span className="font-mono text-white">-{formatINR(previewTotals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>GST ({previewInvoice.taxRate}% Demo)</span>
                  <span className="font-mono text-white">{formatINR(previewTotals.taxAmount)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/15 text-sm font-bold">
                  <span className="text-white">Total Due</span>
                  <span className="font-mono text-[#A3FF12]">{formatINR(previewTotals.total)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-[11px] text-[#9CA3AF]">
              {previewInvoice.notes} (Simulated invoice layout — no payment gateway or real tax filing attached.)
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Invoice"
        message={`Delete demo invoice ${deleteTarget?.invoiceNumber}?`}
      />
    </div>
  );
}
