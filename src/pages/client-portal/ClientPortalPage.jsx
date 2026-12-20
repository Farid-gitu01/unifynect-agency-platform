import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  FolderOpen,
  MessageSquare,
  Receipt,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { tasksService } from '../../services/tasks.service.js';
import { filesService } from '../../services/files.service.js';
import { proposalsService } from '../../services/proposals.service.js';
import { invoicesService } from '../../services/invoices.service.js';
import { communicationService } from '../../services/communication.service.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { computeInvoiceTotals, formatDate, formatDateTime, formatFileSize, formatINR } from '../../utils/formatters.js';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export function ClientPortalPage() {
  const { activePortalClientId, setActivePortalClientId, dataVersion, notify } = useAgency();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [replyText, setReplyText] = useState('');

  const loadData = async () => {
    const [c, p, t, f, pr, inv, conv] = await Promise.all([
      clientsService.list(),
      projectsService.list(),
      tasksService.list(),
      filesService.list(),
      proposalsService.list(),
      invoicesService.list(),
      communicationService.list(),
    ]);
    setClients(c);
    setProjects(p);
    setTasks(t);
    setFiles(f);
    setProposals(pr);
    setInvoices(inv);
    setConversations(conv);
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const currentClient = useMemo(
    () => clients.find((c) => c.id === activePortalClientId) || clients[0] || null,
    [clients, activePortalClientId]
  );

  // Scoped strictly to selected demo client
  const scopedProjects = useMemo(
    () => (currentClient ? projects.filter((p) => p.clientId === currentClient.id) : []),
    [projects, currentClient]
  );

  const scopedProjectIds = useMemo(
    () => new Set(scopedProjects.map((p) => p.id)),
    [scopedProjects]
  );

  const scopedTasks = useMemo(
    () => tasks.filter((t) => scopedProjectIds.has(t.projectId)),
    [tasks, scopedProjectIds]
  );

  const scopedFiles = useMemo(
    () => (currentClient ? files.filter((f) => f.clientId === currentClient.id) : []),
    [files, currentClient]
  );

  const scopedProposals = useMemo(
    () => (currentClient ? proposals.filter((p) => p.clientId === currentClient.id) : []),
    [proposals, currentClient]
  );

  const scopedInvoices = useMemo(
    () => (currentClient ? invoices.filter((i) => i.clientId === currentClient.id) : []),
    [invoices, currentClient]
  );

  const scopedConversations = useMemo(
    () => (currentClient ? conversations.filter((c) => c.clientId === currentClient.id) : []),
    [conversations, currentClient]
  );

  const handleSendClientReply = async (e, conversationId) => {
    e.preventDefault();
    if (!replyText.trim() || !currentClient) return;
    await communicationService.sendMessage(conversationId, {
      sender: currentClient.fullName,
      senderRole: 'Client',
      text: replyText.trim(),
    });
    setReplyText('');
    notify('Simulated client message added to thread.');
    loadData();
  };

  if (!currentClient) {
    return <div className="text-sm text-[#9CA3AF]">Loading simulated client portal...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Client Switcher Header */}
      <div className="rounded-2xl bg-[#151A17] border border-white/[0.08] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A3FF12]">
            <UserCheck className="w-4 h-4" />
            <span>CLIENT PORTAL VIEW &middot; {currentClient.id}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Welcome, {currentClient.fullName}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            {currentClient.companyName} &middot; {currentClient.location} &middot; Showing only records assigned to your account
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <label htmlFor="portalClientSwitch" className="text-xs font-mono text-[#9CA3AF]">
            Simulate Client Account:
          </label>
          <select
            id="portalClientSwitch"
            value={currentClient.id}
            onChange={(e) => setActivePortalClientId(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#080B0A] border border-[#A3FF12]/40 text-xs text-white focus:outline-none focus:border-[#A3FF12]"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.companyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Portal Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'overview', label: 'Project & Milestones' },
          { id: 'tasks', label: `Task Updates (${scopedTasks.length})` },
          { id: 'files', label: `Shared Files (${scopedFiles.length})` },
          { id: 'proposals', label: `Proposals (${scopedProposals.length})` },
          { id: 'invoices', label: `Invoices (${scopedInvoices.length})` },
          { id: 'messages', label: `Messages (${scopedConversations.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#A3FF12] text-[#080B0A] font-bold'
                : 'bg-[#151A17] text-[#9CA3AF] hover:text-white border border-white/[0.08]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview & Milestones */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Assigned Projects</div>
              <div className="font-display text-2xl font-bold text-[#A3FF12] mt-1">
                {scopedProjects.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Active Tasks</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedTasks.filter((t) => t.status !== 'Completed').length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Shared Files</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedFiles.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#151A17] border border-white/[0.08]">
              <div className="text-xs text-[#9CA3AF]">Invoices</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {scopedInvoices.length}
              </div>
            </div>
          </div>

          {scopedProjects.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#151A17] border border-white/[0.08] text-center text-sm text-[#9CA3AF]">
              No projects currently assigned to {currentClient.companyName}.
            </div>
          ) : (
            <div className="space-y-5">
              {scopedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[#A3FF12]">{proj.id}</span>
                      <h2 className="font-display text-xl font-bold text-white mt-0.5">
                        {proj.name}
                      </h2>
                      <p className="text-xs text-[#9CA3AF] mt-1">
                        {proj.category} &middot; {formatDate(proj.startDate)} &rarr;{' '}
                        {formatDate(proj.deadline)}
                      </p>
                    </div>
                    <StatusBadge value={proj.status} />
                  </div>

                  <p className="text-sm text-white/90">{proj.description}</p>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#9CA3AF]">Overall Completion</span>
                      <span className="font-mono font-bold text-[#A3FF12]">{proj.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#080B0A] overflow-hidden">
                      <div className="h-full bg-[#A3FF12]" style={{ width: `${proj.progress}%` }} />
                    </div>
                  </div>

                  {/* Project Milestones */}
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-[#9CA3AF] mb-2.5">
                      Project Milestones
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {[
                        { label: '01 Discovery & Scope', threshold: 20 },
                        { label: '02 UI/UX Design', threshold: 45 },
                        { label: '03 Engineering & QA', threshold: 80 },
                        { label: '04 Launch & Handover', threshold: 100 },
                      ].map((ms) => {
                        const done = proj.progress >= ms.threshold;
                        return (
                          <div
                            key={ms.label}
                            className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                              done
                                ? 'bg-[#A3FF12]/10 border-[#A3FF12]/35 text-white'
                                : 'bg-[#080B0A] border-white/[0.06] text-[#9CA3AF]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                done ? 'text-[#A3FF12]' : 'text-white/20'
                              }`}
                            />
                            <span>{ms.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Task Updates */}
      {activeTab === 'tasks' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Task Updates</h2>
          {scopedTasks.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No tasks linked to your projects yet.</p>
          ) : (
            scopedTasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-lg bg-[#080B0A] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium text-white">{t.title}</div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    {t.description} &middot; Due {formatDate(t.dueDate)}
                  </div>
                </div>
                <StatusBadge value={t.status} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Shared Files */}
      {activeTab === 'files' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">Shared Files</h2>
          </div>
          {scopedFiles.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No shared files uploaded for your account yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scopedFiles.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white truncate">{f.name}</span>
                    <StatusBadge value={f.category} tone="electric" />
                  </div>
                  <div className="text-xs text-[#9CA3AF]">{f.description}</div>
                  <div className="text-[11px] font-mono text-[#9CA3AF]/80">
                    {formatFileSize(f.size)} &middot; Uploaded {formatDate(f.uploadedAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Proposals */}
      {activeTab === 'proposals' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">Proposal Overview</h2>
          </div>
          {scopedProposals.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No proposals linked to your client profile.</p>
          ) : (
            scopedProposals.map((prp) => (
              <div
                key={prp.id}
                className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{prp.title}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      {prp.timeline} &middot; Est. {formatINR(prp.estimatedBudget)}
                    </div>
                  </div>
                  <StatusBadge value={prp.status} />
                </div>
                <p className="text-xs text-[#9CA3AF]">{prp.scope}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 5: Invoices */}
      {activeTab === 'invoices' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#A3FF12]" />
            <h2 className="font-display text-base font-bold text-white">
              Invoice Overview (Demo Records)
            </h2>
          </div>
          {scopedInvoices.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No invoices issued for your account.</p>
          ) : (
            scopedInvoices.map((inv) => {
              const { total } = computeInvoiceTotals(inv.lineItems, inv.discount, inv.taxRate);
              return (
                <div
                  key={inv.id}
                  className="p-4 rounded-lg bg-[#080B0A] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-mono text-xs text-[#A3FF12]">{inv.invoiceNumber}</div>
                    <div className="text-sm font-semibold text-white mt-0.5">{formatINR(total)}</div>
                    <div className="text-xs text-[#9CA3AF]">
                      Issued {formatDate(inv.issueDate)} &middot; Due {formatDate(inv.dueDate)}
                    </div>
                  </div>
                  <StatusBadge value={inv.status} />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 6: Communication History */}
      {activeTab === 'messages' && (
        <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#A3FF12]" />
              <h2 className="font-display text-base font-bold text-white">
                Communication History (Simulation)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#9CA3AF]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A3FF12]" /> Local Demo Thread
            </span>
          </div>
          {scopedConversations.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No active conversation threads for this client.</p>
          ) : (
            scopedConversations.map((conv) => (
              <div
                key={conv.id}
                className="p-4 rounded-xl bg-[#080B0A] border border-white/[0.06] space-y-3"
              >
                <div className="text-sm font-semibold text-white">{conv.subject}</div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {conv.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg text-xs ${
                        msg.senderRole === 'Client'
                          ? 'bg-[#A3FF12]/10 border border-[#A3FF12]/25 ml-6'
                          : 'bg-[#151A17] border border-white/[0.06] mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-white">
                          {msg.sender} ({msg.senderRole})
                        </span>
                        <span className="text-[10px] font-mono text-[#9CA3AF]">
                          {formatDateTime(msg.timestamp)}
                        </span>
                      </div>
                      <p className="text-white/90">{msg.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={(e) => handleSendClientReply(e, conv.id)} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a simulated client reply..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#151A17] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A3FF12]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
