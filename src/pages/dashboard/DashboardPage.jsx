import { useEffect, useState } from 'react';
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
import { dashboardService } from '../../services/dashboard.service.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatINR } from '../../utils/formatters.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const PIE_COLORS = ['#A3FF12', '#72D92A', '#38BDF8', '#F59E0B', '#A78BFA', '#F43F5E'];

export function DashboardPage() {
  const { dataVersion, notify } = useAgency();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const summary = await dashboardService.getSummary();
        if (active) setData(summary);
      } catch (err) {
        if (active) notify(err.message || 'Failed to load dashboard metrics.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [dataVersion, notify]);

  if (loading || !data) {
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

  const {
    metrics,
    monthlyRevenue,
    projectStatusDistribution,
    recentActivities,
    upcomingDeadlines,
    recentProjects,
    recentClients,
  } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency Dashboard"
        badge="MONGODB LIVE"
        subtitle="Centralized operational overview derived from Unifynect MongoDB records."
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
          label="Total Invoiced"
          value={formatINR(metrics.totalInvoiced)}
          hint="Server-calculated incl. GST"
          icon={IndianRupee}
          accent
        />
        <StatCard
          label="Pending Payments"
          value={formatINR(metrics.pendingPayment)}
          hint="Outstanding receivables"
          icon={Clock}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Monthly Revenue Overview
              </h2>
              <p className="text-xs text-[#9CA3AF]">Invoiced vs collected amounts (INR)</p>
            </div>
            <span className="text-[11px] font-mono text-[#A3FF12] bg-[#A3FF12]/10 border border-[#A3FF12]/25 px-2.5 py-0.5 rounded-full">
              DB METRICS
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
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
            Breakdown across {metrics.activeProjects + metrics.completedProjects} active/completed projects
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={projectStatusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {projectStatusDistribution.map((entry, idx) => (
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
            {projectStatusDistribution.map((item, idx) => (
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
            {recentActivities.length === 0 ? (
              <div className="text-xs text-[#9CA3AF]">No recent project activities.</div>
            ) : (
              recentActivities.map((act) => (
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
              ))
            )}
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
            {upcomingDeadlines.length === 0 ? (
              <div className="text-xs text-[#9CA3AF]">No upcoming deadlines.</div>
            ) : (
              upcomingDeadlines.map((item) => (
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
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-white">Recent Projects</h2>
            <Link to="/projects" className="text-xs text-[#A3FF12] hover:underline">
              All projects &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {recentProjects.map((proj) => (
              <div
                key={proj.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{proj.name}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      {proj.clientName || proj.code} &middot; {formatINR(proj.budget)}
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
            {recentClients.map((client) => (
              <div
                key={client.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{client.companyName}</div>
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
