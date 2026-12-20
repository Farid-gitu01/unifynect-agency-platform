import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { expensesService } from '../../services/expenses.service.js';
import { projectsService } from '../../services/projects.service.js';
import { EXPENSE_CATEGORIES, EXPENSE_STATUSES, PAYMENT_METHODS } from '../../constants/index.js';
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

const CAT_COLORS = ['#A3FF12', '#72D92A', '#38BDF8', '#F59E0B', '#A78BFA', '#FB7185', '#9CA3AF'];

export function ExpensesPage() {
  const { dataVersion, notify } = useAgency();
  const [expenses, setExpenses] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: EXPENSE_CATEGORIES[0],
    amount: 2500,
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: PAYMENT_METHODS[0],
    projectId: '',
    status: 'Paid',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [exp, prj] = await Promise.all([expensesService.list(), projectsService.list()]);
    setExpenses(exp);
    setProjects(prj);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      const okCat = categoryFilter === 'All' || e.category === categoryFilter;
      const okQuery =
        !q ||
        e.id.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q);
      return okCat && okQuery;
    });
  }, [expenses, search, categoryFilter]);

  const totalSpend = useMemo(
    () => filtered.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filtered]
  );

  const monthlyChartData = useMemo(() => {
    const buckets = new Map([
      ['Sep', { month: 'Sep', amount: 0 }],
      ['Oct', { month: 'Oct', amount: 0 }],
      ['Nov', { month: 'Nov', amount: 0 }],
      ['Dec', { month: 'Dec', amount: 0 }],
    ]);
    expenses.forEach((exp) => {
      if (!exp.date) return;
      const m = new Date(exp.date).toLocaleString('en-US', { month: 'short' });
      if (!buckets.has(m)) buckets.set(m, { month: m, amount: 0 });
      buckets.get(m).amount += Number(exp.amount) || 0;
    });
    return Array.from(buckets.values());
  }, [expenses]);

  const categoryChartData = useMemo(() => {
    const totals = {};
    expenses.forEach((exp) => {
      totals[exp.category] = (totals[exp.category] || 0) + (Number(exp.amount) || 0);
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      category: EXPENSE_CATEGORIES[0],
      amount: 2500,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: PAYMENT_METHODS[0],
      projectId: '',
      status: 'Paid',
      description: '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (exp) => {
    setEditing(exp);
    setForm({ ...exp, projectId: exp.projectId || '' });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Expense title' },
      { key: 'date', label: 'Date' },
    ]);
    if (Number(form.amount) <= 0) {
      nextErrors.amount = 'Amount must be greater than ₹0.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    const payload = {
      ...form,
      amount: Number(form.amount) || 0,
      projectId: form.projectId || null,
    };
    if (editing) {
      await expensesService.update(editing.id, payload);
      notify(`Updated expense "${payload.title}".`);
    } else {
      await expensesService.create(payload);
      notify(`Added sample expense "${payload.title}".`);
    }
    setFormOpen(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await expensesService.remove(deleteTarget.id);
    notify(`Removed expense "${deleteTarget.title}".`, 'info');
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
      label: 'Expense',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium text-white">{r.title}</div>
          <div className="text-xs text-[#9CA3AF]">
            {r.projectId ? projectMap[r.projectId]?.name || r.projectId : 'General Agency Overhead'}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (r) => <StatusBadge value={r.category} tone="neutral" />,
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-semibold text-white">{formatINR(r.amount)}</span>,
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (r) => <span className="text-xs text-[#9CA3AF]">{formatDate(r.date)}</span>,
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
        title="Expense Management"
        badge="SAMPLE RECORDS (INR)"
        subtitle={`Track agency software, hosting, domain, marketing, and equipment costs. Filtered total: ${formatINR(totalSpend)}`}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        }
      />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <h2 className="font-display text-base font-bold text-white">Monthly Expense Trend (₹)</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">Sample operational spend over recent months</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080B0A',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                  formatter={(val) => formatINR(val)}
                />
                <Bar dataKey="amount" name="Expense" fill="#A3FF12" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <h2 className="font-display text-base font-bold text-white">Category Breakdown</h2>
          <p className="text-xs text-[#9CA3AF] mb-2">Allocation across expense categories</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={68}
                    paddingAngle={2}
                  >
                    {categoryChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#080B0A',
                      borderColor: 'rgba(255,255,255,0.15)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#FFFFFF',
                    }}
                    formatter={(val) => formatINR(val)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5">
              {categoryChartData.map((cat, idx) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#9CA3AF]">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }}
                    />
                    {cat.name}
                  </span>
                  <span className="font-mono text-white">{formatINR(cat.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expenses by title, ID, or description..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        emptyState={
          <EmptyState
            icon={Wallet}
            title="No expense records found"
            description="Add a sample expense or adjust your category filter."
            actionLabel="Add Expense"
            onAction={openCreate}
          />
        }
      />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Expense — ${editing.id}` : 'Add Sample Expense'}
        subtitle="AGENCY EXPENSE (INR)"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Expense Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLASS}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Amount (₹)" required error={errors.amount}>
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Date" required error={errors.date}>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Payment Method">
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className={INPUT_CLASS}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Associated Project">
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">General Overhead</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {EXPENSE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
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
              {editing ? 'Save Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Expense"
        message={`Remove expense "${deleteTarget?.title}" (${deleteTarget?.id})?`}
      />
    </div>
  );
}
