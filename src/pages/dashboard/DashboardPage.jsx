import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Target,
  FolderKanban,
  CheckSquare,
  IndianRupee,
  Clock,
  ArrowUpRight,
  CalendarClock,
  Activity,
} from 'lucide-react';
import { clientsService } from '../../services/clients.service.js';
import { leadsService } from '../../services/leads.service.js';
import { projectsService } from '../../services/projects.service.js';
import { tasksService } from '../../services/tasks.service.js';
import { invoicesService } from '../../services/invoices.service.js';
import { paymentsService } from '../../services/payments.service.js';
import { calendarService } from '../../services/calendar.service.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { computeInvoiceTotals, formatDate, formatINR } from '../../utils/formatters.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const PIE_COLORS = ['#A3FF12', '#72D92A', '#38BDF8', '#F59E0B', '#A78BFA', '#F43F5E'];

export function DashboardPage() {
  const { dataVersion } = useAgency();
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState({
    clients: [],
    leads: [],
    projects: [],
    tasks: [],
    invoices: [],
    payments: [],
    events: [],
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [clients, leads, projects, tasks, invoices, payments, events] = await Promise.all([
        clientsService.list(),
        leadsService.list(),
        projectsService.list(),
        tasksService.list(),
        invoicesService.list(),
        paymentsService.list(),
        calendarService.list(),
      ]);
      if (active) {
        setSnapshot({ clients, leads, projects, tasks, invoices, payments, events });
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const metrics = useMemo(() => {
    const { clients, leads, projects, tasks, invoices, payments } = snapshot;
    const activeClients = clients.filter((c) => c.status === 'Active').length;
    const activeProjects = projects.filter((p) =>
      ['Planning', 'In Progress', 'Review', 'On Hold'].includes(p.status)
    ).length;
    const completedProjects = projects.filter((p) => p.status === 'Completed').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;

    const validInvoices = invoices.filter((inv) => inv.status !== 'Cancelled');
    const totalInvoiced = validInvoices.reduce((sum, inv) => {
      const { total } = computeInvoiceTotals(inv.lineItems, inv.discount, inv.taxRate);
      return sum + total;
    }, 0);

    const totalCollected = payments
      .filter((pay) => pay.status === 'Paid (demo)')
      .reduce((sum, pay) => sum + (Number(pay.amount) || 0), 0);

    const pendingPayment = Math.max(0, totalInvoiced - totalCollected);

    return {
      totalClients: clients.length,
      activeClients,
      totalLeads: leads.length,
      activeProjects,
      completedProjects,
      pendingTasks,
      totalInvoiced,
      pendingPayment,
    };
  }, [snapshot]);

  const monthlyRevenueData = useMemo(() => {
    const buckets = new Map();
    const monthLabels = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    monthLabels.forEach((m) => buckets.set(m, { month: m, invoiced: 0, collected: 0 }));

    snapshot.invoices.forEach((inv) => {
      if (inv.status === 'Cancelled' || !inv.issueDate) return;
      const monthName = new Date(inv.issueDate).toLocaleString('en-US', { month: 'short' });
      const { total } = computeInvoiceTotals(inv.lineItems, inv.discount, inv.taxRate);
      if (!buckets.has(monthName)) buckets.set(monthName, { month: monthName, invoiced: 0, collected: 0 });
      buckets.get(monthName).invoiced += total;
    });

    snapshot.payments.forEach((pay) => {
      if (pay.status !== 'Paid (demo)' || !pay.paymentDate) return;
      const monthName = new Date(pay.paymentDate).toLocaleString('en-US', { month: 'short' });
      if (!buckets.has(monthName)) buckets.set(monthName, { month: monthName, invoiced: 0, collected: 0 });
      buckets.get(monthName).collected += Number(pay.amount) || 0;
    });

    return Array.from(buckets.values());
  }, [snapshot.invoices, snapshot.payments]);

  const projectStatusData = useMemo(() => {
    const counts = {};
    snapshot.projects.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [snapshot.projects]);

  const recentActivities = useMemo(() => {
    const list = [];
    snapshot.projects.forEach((p) => {
      (p.activityHistory || []).forEach((act) => {
        list.push({
          id: `${p.id}-${act.id}`,
          date: act.date,
          projectName: p.name,
          text: act.text,
        });
      });
    });
    return list.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
  }, [snapshot.projects]);

  const upcomingDeadlines = useMemo(() => {
    const taskDeadlines = snapshot.tasks
      .filter((t) => t.status !== 'Completed')
      .map((t) => ({
        id: t.id,
        title: t.title,
        date: t.dueDate,
        kind: 'Task',
        status: t.priority,
      }));
    const eventDeadlines = snapshot.events
      .filter((e) => e.type === 'Project Deadline' || e.type === 'Client Meeting')
      .map((e) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        kind: e.type,
        status: e.type,
      }));
    return [...taskDeadlines, ...eventDeadlines]
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, 6);
  }, [snapshot.tasks, snapshot.events]);

  const clientMap = useMemo(
    () => Object.fromEntries(snapshot.clients.map((c) => [c.id, c])),
    [snapshot.clients]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-64 rounded-lg bg-[#151A17] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-[#151A17] border border-white/[0.06] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency Dashboard"
        badge="LIVE DEMO DATA"
        subtitle="Centralized operational overview derived from Unifynect clients, projects, tasks, and billing records."
        actions={
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110"
          >
            <span>Manage Projects</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* KPI Grid (8 metrics derived from shared mock data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Clients"
          value={metrics.totalClients}
          hint={`${metrics.activeClients} Active retainers/builds`}
          icon={Users}
          accent
        />
        <StatCard
          label="Active Clients"
          value={metrics.activeClients}
          hint="Currently in delivery"
          icon={Users}
        />
        <StatCard
          label="Total Leads"
          value={metrics.totalLeads}
          hint="Pipeline across 7 stages"
          icon={Target}
        />
        <StatCard
          label="Active Projects"
          value={metrics.activeProjects}
          hint={`${metrics.completedProjects} Completed platforms`}
          icon={FolderKanban}
          accent
        />
        <StatCard
          label="Completed Projects"
          value={metrics.completedProjects}
          hint="Launched to production"
          icon={FolderKanban}
        />
        <StatCard
          label="Pending Tasks"
          value={metrics.pendingTasks}
          hint="To Do, In Progress & Review"
          icon={CheckSquare}
        />
        <StatCard
          label="Total Invoiced (Demo)"
          value={formatINR(metrics.totalInvoiced)}
          hint="Incl. 18% GST demo calculations"
          icon={IndianRupee}
          accent
        />
        <StatCard
          label="Pending Payments (Demo)"
          value={formatINR(metrics.pendingPayment)}
          hint="Outstanding demo receivables"
          icon={Clock}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Monthly Revenue Demonstration
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Invoiced vs collected sample amounts (INR)
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#A3FF12] bg-[#A3FF12]/10 border border-[#A3FF12]/25 px-2.5 py-0.5 rounded-full">
              DEMO METRICS
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenueData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revInvoiced" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A3FF12" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A3FF12" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="revCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#72D92A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#72D92A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#9CA3AF"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080B0A',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                  formatter={(value) => formatINR(value)}
                />
                <Area
                  type="monotone"
                  dataKey="invoiced"
                  name="Invoiced"
                  stroke="#A3FF12"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#revInvoiced)"
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected"
                  stroke="#72D92A"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#revCollected)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#151A17] border border-white/[0.08] p-5 flex flex-col">
          <h2 className="font-display text-base font-bold text-white">Project Status Distribution</h2>
          <p className="text-xs text-[#9CA3AF] mb-2">
            Breakdown across {snapshot.projects.length} total projects
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={projectStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {projectStatusData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-auto pt-2 border-t border-white/[0.06]">
            {projectStatusData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-[#9CA3AF] truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-mono text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#A3FF12]" />
              <h2 className="font-display text-base font-bold text-white">Recent Activities</h2>
            </div>
            <Link to="/projects" className="text-xs text-[#A3FF12] hover:underline">
              View projects
            </Link>
          </div>
          <div className="space-y-3">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{act.projectName}</div>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">{act.text}</p>
                </div>
                <span className="text-[11px] font-mono text-[#9CA3AF] shrink-0">
                  {formatDate(act.date)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#A3FF12]" />
              <h2 className="font-display text-base font-bold text-white">Upcoming Deadlines</h2>
            </div>
            <Link to="/calendar" className="text-xs text-[#A3FF12] hover:underline">
              Open calendar
            </Link>
          </div>
          <div className="space-y-3">
            {upcomingDeadlines.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                  <div className="text-[11px] text-[#9CA3AF] mt-0.5">
                    {item.kind} &middot; Due {formatDate(item.date)}
                  </div>
                </div>
                <StatusBadge value={item.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Projects & Recent Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-white">Recent Projects</h2>
            <Link to="/projects" className="text-xs text-[#A3FF12] hover:underline">
              All projects &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {snapshot.projects.slice(0, 4).map((proj) => (
              <div
                key={proj.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{proj.name}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      {clientMap[proj.clientId]?.companyName || proj.clientId} &middot;{' '}
                      {formatINR(proj.budget)}
                    </div>
                  </div>
                  <StatusBadge value={proj.status} />
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#151A17] overflow-hidden">
                  <div
                    className="h-full bg-[#A3FF12] rounded-full"
                    style={{ width: `${proj.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-white">Recent Clients</h2>
            <Link to="/clients" className="text-xs text-[#A3FF12] hover:underline">
              All clients &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {snapshot.clients.slice(0, 4).map((client) => (
              <div
                key={client.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    {client.companyName}
                  </div>
                  <div className="text-xs text-[#9CA3AF] truncate">
                    {client.fullName} &middot; {client.location}
                  </div>
                </div>
                <StatusBadge value={client.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
