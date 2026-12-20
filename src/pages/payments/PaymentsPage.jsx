import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Pencil, Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { paymentsService } from '../../services/payments.service.js';
import { invoicesService } from '../../services/invoices.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../../constants/index.js';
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

export function PaymentsPage() {
  const { dataVersion, notify } = useAgency();
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    invoiceId: '',
    clientId: '',
    projectId: '',
    amount: 0,
    paymentDate: new Date().toISOString().slice(0, 10),
    method: PAYMENT_METHODS[0],
    transactionRef: '',
    status: 'Paid (demo)',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [pay, inv, cl, prj] = await Promise.all([
      paymentsService.list(),
      invoicesService.list(),
      clientsService.list(),
      projectsService.list(),
    ]);
    setPayments(pay);
    setInvoices(inv);
    setClients(cl);
    setProjects(prj);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const invoiceMap = useMemo(() => Object.fromEntries(invoices.map((i) => [i.id, i])), [invoices]);
  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const invNum = invoiceMap[p.invoiceId]?.invoiceNumber || '';
      const clientName = clientMap[p.clientId]?.companyName || '';
      const okStatus = statusFilter === 'All' || p.status === statusFilter;
      const okQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.transactionRef.toLowerCase().includes(q) ||
        invNum.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [payments, invoiceMap, clientMap, search, statusFilter]);

  const handleInvoiceChange = (invoiceId) => {
    const inv = invoiceMap[invoiceId];
    if (!inv) {
      setForm((prev) => ({ ...prev, invoiceId }));
      return;
    }
    const { total } = computeInvoiceTotals(inv.lineItems, inv.discount, inv.taxRate);
    setForm((prev) => ({
      ...prev,
      invoiceId,
      clientId: inv.clientId,
      projectId: inv.projectId,
      amount: total,
    }));
  };

  const openCreate = () => {
    setEditing(null);
    const firstInv = invoices[0];
    const total = firstInv
      ? computeInvoiceTotals(firstInv.lineItems, firstInv.discount, firstInv.taxRate).total
      : 0;
    setForm({
      invoiceId: firstInv?.id || '',
      clientId: firstInv?.clientId || '',
      projectId: firstInv?.projectId || '',
      amount: total,
      paymentDate: new Date().toISOString().slice(0, 10),
      method: PAYMENT_METHODS[0],
      transactionRef: `DEMO-TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'Paid (demo)',
      notes: 'Sample payment log entry.',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (pay) => {
    setEditing(pay);
    setForm({ ...pay });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'invoiceId', label: 'Related invoice' },
      { key: 'transactionRef', label: 'Transaction reference' },
    ]);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    const payload = { ...form, amount: Number(form.amount) || 0 };
    if (editing) {
      await paymentsService.update(editing.id, payload);
      notify(`Updated sample payment ${editing.id}.`);
    } else {
      await paymentsService.create(payload);
      notify('Logged sample payment record.');
    }
    setFormOpen(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await paymentsService.remove(deleteTarget.id);
    notify(`Deleted payment record ${deleteTarget.id}.`, 'info');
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
      key: 'invoiceId',
      label: 'Invoice / Client',
      render: (r) => (
        <div>
          <div className="font-mono text-xs text-white">
            {invoiceMap[r.invoiceId]?.invoiceNumber || r.invoiceId}
          </div>
          <div className="text-xs text-[#9CA3AF]">
            {clientMap[r.clientId]?.companyName || r.clientId} &middot;{' '}
            {projectMap[r.projectId]?.name || ''}
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-semibold text-white">{formatINR(r.amount)}</span>,
    },
    {
      key: 'method',
      label: 'Method',
      render: (r) => <span className="text-xs text-[#9CA3AF]">{r.method}</span>,
    },
    {
      key: 'transactionRef',
      label: 'Dummy Ref',
      render: (r) => <span className="font-mono text-xs text-white/80">{r.transactionRef}</span>,
    },
    {
      key: 'paymentDate',
      label: 'Date',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.paymentDate)}</span>,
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
        title="Payment Tracking"
        badge="SAMPLE RECORDS ONLY"
        subtitle="Demonstrates agency payment ledger entries linked to invoices."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Sample Payment</span>
          </button>
        }
      />

      <div className="p-3.5 rounded-xl bg-[#151A17] border border-amber-500/30 flex items-center gap-3 text-xs text-amber-200">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          All records below are <strong>sample/demo ledger entries</strong>. No Razorpay, Stripe, UPI, or banking APIs are integrated in this frontend build.
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by payment ID, invoice #, client, or reference..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Statuses</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        emptyState={
          <EmptyState
            icon={CreditCard}
            title="No payment records found"
            description="Log a sample payment record linked to an existing invoice."
            actionLabel="Log Sample Payment"
            onAction={openCreate}
          />
        }
      />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Sample Payment — ${editing.id}` : 'Log Sample Payment'}
        subtitle="DEMO LEDGER"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Related Invoice" required error={errors.invoiceId}>
            <select
              value={form.invoiceId}
              onChange={(e) => handleInvoiceChange(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Select invoice...</option>
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNumber} — {clientMap[inv.clientId]?.companyName || inv.clientId}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Amount (₹)">
              <input
                type="number"
                min="0"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Payment Date">
              <input
                type="date"
                value={form.paymentDate}
                onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Method (Demo)">
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className={INPUT_CLASS}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Dummy Transaction Reference" required error={errors.transactionRef}>
            <input
              type="text"
              value={form.transactionRef}
              onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField label="Notes">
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
              {editing ? 'Save Record' : 'Log Sample Payment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Sample Payment"
        message={`Delete sample payment record ${deleteTarget?.id}?`}
      />
    </div>
  );
}
